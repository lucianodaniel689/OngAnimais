import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, map, of } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { AuditoriaRespostaDto, AuditoriaService, CategoriaAuditoria } from '@app/core/api';
import { CATEGORIAS_AUDITORIA, ROTULO_CATEGORIA_AUDITORIA } from '@app/core/models';
import { LoadingComponent, MudancaPagina, PaginacaoComponent } from '@app/shared/components';
import { OrdenacaoLista } from '@app/core/listas/ordenacao-lista';
import { telaPequena } from '@app/core/layout/breakpoint.util';

const TAMANHOS_PAGINA = [10, 20, 50];

/** Colunas ordenáveis (whitelist do backend: `data`, `categoria`, `acao`, `usuario`). */
type ColunaOrdenavel = 'data' | 'categoria' | 'acao' | 'usuario';

/** Rótulos amigáveis das ações conhecidas (a coluna 'acao' é texto livre no backend). */
const ROTULO_ACAO: Record<string, string> = {
  CandidaturaCriada: 'Candidatura criada',
  AdocaoAprovada: 'Adoção aprovada',
  AdocaoRecusada: 'Adoção recusada',
  AdocaoConcluida: 'Adoção concluída',
  AdocaoCancelada: 'Adoção cancelada',
  CandidaturasAutoRecusadas: 'Candidaturas recusadas (automático)',
  AnimalCriado: 'Animal cadastrado',
  AnimalExcluido: 'Animal excluído',
  FuncionarioCriado: 'Funcionário cadastrado',
  AdminInicialCriado: 'Primeiro administrador criado',
  FuncionarioAtualizado: 'Funcionário atualizado',
  FuncionarioExcluido: 'Funcionário excluído',
  SenhaAlterada: 'Senha alterada',
  SenhaResetada: 'Senha resetada por admin',
  LoginSucesso: 'Login realizado',
  LoginFalhou: 'Login falhou',
  LoginContaInativa: 'Login em conta inativa',
  RateLimitLoginExcedido: 'Limite de tentativas de login excedido',
  ConfiguracaoAtualizada: 'Configurações alteradas',
  PerguntaCriada: 'Pergunta da adoção cadastrada',
  PerguntaAtualizada: 'Pergunta da adoção alterada',
  PerguntaExcluida: 'Pergunta da adoção excluída',
  PerguntasReordenadas: 'Ordem das perguntas alterada',
  QuestionarioEnviado: 'Questionário enviado',
  QuestionarioRespondido: 'Questionário respondido',
  QuestionarioCancelado: 'Questionário cancelado',
  AcessoAdminNegado: 'Acesso de admin negado (perfil revalidado)',
};

/**
 * Trilha de auditoria (somente leitura, Admin) no modelo de "Animais cadastrados": quem fez o quê
 * e quando — transições de adoção, gestão de contas e eventos de segurança (login). Busca +
 * categoria + período (no celular atrás de "Filtros"), tabela sem clique no desktop e cartões no
 * celular, ordenação pelos cabeçalhos (padrão: mais recentes primeiro) e paginação.
 */
@Component({
  selector: 'app-auditoria-lista',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    NgTemplateOutlet,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatDatepickerModule,
    LoadingComponent,
    PaginacaoComponent,
  ],
  templateUrl: './auditoria-lista.component.html',
  styleUrl: './auditoria-lista.component.scss',
})
export class AuditoriaListaComponent {
  private fb = inject(FormBuilder);
  private auditoriaService = inject(AuditoriaService);

  /** True em telas pequenas (≤ 768px): cartões em vez de tabela, filtros recolhidos. */
  protected readonly mobile = telaPequena();

  /** No celular os filtros começam recolhidos — a tabela aparece primeiro. */
  readonly filtrosAbertos = signal(false);

  readonly tamanhosPagina = TAMANHOS_PAGINA;
  readonly categorias = CATEGORIAS_AUDITORIA;

