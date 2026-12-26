import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { HttpEventType } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { Observable, catchError, concatMap, filter, finalize, from, map, of, switchMap, tap } from 'rxjs';
import { FotoRespostaDto, FotoService } from '@app/core/api';
import {
  ArquivoRejeitado,
  ConfirmDialogComponent,
  ConfirmDialogData,
  LoadingComponent,
  UploadImagensComponent,
} from '@app/shared/components';
import { mensagemErro } from '@app/core/http/error.interceptor';
import { reduzirImagem } from '@app/core/imagens/reduzir-imagem';
import { FotoResponsivaDirective } from '@app/shared/components/foto-responsiva/foto-responsiva.directive';

/** Etapa de uma foto em envio (a miniatura provisória mostra qual). */
export type EtapaEnvio = 'fila' | 'preparando' | 'enviando' | 'processando';

/** Foto escolhida que ainda não voltou do servidor — miniatura provisória na grade. */
interface EnvioPendente {
  id: number;
  /** Prévia da foto já reduzida (`blob:`), assim que fica pronta. */
  previa: string | null;
  etapa: EtapaEnvio;
  /** 0–100 durante o envio. */
  percentual: number;
}

/**
 * Galeria de fotos de um animal, embutida na aba Fotos da ficha
 * (`/admin/animais/:id`). Permite subir múltiplas imagens de uma vez,
 * marcar a foto principal e excluir fotos existentes. Emite `fotosAlteradas` (com a nova
 * quantidade) depois de cada envio/exclusão/troca da principal — a ficha atualiza a contagem da
 * aba e a foto da etiqueta.
 *
 * **Envio (pensado para o celular):** cada foto é reduzida no navegador antes de subir
 * (`reduzirImagem` — de 3–8 MB para ~1 MB) e aparece na hora como uma miniatura provisória com a
 * etapa ("Preparando...", "Enviando 45%", "Processando..."); quando o servidor responde, vira a
 * foto de verdade. Enquanto envia, a área de envio fica desabilitada e a página avisa antes de
 * ser fechada.
 * Uso: `<app-animal-fotos [animalId]="123" (fotosAlteradas)="..." />`.
 */
@Component({
  selector: 'app-animal-fotos',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FotoResponsivaDirective,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    UploadImagensComponent,
    LoadingComponent,
  ],
  templateUrl: './animal-fotos.component.html',
  styleUrl: './animal-fotos.component.scss',
})
export class AnimalFotosComponent {
  private fotoService = inject(FotoService);
  private snackbar = inject(MatSnackBar);
  private dialog = inject(MatDialog);
  private destroyRef = inject(DestroyRef);

  readonly animalId = input.required<number>();
  /** Quantidade de fotos depois de uma alteração feita aqui. */
  readonly fotosAlteradas = output<number>();

  readonly fotos = signal<FotoRespostaDto[]>([]);
  readonly carregando = signal(true);

  /** Fotos escolhidas que ainda não voltaram do servidor, na ordem de envio. */
  readonly pendentes = signal<EnvioPendente[]>([]);
  readonly enviando = computed(() => this.pendentes().length > 0);
  /** Total do envio atual e quantas já terminaram (com sucesso ou não). */
  private readonly totalEnvio = signal(0);
  private readonly terminadas = signal(0);
  /** "Enviando foto 2 de 5." — `role="status"`: muda por foto, não a cada ponto percentual. */
  readonly resumoEnvio = computed(() => {
    const total = this.totalEnvio();
    const atual = Math.min(this.terminadas() + 1, total);
    return total === 1 ? 'Enviando a foto.' : `Enviando foto ${atual} de ${total}.`;
  });

  private proximoIdPendente = 0;

  constructor() {
    effect(() => this.carregar(this.animalId()));

    // Fechar ou recarregar a página no meio do envio perde as fotos que faltam: o navegador pergunta antes.
    const avisarAntesDeSair = (evento: BeforeUnloadEvent) => {
      if (this.enviando()) {
        evento.preventDefault();
      }
    };
    window.addEventListener('beforeunload', avisarAntesDeSair);
    this.destroyRef.onDestroy(() => {
      window.removeEventListener('beforeunload', avisarAntesDeSair);
      this.pendentes().forEach((p) => p.previa && URL.revokeObjectURL(p.previa));
    });
  }

  aoSelecionarArquivos(arquivos: File[]): void {
    if (this.enviando()) {
      return;
    }
    const galeriaVaziaAntes = this.fotos().length === 0;
    const total = arquivos.length;
    const erros: string[] = [];
    const itens: EnvioPendente[] = arquivos.map(() => ({
      id: ++this.proximoIdPendente,
      previa: null,
      etapa: 'fila',
      percentual: 0,
    }));

    this.pendentes.set(itens);
    this.totalEnvio.set(total);
    this.terminadas.set(0);

    // Uma foto por vez: no celular a banda de envio é pouca, e em paralelo todas demorariam.
    from(arquivos)
      .pipe(
        concatMap((arquivo, indice) =>
          this.enviarFoto(arquivo, itens[indice].id, galeriaVaziaAntes && indice === 0).pipe(
            catchError((err) => {
              erros.push(mensagemErro(err, `Falha ao enviar "${arquivo.name}".`));
              return of(undefined);
            }),
            finalize(() => this.terminarPendente(itens[indice].id)),
          ),
        ),
      )
      .subscribe({
        complete: () => {
          this.carregar(this.animalId(), true, true);
          const enviadas = total - erros.length;
          if (erros.length > 0) {
            this.snackbar.open(erros.join(' '), 'Fechar', { duration: 6000 });
          } else {
            this.snackbar.open(
              enviadas === 1 ? 'Foto enviada com sucesso!' : `${enviadas} fotos enviadas com sucesso!`,
              'Fechar',
              { duration: 4000 },
            );
          }
        },
      });
  }

