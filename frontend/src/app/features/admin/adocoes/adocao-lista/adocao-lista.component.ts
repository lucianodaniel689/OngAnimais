import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AdocaoRespostaDto, AdocaoService, StatusAdocao } from '@app/core/api';
import { ROTULO_STATUS_ADOCAO, STATUS_ADOCAO } from '@app/core/models';
import {
  FotoResponsivaDirective,
  LoadingComponent,
  MudancaPagina,
  PaginacaoComponent,
  StatusAdocaoBadgeComponent,
} from '@app/shared/components';
import { telaPequena } from '@app/core/layout/breakpoint.util';
import { OrdenacaoLista } from '@app/core/listas/ordenacao-lista';

const TAMANHOS_PAGINA = [10, 20, 50];

/** Colunas ordenáveis (whitelist do backend: `dataSolicitacao`, `status`). */
type ColunaOrdenavel = 'dataSolicitacao' | 'status';

/**
 * Solicitações de adoção no modelo de "Animais cadastrados": filtro por status (sempre visível),
 * resumo do filtro, tabela com linha clicável no desktop e cartões no celular, ordenação pelos
 * cabeçalhos (padrão: mais recentes primeiro) e paginação. A linha abre a ficha da candidatura;
 * o nome do animal abre a ficha dele na aba Candidaturas.
 */
@Component({
  selector: 'app-adocao-lista',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FotoResponsivaDirective,
    RouterLink,
    DatePipe,
    NgTemplateOutlet,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    LoadingComponent,
    PaginacaoComponent,
    StatusAdocaoBadgeComponent,
  ],
  templateUrl: './adocao-lista.component.html',
  styleUrl: './adocao-lista.component.scss',
})
export class AdocaoListaComponent {
  private fb = inject(FormBuilder);
  private adocaoService = inject(AdocaoService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  /** True em telas pequenas (≤ 768px): cartões em vez de tabela. */
  protected readonly mobile = telaPequena();

  readonly tamanhosPagina = TAMANHOS_PAGINA;
  readonly statusOpcoes = STATUS_ADOCAO;
  readonly rotuloStatus = ROTULO_STATUS_ADOCAO;

  readonly filtros = this.fb.nonNullable.group({
    status: [null as StatusAdocao | null],
  });

  /** Valor do filtro como signal (para o resumo). */
  private readonly statusFiltro = signal<StatusAdocao | null>(null);

  readonly adocoes = signal<AdocaoRespostaDto[]>([]);
  readonly total = signal(0);
  readonly carregando = signal(true);
  readonly erro = signal<string | null>(null);

  readonly pagina = signal(1);
  readonly tamanhoPagina = signal(10);
  /** Ordenação pelos cabeçalhos — padrão: mais recentes primeiro. */
  readonly ordenacao = new OrdenacaoLista<ColunaOrdenavel>('dataSolicitacao', true, ['dataSolicitacao']);

  /** "Pendente" — só com o filtro em uso. */
  readonly resumoFiltros = computed(() => {
    const status = this.statusFiltro();
    return status ? ROTULO_STATUS_ADOCAO[status] : null;
  });

  constructor() {
    // Filtro pré-aplicado via query param (ex.: KPI "Adoções pendentes" do dashboard).
    const statusInicial = this.route.snapshot.queryParamMap.get('status') as StatusAdocao | null;
    if (statusInicial && Object.values(StatusAdocao).includes(statusInicial)) {
      this.filtros.patchValue({ status: statusInicial }, { emitEvent: false });
      this.statusFiltro.set(statusInicial);
    }

    // Seletor (sem digitação): busca na hora.
    this.filtros.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.statusFiltro.set(this.filtros.getRawValue().status);
      this.pagina.set(1);
      this.carregar();
    });

    this.carregar();
  }

  aoPaginar(evento: MudancaPagina): void {
    this.pagina.set(evento.pagina);
    this.tamanhoPagina.set(evento.tamanhoPagina);
    this.carregar();
  }

  ordenar(coluna: ColunaOrdenavel): void {
    this.ordenacao.alternar(coluna);
    this.pagina.set(1);
    this.carregar();
  }

  limparFiltros(): void {
    this.filtros.reset({ status: null });
  }

  /** Linha inteira é clicável — abre a ficha completa da candidatura. */
  abrirFicha(id: number | undefined): void {
    if (id) {
      this.router.navigate(['/admin/adocoes', id]);
    }
  }

  private carregar(): void {
    this.carregando.set(true);
    this.erro.set(null);
    const f = this.filtros.getRawValue();

    this.adocaoService
      .adocaoListar({
        status: f.status ?? undefined,
        pagina: this.pagina(),
        tamanhoPagina: this.tamanhoPagina(),
        ordenarPor: this.ordenacao.coluna(),
        descendente: this.ordenacao.descendente(),
      })
      .pipe(
        map((r) => r.dados),
        catchError(() => {
          this.erro.set('Não foi possível carregar as adoções agora.');
          return of(null);
        }),
      )
      .subscribe((pag) => {
        this.carregando.set(false);
        this.adocoes.set(pag?.itens ?? []);
        this.total.set(pag?.totalItens ?? 0);
      });
  }
}