  readonly filtros = this.fb.nonNullable.group({
    busca: [''],
    categoria: [null as CategoriaAuditoria | null],
    dataDe: [null as Date | null],
    dataAte: [null as Date | null],
  });

  /** Valores dos filtros como signal (resumo e contagem do botão "Filtros"). */
  private readonly valoresFiltros = signal(this.filtros.getRawValue());

  /** Categoria e datas em uso — "Filtros (N)" no celular. */
  readonly qtdFiltrosAtivos = computed(() => {
    const f = this.valoresFiltros();
    return [f.categoria, f.dataDe, f.dataAte].filter((v) => v !== null && v !== undefined).length;
  });

  /** '"aprovada" · Adoção · de 01/10/2026' — só com algum filtro em uso. */
  readonly resumoFiltros = computed(() => {
    const f = this.valoresFiltros();
    const partes = [
      f.busca?.trim() ? `"${f.busca.trim()}"` : '',
      f.categoria ? ROTULO_CATEGORIA_AUDITORIA[f.categoria] : '',
      f.dataDe ? `de ${this.dataCurta(f.dataDe)}` : '',
      f.dataAte ? `até ${this.dataCurta(f.dataAte)}` : '',
    ].filter(Boolean);
    return partes.length ? partes.join(' · ') : null;
  });

  readonly registros = signal<AuditoriaRespostaDto[]>([]);
  readonly total = signal(0);
  readonly carregando = signal(true);
  readonly erro = signal<string | null>(null);

  readonly pagina = signal(1);
  readonly tamanhoPagina = signal(10);
  // Mais recente primeiro — é uma linha do tempo.
  readonly ordenacao = new OrdenacaoLista<ColunaOrdenavel>('data', true, ['data']);

  constructor() {
    // O resumo acompanha na hora; a busca no servidor espera a digitação parar.
    this.filtros.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.valoresFiltros.set(this.filtros.getRawValue()));

    this.filtros.valueChanges.pipe(debounceTime(300), takeUntilDestroyed()).subscribe(() => {
      this.pagina.set(1);
      this.carregar();
    });

    this.carregar();
  }

  rotuloCategoria(categoria: CategoriaAuditoria | undefined): string {
    return categoria ? ROTULO_CATEGORIA_AUDITORIA[categoria] : '—';
  }

  rotuloAcao(acao: string | null | undefined): string {
    return acao ? (ROTULO_ACAO[acao] ?? acao) : '—';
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
    this.filtros.reset({ busca: '', categoria: null, dataDe: null, dataAte: null });
  }

  private carregar(): void {
    this.carregando.set(true);
    this.erro.set(null);
    const f = this.filtros.getRawValue();

    this.auditoriaService
      .auditoriaListar({
        busca: f.busca || undefined,
        categoria: f.categoria ?? undefined,
        dataDe: this.paraDataIso(f.dataDe),
        dataAte: this.paraDataIso(f.dataAte),
        pagina: this.pagina(),
        tamanhoPagina: this.tamanhoPagina(),
        ordenarPor: this.ordenacao.coluna(),
        descendente: this.ordenacao.descendente(),
      })
      .pipe(
        map((r) => r.dados),
        catchError(() => {
          this.erro.set('Não foi possível carregar a auditoria agora.');
          return of(null);
        }),
      )
      .subscribe((pag) => {
        this.carregando.set(false);
        this.registros.set(pag?.itens ?? []);
        this.total.set(pag?.totalItens ?? 0);
      });
  }

  /** "dd/MM/yyyy" para o resumo dos filtros. */
  private dataCurta(data: Date): string {
    const dia = String(data.getDate()).padStart(2, '0');
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    return `${dia}/${mes}/${data.getFullYear()}`;
  }

  /** Date → "yyyy-MM-dd" (o backend usa DateOnly — nunca enviar toISOString, que inclui hora/fuso). */
  private paraDataIso(data: Date | null): string | undefined {
    if (!data) return undefined;
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');
    return `${data.getFullYear()}-${mes}-${dia}`;
  }
}