  /** Rótulo da miniatura provisória. */
  rotuloEtapa(pendente: EnvioPendente): string {
    switch (pendente.etapa) {
      case 'fila':
        return 'Na fila';
      case 'preparando':
        return 'Preparando...';
      case 'enviando':
        return `Enviando ${pendente.percentual}%`;
      case 'processando':
        return 'Processando...';
    }
  }

  /**
   * Reduz a foto, envia acompanhando o progresso e põe a foto salva na grade. Quando o envio
   * chega a 100% o servidor ainda gera as versões da foto — por isso a etapa "Processando".
   */
  private enviarFoto(arquivo: File, idPendente: number, principal: boolean): Observable<void> {
    this.atualizarPendente(idPendente, { etapa: 'preparando' });

    return from(reduzirImagem(arquivo)).pipe(
      switchMap((pronto) => {
        this.atualizarPendente(idPendente, {
          previa: URL.createObjectURL(pronto),
          etapa: 'enviando',
          percentual: 0,
        });
        return this.fotoService.fotoCriar(
          { animalId: this.animalId(), arquivo: pronto, principal },
          'events',
          true,
        );
      }),
      tap((evento) => {
        if (evento.type === HttpEventType.UploadProgress) {
          const percentual = evento.total ? Math.round((evento.loaded / evento.total) * 100) : 0;
          this.atualizarPendente(idPendente, {
            percentual,
            etapa: percentual >= 100 ? 'processando' : 'enviando',
          });
        }
      }),
      filter((evento) => evento.type === HttpEventType.Response),
      tap((evento) => {
        const foto = evento.body?.dados;
        if (foto) {
          this.fotos.update((fotos) => [...fotos, foto]);
        }
      }),
      map(() => undefined),
    );
  }

  private atualizarPendente(id: number, mudancas: Partial<EnvioPendente>): void {
    this.pendentes.update((lista) => lista.map((p) => (p.id === id ? { ...p, ...mudancas } : p)));
  }

  private terminarPendente(id: number): void {
    const pendente = this.pendentes().find((p) => p.id === id);
    if (pendente?.previa) {
      URL.revokeObjectURL(pendente.previa);
    }
    this.pendentes.update((lista) => lista.filter((p) => p.id !== id));
    this.terminadas.update((n) => n + 1);
  }

  aoRejeitarArquivos(rejeitados: ArquivoRejeitado[]): void {
    const mensagens = rejeitados.map((r) => `"${r.arquivo.name}": ${r.motivo}`);
    this.snackbar.open(mensagens.join(' '), 'Fechar', { duration: 6000 });
  }

  tornarPrincipal(foto: FotoRespostaDto): void {
    if (!foto.id || foto.principal) {
      return;
    }
    this.fotoService
      .fotoAtualizar({
        id: foto.id,
        fotoUpdateDto: { descricao: foto.descricao, principal: true },
      })
      .subscribe({
        next: () => {
          this.carregar(this.animalId(), true);
          this.snackbar.open('Foto principal atualizada.', 'Fechar', { duration: 3000 });
        },
        error: (err) => {
          this.snackbar.open(mensagemErro(err, 'Não foi possível atualizar a foto.'), 'Fechar', {
            duration: 4000,
          });
        },
      });
  }

  confirmarExclusao(foto: FotoRespostaDto): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: 'Excluir foto',
        mensagem: 'Tem certeza que deseja excluir esta foto? Essa ação não pode ser desfeita.',
        textoConfirmar: 'Excluir',
        perigoso: true,
      } satisfies ConfirmDialogData,
    });

    ref.afterClosed().subscribe((confirmado) => {
      if (confirmado && foto.id) {
        this.excluir(foto.id);
      }
    });
  }

  private excluir(id: number): void {
    this.fotoService.fotoExcluir({ id }).subscribe({
      next: () => {
        this.carregar(this.animalId(), true);
        this.snackbar.open('Foto excluída com sucesso.', 'Fechar', { duration: 3000 });
      },
      error: (err) => {
        this.snackbar.open(mensagemErro(err, 'Não foi possível excluir a foto.'), 'Fechar', {
          duration: 4000,
        });
      },
    });
  }

  /**
   * `avisar`: depois de uma alteração, emite `fotosAlteradas` com a quantidade nova.
   * `silencioso`: recarrega sem trocar a grade pelo carregando (depois de um envio as fotos já
   * estão na tela; a recarga só acerta a ordem e a principal).
   */
  private carregar(animalId: number, avisar = false, silencioso = false): void {
    if (!silencioso) {
      this.carregando.set(true);
    }
    this.fotoService
      .fotoListarPorAnimal({ animalId })
      .pipe(
        map((r) => r.dados ?? []),
        catchError(() => of([] as FotoRespostaDto[])),
      )
      .subscribe((fotos) => {
        this.carregando.set(false);
        this.fotos.set(fotos);
        if (avisar) {
          this.fotosAlteradas.emit(fotos.length);
        }
      });
  }
}
