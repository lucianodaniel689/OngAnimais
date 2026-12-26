import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AdocaoRespostaDto, AdocaoService, SituacaoQuestionario, StatusAdocao } from '@app/core/api';
import { mensagemErro } from '@app/core/http/error.interceptor';
import { FotoResponsivaDirective } from '@app/shared/components/foto-responsiva/foto-responsiva.directive';
import { LoadingComponent, StatusAdocaoBadgeComponent } from '@app/shared/components';
import { linkMapa } from '@app/core/http/link-mapa.util';
import { contemLink } from '@app/core/http/contem-link.util';
import {
  AdocaoStatusDialogComponent,
  AdocaoStatusDialogResultado,
  TRANSICOES_PERMITIDAS,
} from '../adocao-status-dialog/adocao-status-dialog.component';
import { AdocaoQuestionarioComponent } from '../adocao-questionario/adocao-questionario.component';

/** Abas da ficha, na ordem em que aparecem. O nome é persistido no query param `?aba=`. */
const ABAS = ['candidatura', 'adotante', 'questionario'] as const;

/** Aviso de "próximo passo" abaixo da etiqueta (`.ficha-aviso--{tom}`). */
interface ProximoPasso {
  tom: 'alerta' | 'sucesso' | 'neutro';
  texto: string;
}

/**
 * Ficha completa de uma candidatura de adoção (design do Figma "Ficha da candidatura") —
 * etiqueta de identidade (animal + adotante + status), aviso do próximo passo conforme o status,
 * e abas: Candidatura (mensagem do adotante e datas), Adotante (contato com atalhos de email e
 * WhatsApp, alerta de devolução e o histórico de candidaturas da mesma pessoa) e Questionário
 * (link das perguntas da adoção e as respostas — `AdocaoQuestionarioComponent`).
 */
