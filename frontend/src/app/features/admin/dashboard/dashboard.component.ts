import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import {
  AdocaoRespostaDto,
  AdocaoService,
  AnimalService,
  StatusAdocao,
  StatusAnimal,
} from '@app/core/api';
import { AuthService } from '@app/core/auth/auth.service';
import { ROTULO_SITUACAO_QUESTIONARIO } from '@app/core/models';
import {
  FotoResponsivaDirective,
  LoadingComponent,
  SeloComponent,
  StatTileComponent,
} from '@app/shared/components';
import { corSituacaoQuestionario } from '../adocoes/adocao-questionario/situacao-questionario.util';

/**
 * Página inicial do painel (design do Figma "Dashboard"): saudação, cartões de número (KPIs que
 * abrem a lista já filtrada) e as solicitações de adoção pendentes — até 5, com a foto do animal,
 * cada linha levando à ficha da candidatura.
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    DatePipe,
    MatButtonModule,
    MatIconModule,
    StatTileComponent,
    LoadingComponent,
    FotoResponsivaDirective,
    SeloComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  private animalService = inject(AnimalService);
  private adocaoService = inject(AdocaoService);
  private auth = inject(AuthService);

  readonly usuario = this.auth.usuario;
  /** "Ana" de "Ana Souza" — a saudação usa só o primeiro nome. */
  readonly primeiroNome = computed(() => this.usuario()?.nome?.trim().split(/\s+/)[0] ?? '');
  readonly animaisDisponiveis = signal<number | null>(null);
  readonly adocoesPendentesTotal = signal<number | null>(null);
  readonly animaisEmTratamento = signal<number | null>(null);

  // Falha por KPI: o tile mostra "—" em vez de um 0 enganoso.
  readonly erroAnimais = signal(false);
  readonly erroAdocoes = signal(false);
  readonly erroTratamento = signal(false);

  readonly adocoesPendentesPreview = signal<AdocaoRespostaDto[]>([]);
  /** Selo "Questionário: …" de cada solicitação pendente (mesmas cores da lista de adoções). */
  readonly rotuloQuestionario = ROTULO_SITUACAO_QUESTIONARIO;
  readonly corQuestionario = corSituacaoQuestionario;
  readonly carregandoPendentes = signal(true);

  // Query params dos tiles: clicar num KPI abre a lista de destino já com o
  // mesmo filtro que gerou o número (as listas leem esses params ao iniciar).
  readonly filtroAnimaisDisponiveis = { status: StatusAnimal.Disponivel, ativo: 'true' };
  readonly filtroAdocoesPendentes = { status: StatusAdocao.Pendente };
  readonly filtroAnimaisEmTratamento = { status: StatusAnimal.EmTratamento, ativo: 'true' };

  constructor() {
    this.carregarKpis();
  }

  private carregarKpis(): void {
    forkJoin({
      animais: this.animalService
        .animalListar({ status: StatusAnimal.Disponivel, ativo: true, tamanhoPagina: 1 })
        .pipe(
          map((r): number | null => r.dados?.totalItens ?? 0),
          catchError(() => of(null)),
        ),
      adocoes: this.adocaoService
        .adocaoListar({
          status: StatusAdocao.Pendente,
          tamanhoPagina: 5,
          ordenarPor: 'dataSolicitacao',
          descendente: true,
        })
        .pipe(
          map((r) => r.dados ?? { totalItens: 0, itens: [] }),
          catchError(() => of(null)),
        ),
      emTratamento: this.animalService
        .animalListar({ status: StatusAnimal.EmTratamento, ativo: true, tamanhoPagina: 1 })
        .pipe(
          map((r): number | null => r.dados?.totalItens ?? 0),
          catchError(() => of(null)),
        ),
    }).subscribe(({ animais, adocoes, emTratamento }) => {
      // null = a chamada falhou (ver catchError acima).
      this.animaisDisponiveis.set(animais);
      this.erroAnimais.set(animais === null);
      this.adocoesPendentesTotal.set(adocoes?.totalItens ?? null);
      this.adocoesPendentesPreview.set(adocoes?.itens ?? []);
      this.erroAdocoes.set(adocoes === null);
      this.animaisEmTratamento.set(emTratamento);
      this.erroTratamento.set(emTratamento === null);
      this.carregandoPendentes.set(false);
    });
  }
}
