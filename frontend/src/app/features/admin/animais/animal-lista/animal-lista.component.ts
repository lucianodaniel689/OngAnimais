import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, map, of } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import {
  AnimalRespostaDto,
  AnimalService,
  EspecieAnimal,
  PorteAnimal,
  SexoAnimal,
  StatusAnimal,
} from '@app/core/api';
import {
  ESPECIES,
  ROTULO_ESPECIE,
  ROTULO_PORTE,
  ROTULO_SEXO,
  ROTULO_STATUS_ANIMAL,
  STATUS_ANIMAL,
} from '@app/core/models';
import {
  FotoResponsivaDirective,
  LoadingComponent,
  MudancaPagina,
  PaginacaoComponent,
  StatusAnimalBadgeComponent,
} from '@app/shared/components';
import { telaPequena } from '@app/core/layout/breakpoint.util';
import { OrdenacaoLista } from '@app/core/listas/ordenacao-lista';

const TAMANHOS_PAGINA = [10, 20, 50];


/** Colunas ordenáveis (whitelist do backend: `nome`, `especie`, `status`, `dataCadastro`). */
type ColunaOrdenavel = 'nome' | 'especie' | 'status' | 'dataCadastro';

/**
 * "Animais cadastrados" (design do Figma): busca, filtros com rótulo acima (no celular, atrás do
 * botão "Filtros"), resumo dos filtros ativos, tabela com linhas clicáveis no desktop e cartões no
 * celular, paginação e ordenação server-side (cabeçalhos com seta; padrão: mais recentes primeiro).
 */
@Component({
  selector: 'app-animal-lista',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FotoResponsivaDirective,
    RouterLink,
    DatePipe,
    NgTemplateOutlet,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    LoadingComponent,
    PaginacaoComponent,
    StatusAnimalBadgeComponent,
  ],
  templateUrl: './animal-lista.component.html',
  styleUrl: './animal-lista.component.scss',
})
export class AnimalListaComponent {
  private fb = inject(FormBuilder);
  private animalService = inject(AnimalService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  /** True em telas pequenas (≤ 768px): cartões em vez de tabela, filtros recolhidos. */
  protected readonly mobile = telaPequena();

  /** No celular os filtros começam recolhidos — a lista aparece primeiro. */
  readonly filtrosAbertos = signal(false);

  readonly idBusca = 'animal-lista-busca';
  readonly tamanhosPagina = TAMANHOS_PAGINA;
  readonly especies = ESPECIES;
  readonly statusOpcoes = STATUS_ANIMAL;
  readonly rotuloEspecie = ROTULO_ESPECIE;
  readonly rotuloSexo = ROTULO_SEXO;
  readonly rotuloPorte = ROTULO_PORTE;
  readonly rotuloStatus = ROTULO_STATUS_ANIMAL;

  readonly filtros = this.fb.nonNullable.group({
    busca: [''],
    especie: [null as EspecieAnimal | null],
    status: [null as StatusAnimal | null],
    ativo: [null as boolean | null],
  });

  /** Valores dos filtros como signal (para o resumo e a contagem do botão "Filtros"). */
  private readonly valoresFiltros = signal(this.filtros.getRawValue());

  readonly animais = signal<AnimalRespostaDto[]>([]);
  readonly total = signal(0);
  readonly carregando = signal(true);
  readonly erro = signal<string | null>(null);

  readonly pagina = signal(1);
  readonly tamanhoPagina = signal(10);
  /** Ordenação pelos cabeçalhos — padrão: mais recentes primeiro. */
  readonly ordenacao = new OrdenacaoLista<ColunaOrdenavel>('dataCadastro', true, ['dataCadastro']);

  /** Quantos dos seletores (espécie/status/situação) estão em uso — "Filtros (3)" no celular. */
  readonly qtdFiltrosAtivos = computed(() => {
    const f = this.valoresFiltros();
    return [f.especie, f.status, f.ativo ?? null].filter((v) => v !== null && v !== undefined).length;
  });

  /** "Gato · Reservado · Inativo" (com a busca entre aspas) — só com algum filtro em uso. */
  readonly resumoFiltros = computed(() => {
    const f = this.valoresFiltros();
    const partes = [
      f.busca?.trim() ? `"${f.busca.trim()}"` : '',
      f.especie ? ROTULO_ESPECIE[f.especie] : '',
      f.status ? ROTULO_STATUS_ANIMAL[f.status] : '',
      f.ativo === true ? 'Ativo' : f.ativo === false ? 'Inativo' : '',
    ].filter(Boolean);
    return partes.length ? partes.join(' · ') : null;
  });

  constructor() {
    // Filtros pré-aplicados via query params (ex.: KPI "Animais disponíveis" do dashboard).
    const qp = this.route.snapshot.queryParamMap;
    const statusInicial = qp.get('status') as StatusAnimal | null;
    const ativoInicial = qp.get('ativo');
    this.filtros.patchValue(
      {
        status:
          statusInicial && Object.values(StatusAnimal).includes(statusInicial) ? statusInicial : null,
        ativo: ativoInicial === 'true' ? true : ativoInicial === 'false' ? false : null,
      },
      { emitEvent: false },
    );
    this.valoresFiltros.set(this.filtros.getRawValue());

    // O resumo/contagem acompanham na hora; a busca no servidor espera a digitação parar.
    this.filtros.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.valoresFiltros.set(this.filtros.getRawValue()));

    this.filtros.valueChanges.pipe(debounceTime(300), takeUntilDestroyed()).subscribe(() => {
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
    this.filtros.reset({ busca: '', especie: null, status: null, ativo: null });
  }

  /** Linha inteira é clicável — abre a ficha completa do animal. */
  abrirFicha(id: number | undefined): void {
    if (id) {
      this.router.navigate(['/admin/animais', id]);
    }
  }

  rotuloCandidaturas(animal: AnimalRespostaDto): string {
    const n = animal.candidaturasPendentes ?? 0;
    return n === 1 ? '1 candidatura' : `${n} candidaturas`;
  }

  especieRotulo(especie: EspecieAnimal | undefined): string {
    return especie ? this.rotuloEspecie[especie] : '—';
  }

  sexoRotulo(sexo: SexoAnimal | undefined): string {
    return sexo ? this.rotuloSexo[sexo] : '—';
  }

  porteRotulo(porte: PorteAnimal | undefined): string {
    return porte ? this.rotuloPorte[porte] : '—';
  }

  private carregar(): void {
    this.carregando.set(true);
    this.erro.set(null);
    const f = this.filtros.getRawValue();

    this.animalService
      .animalListar({
        nome: f.busca || undefined,
        especie: f.especie ?? undefined,
        status: f.status ?? undefined,
        ativo: f.ativo ?? undefined,
        pagina: this.pagina(),
        tamanhoPagina: this.tamanhoPagina(),
        ordenarPor: this.ordenacao.coluna(),
        descendente: this.ordenacao.descendente(),
      })
      .pipe(
        map((r) => r.dados),
        catchError(() => {
          this.erro.set('Não foi possível carregar os animais agora.');
          return of(null);
        }),
      )
      .subscribe((pag) => {
        this.carregando.set(false);
        this.animais.set(pag?.itens ?? []);
        this.total.set(pag?.totalItens ?? 0);
      });
  }
}
