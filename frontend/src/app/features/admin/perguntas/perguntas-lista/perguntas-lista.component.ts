import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { map } from 'rxjs';
import { PerguntaAdocaoRespostaDto, PerguntaService } from '@app/core/api';
import { ROTULO_TIPO_PERGUNTA } from '@app/core/models';
import { mensagemErro } from '@app/core/http/error.interceptor';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
  LoadingComponent,
  SeloComponent,
} from '@app/shared/components';
import { PerguntaDialogComponent, PerguntaDialogData } from '../pergunta-dialog/pergunta-dialog.component';

/**
 * "Perguntas da adoção" (Admin): as perguntas que vão no questionário enviado ao adotante, na
 * ordem em que ele as vê. Cadastrar/editar abre o `PerguntaDialogComponent`; as setas mudam a
 * ordem (troca na hora e desfaz se a API recusar). Questionários já enviados guardam uma cópia
 * das perguntas — nada aqui muda o que alguém já recebeu.
 */
@Component({
  selector: 'app-perguntas-lista',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, MatTooltipModule, LoadingComponent, SeloComponent],
  templateUrl: './perguntas-lista.component.html',
  styleUrl: './perguntas-lista.component.scss',
})
export class PerguntasListaComponent {
  private perguntaService = inject(PerguntaService);
  private dialog = inject(MatDialog);
  private snackbar = inject(MatSnackBar);
  private destroyRef = inject(DestroyRef);

  readonly rotuloTipo = ROTULO_TIPO_PERGUNTA;

  readonly perguntas = signal<PerguntaAdocaoRespostaDto[]>([]);
  readonly carregando = signal(true);
  readonly erro = signal<string | null>(null);
  /** Enquanto uma nova ordem está sendo gravada, novos cliques nas setas são ignorados (sem
   *  desabilitar o botão — ele perderia o foco que acompanha a pergunta movida). */
  readonly reordenando = signal(false);

  constructor() {
    this.carregar();
  }

  carregar(): void {
    this.carregando.set(true);
    this.erro.set(null);
    this.perguntaService
      .perguntaListar()
      .pipe(
        map((r) => r.dados ?? []),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (lista) => {
          this.perguntas.set(lista);
          this.carregando.set(false);
        },
        error: (err) => {
          this.erro.set(mensagemErro(err, 'Não foi possível carregar as perguntas.'));
          this.carregando.set(false);
        },
      });
  }

  /** Quantas perguntas ativas vão no próximo questionário. */
  ativas(): number {
    return this.perguntas().filter((p) => p.ativa).length;
  }

  abrirCadastro(): void {
    this.abrirDialogo({});
  }

  editar(pergunta: PerguntaAdocaoRespostaDto): void {
    this.abrirDialogo({ pergunta });
  }

  /** Troca a pergunta de lugar com a vizinha (`passo` −1 sobe, +1 desce). */
  mover(indice: number, passo: -1 | 1): void {
    const atual = this.perguntas();
    const destino = indice + passo;
    if (this.reordenando() || destino < 0 || destino >= atual.length) {
      return;
    }

    const nova = [...atual];
    [nova[indice], nova[destino]] = [nova[destino], nova[indice]];
    this.perguntas.set(nova);
    this.reordenando.set(true);

    // O foco acompanha a pergunta movida (na seta usada; se ela travou na ponta, na outra).
    const id = nova[destino].id;
    const chegouNaPonta = destino === 0 || destino === nova.length - 1;
    const seta = chegouNaPonta ? (passo < 0 ? 'descer' : 'subir') : passo < 0 ? 'subir' : 'descer';
    setTimeout(() => document.getElementById(`pergunta-${seta}-${id}`)?.focus());

    this.perguntaService
      .perguntaReordenar({ perguntaAdocaoOrdemDto: { ids: nova.map((p) => p.id!) } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          if (r.dados) {
            this.perguntas.set(r.dados);
          }
          this.reordenando.set(false);
        },
        error: (err) => {
          this.perguntas.set(atual);
          this.reordenando.set(false);
          this.snackbar.open(mensagemErro(err, 'Não foi possível mudar a ordem.'), 'Fechar', { duration: 5000 });
          this.carregar();
        },
      });
  }

  confirmarExclusao(pergunta: PerguntaAdocaoRespostaDto): void {
    const data: ConfirmDialogData = {
      titulo: 'Excluir pergunta',
      pergunta: 'Deseja excluir esta pergunta?',
      mensagem: `"${pergunta.enunciado}"`,
      rodape: pergunta.ativa
        ? 'Questionários já enviados continuam com ela. Para só deixar de enviar, edite a pergunta e desative.'
        : 'Questionários já enviados continuam com ela.',
      textoConfirmar: 'Excluir',
      perigoso: true,
    };
    this.dialog
      .open(ConfirmDialogComponent, { data })
      .afterClosed()
      .subscribe((confirmado) => {
        if (confirmado) {
          this.excluir(pergunta);
        }
      });
  }

  private excluir(pergunta: PerguntaAdocaoRespostaDto): void {
    this.perguntaService.perguntaExcluir({ id: pergunta.id! }).subscribe({
      next: () => {
        this.perguntas.update((lista) => lista.filter((p) => p.id !== pergunta.id));
        this.snackbar.open('Pergunta excluída.', 'Fechar', { duration: 4000 });
      },
      error: (err) =>
        this.snackbar.open(mensagemErro(err, 'Não foi possível excluir a pergunta.'), 'Fechar', { duration: 5000 }),
    });
  }

  private abrirDialogo(data: PerguntaDialogData): void {
    this.dialog
      .open<PerguntaDialogComponent, PerguntaDialogData, PerguntaAdocaoRespostaDto>(PerguntaDialogComponent, {
        data,
        autoFocus: 'first-tabbable',
      })
      .afterClosed()
      .subscribe((salva) => {
        if (!salva) {
          return;
        }
        this.snackbar.open(data.pergunta ? 'Pergunta salva.' : 'Pergunta cadastrada.', 'Fechar', { duration: 4000 });
        this.perguntas.update((lista) =>
          data.pergunta ? lista.map((p) => (p.id === salva.id ? salva : p)) : [...lista, salva],
        );
      });
  }
}