@Component({
  selector: 'app-adocao-ficha',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FotoResponsivaDirective,
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    LoadingComponent,
    AdocaoQuestionarioComponent,
    StatusAdocaoBadgeComponent,
  ],
  templateUrl: './adocao-ficha.component.html',
  styleUrl: './adocao-ficha.component.scss',
})
export class AdocaoFichaComponent {
  private adocaoService = inject(AdocaoService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private dialog = inject(MatDialog);
  private snackbar = inject(MatSnackBar);

  /** Id da candidatura vindo da rota `/admin/adocoes/:id`. */
  readonly id = input<string>();
  /** Aba ativa vinda do query param `?aba=` (F5 e deep-link preservam a aba). */
  readonly aba = input<string>();
  /** Query param `?origem=ficha`: veio da aba Candidaturas da ficha do animal — "voltar" retorna lá. */
  readonly origem = input<string>();

  readonly adocaoId = computed(() => Number(this.id()));
  readonly abaSelecionada = computed(() => {
    const indice = ABAS.indexOf((this.aba() ?? 'candidatura') as (typeof ABAS)[number]);
    return indice === -1 ? 0 : indice;
  });

  readonly adocao = signal<AdocaoRespostaDto | null>(null);
  /** Histórico completo de candidaturas do mesmo adotante (inclui esta). */
  readonly historico = signal<AdocaoRespostaDto[]>([]);
  readonly carregando = signal(true);
  readonly erro = signal<string | null>(null);

  /** Red flag: quantas adoções deste adotante terminaram em devolução. */
  readonly devolucoes = computed(() => this.historico().filter((c) => c.foiDevolvida).length);

  readonly abas = computed(() => [
    { id: ABAS[0], rotulo: 'Candidatura', alerta: null },
    { id: ABAS[1], rotulo: `Adotante (${this.historico().length})`, alerta: null },
    {
      id: ABAS[2],
      rotulo: 'Questionário',
      // Pontinho na aba quando o adotante já respondeu (há respostas para ler).
      alerta: this.adocao()?.situacaoQuestionario === SituacaoQuestionario.Respondido ? 'Respostas recebidas' : null,
    },
  ]);

  /** Pendente/Aprovada: "Alterar status" é a ação principal da ficha. */
  readonly statusEmAndamento = computed(() => {
    const status = this.adocao()?.status;
    return status === StatusAdocao.Pendente || status === StatusAdocao.Aprovada;
  });

  /** Há transição válida a partir do status atual (Recusada/Cancelada são finais). */
  readonly podeMudarStatus = computed(() => {
    const status = this.adocao()?.status;
    return !!status && TRANSICOES_PERMITIDAS[status].length > 0;
  });

  /** O que a equipe precisa saber (ou fazer) agora, conforme o status. */
  readonly proximoPasso = computed<ProximoPasso | null>(() => {
    const a = this.adocao();
    if (!a?.status) {
      return null;
    }
    const animal = a.nomeAnimal ?? 'o animal';
    const adotante = primeiroNome(a.nomeAdotante);
    switch (a.status) {
      case StatusAdocao.Pendente:
        return { tom: 'alerta', texto: 'Aguardando análise da equipe.' };
      case StatusAdocao.Aprovada:
        return {
          tom: 'sucesso',
          texto: `Reservado para ${adotante} — conclua quando a adoção acontecer.`,
        };
      case StatusAdocao.Concluida: {
        const data = a.dataConclusao ? ` em ${this.dataCurta(a.dataConclusao)}` : '';
        return { tom: 'neutro', texto: `Adoção concluída${data} — ${animal} foi para a casa de ${adotante}.` };
      }
      case StatusAdocao.Recusada:
        return { tom: 'neutro', texto: 'Candidatura encerrada — a solicitação não foi aprovada.' };
      case StatusAdocao.Cancelada:
        return a.foiDevolvida
          ? { tom: 'alerta', texto: `Devolução — ${animal} voltou para a ONG depois da adoção.` }
          : { tom: 'neutro', texto: 'Candidatura cancelada.' };
    }
  });

  /** Link do WhatsApp do adotante (`null` sem telefone). Sem DDI, assume o do Brasil (55). */
  readonly linkWhatsapp = computed(() => {
    const digitos = (this.adocao()?.telefoneAdotante ?? '').replace(/\D/g, '');
    if (digitos.length < 10) {
      return null;
    }
    const numero = digitos.length <= 11 ? `55${digitos}` : digitos;
    return `https://wa.me/${numero}`;
  });

  /** Aviso quando a mensagem do adotante tem endereço de site (só avisa — nunca vira link). */
  readonly contemLink = contemLink;

  /** Busca do endereço do adotante no Google Maps (para combinar a entrega/visita). `null` nas
   *  candidaturas antigas, de antes do endereço ser obrigatório. */
  readonly linkMapa = computed(() => {
    const endereco = this.adocao()?.enderecoAdotante?.trim();
    return endereco ? linkMapa(endereco) : null;
  });

  /** Rótulo do link de volta — combina com o destino de `linkVoltar`. */
  readonly rotuloVoltar = computed(() =>
    this.origem() === 'ficha' && this.adocao()?.animalId
      ? `Ficha de ${this.adocao()?.nomeAnimal ?? 'animal'}`
      : 'Solicitações de adoção',
  );

  /** Destino do "Voltar" — ficha do animal (se veio de lá) ou lista de candidaturas. */
  readonly linkVoltar = computed(() => {
    const animalId = this.adocao()?.animalId;
    return this.origem() === 'ficha' && animalId ? `/admin/animais/${animalId}` : '/admin/adocoes';
  });
  readonly queryParamsVoltar = computed(() =>
    this.origem() === 'ficha' && this.adocao()?.animalId ? { aba: 'candidaturas' } : null,
  );

  constructor() {
    effect(() => this.carregar(this.adocaoId()));
  }

  /** A aba Questionário avisou que a situação mudou (enviou/cancelou): atualiza o selo da aba. */
  aoMudarQuestionario(situacao: SituacaoQuestionario): void {
    this.adocao.update((a) => (a ? { ...a, situacaoQuestionario: situacao } : a));
  }

  /** Persiste a aba escolhida na URL (sem poluir o histórico de navegação). */
  aoTrocarAba(indice: number): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { aba: indice === 0 ? null : ABAS[indice] },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  /** Setas/Home/End movem entre as abas (padrão de `role="tablist"`). */
  aoTeclarAba(evento: KeyboardEvent, indice: number): void {
    const ultimo = ABAS.length - 1;
    const destinos: Record<string, number> = {
      ArrowRight: indice === ultimo ? 0 : indice + 1,
      ArrowLeft: indice === 0 ? ultimo : indice - 1,
      Home: 0,
      End: ultimo,
    };
    const destino = destinos[evento.key];
    if (destino === undefined) {
      return;
    }
    evento.preventDefault();
    this.aoTrocarAba(destino);
    document.getElementById(`ficha-aba-${ABAS[destino]}`)?.focus();
  }

  /** Mesmo diálogo de transição de status usado na lista de adoções. */
  alterarStatus(): void {
    const adocao = this.adocao();
    if (!adocao) {
      return;
    }

    const ref = this.dialog.open(AdocaoStatusDialogComponent, {
      data: { adocao },
    });

    ref.afterClosed().subscribe((resultado: AdocaoStatusDialogResultado | undefined) => {
      if (!resultado) {
        return;
      }
      this.adocaoService
        .adocaoAtualizar({
          id: adocao.id!,
          adocaoUpdateDto: { status: resultado.status, observacoes: resultado.observacoes },
        })
        .subscribe({
          next: () => {
            this.snackbar.open('Status da adoção atualizado.', 'Fechar', { duration: 4000 });
            this.carregar(this.adocaoId());
          },
          error: (err) => {
            this.snackbar.open(mensagemErro(err, 'Não foi possível atualizar o status.'), 'Fechar', {
              duration: 5000,
            });
          },
        });
    });
  }

  private carregar(id: number): void {
    this.carregando.set(true);
    this.erro.set(null);
    // Mensagem do backend: "Adoção não encontrada." (404) ou a genérica de erro interno (500).
    let erroAdocao = 'Não foi possível carregar os dados da candidatura.';

    this.adocaoService
      .adocaoObterPorId({ id })
      .pipe(
        map((r) => r.dados ?? null),
        catchError((err) => {
          erroAdocao = mensagemErro(err, erroAdocao);
          return of(null);
        }),
      )
      .subscribe((adocao) => {
        if (!adocao) {
          this.carregando.set(false);
          this.erro.set(erroAdocao);
          return;
        }
        this.adocao.set(adocao);
        this.carregarHistorico(adocao.adotanteId!);
      });
  }

  /** ISO → "dd/MM/yyyy" (texto do aviso; no template as datas usam o `DatePipe`). */
  private dataCurta(iso: string): string {
    const [ano, mes, dia] = iso.slice(0, 10).split('-');
    return `${dia}/${mes}/${ano}`;
  }

  /** Histórico completo do adotante — mesma consulta usada no diálogo que este componente substitui. */
  private carregarHistorico(adotanteId: number): void {
    this.adocaoService
      .adocaoListar({
        adotanteId,
        tamanhoPagina: 100,
        ordenarPor: 'dataSolicitacao',
        descendente: true,
      })
      .pipe(
        map((r) => r.dados?.itens ?? []),
        catchError(() => of([] as AdocaoRespostaDto[])),
      )
      .subscribe((itens) => {
        this.carregando.set(false);
        this.historico.set(itens);
      });
  }
}

/** "Mariana Costa" → "Mariana" (texto do aviso de próximo passo). */
function primeiroNome(nome: string | null | undefined): string {
  return nome?.trim().split(/\s+/)[0] || 'o adotante';
}
