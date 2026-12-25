import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { catchError, map, of } from 'rxjs';
import { AnimalRespostaDto, AnimalService, SexoAnimal } from '@app/core/api';
import { ConfiguracaoOngService } from '@app/core/config/configuracao-ong.service';
import { ROTULO_SEXO, SEXOS } from '@app/core/models';
import {
  AnimalCardComponent,
  AnimalCardEsqueletoComponent,
  FiltroPilulasComponent,
  OpcaoFiltro,
} from '@app/shared/components';

/** Quantidade de cards exibidos antes de "Mostrar mais". */
const QUANTIDADE_INICIAL = 12;

/** Cartões-esqueleto enquanto carrega: duas linhas da grade no desktop (4 colunas). */
const ESQUELETOS = [1, 2, 3, 4, 5, 6, 7, 8];

/**
 * Valores de `ordem` (a ordem natural do enum: Pequeno → Médio → Grande) que aparecem em algum
 * animal da lista — o filtro não oferece opção sem animal.
 */
function presentes<T>(
  ordem: readonly T[],
  lista: readonly AnimalRespostaDto[],
  campo: (a: AnimalRespostaDto) => T | undefined | null,
): T[] {
  const vistos = new Set(lista.map(campo));
  return ordem.filter((valor) => vistos.has(valor));
}

/**
 * Página pública "Quero adotar" (`/adotar`, design do Figma): todos os animais disponíveis, com
 * filtro em pílulas por sexo (client-side sobre a lista já carregada — sem espécie nem porte: a
 * ONG atende só gatos). Estados:
 * lista, filtro sem resultado ("Limpar filtros") e lista vazia (link para "Formas de ajudar").
 * Extraída da home — lá fica só o carrossel de destaques + o CTA que traz pra cá.
 */
@Component({
  selector: 'app-animais-disponiveis',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    AnimalCardComponent,
    AnimalCardEsqueletoComponent,
    FiltroPilulasComponent,
  ],
  templateUrl: './animais-disponiveis.component.html',
  styleUrl: './animais-disponiveis.component.scss',
})
export class AnimaisDisponiveisComponent {
  private animalService = inject(AnimalService);

  /** Nome da ONG no subtítulo ("Todos os animais disponíveis para adoção na {nome}."). */
  readonly nomeOng = inject(ConfiguracaoOngService).nomeOng;

  readonly animais = signal<AnimalRespostaDto[]>([]);
  readonly carregando = signal(true);
  readonly esqueletos = ESQUELETOS;
  readonly erro = signal<string | null>(null);

  readonly sexoSelecionado = signal<SexoAnimal | null>(null);
  readonly mostrarTodos = signal(false);

  // Opções do filtro: só os valores presentes na lista carregada (o grupo só aparece quando há
  // mais de um — filtrar por algo que não existe não ajuda ninguém), com a contagem.
  readonly opcoesSexo = computed<OpcaoFiltro[]>(() =>
    presentes(SEXOS, this.animais(), (a) => a.sexo).map((s) => ({
      valor: s,
      rotulo: ROTULO_SEXO[s],
      quantidade: this.animais().filter((a) => a.sexo === s).length,
    })),
  );

  readonly temFiltros = computed(() => this.opcoesSexo().length > 1);

  readonly animaisFiltrados = computed(() => {
    const sexo = this.sexoSelecionado();
    return sexo ? this.animais().filter((a) => a.sexo === sexo) : this.animais();
  });

  readonly animaisExibidos = computed(() => {
    const lista = this.animaisFiltrados();
    return this.mostrarTodos() ? lista : lista.slice(0, QUANTIDADE_INICIAL);
  });

  readonly temMaisParaMostrar = computed(
    () => !this.mostrarTodos() && this.animaisFiltrados().length > QUANTIDADE_INICIAL,
  );

  /** "9 animais esperando por um lar" (ou "0 animais disponíveis no momento"). */
  readonly contagem = computed(() => {
    const total = this.animais().length;
    if (total === 0) {
      return '0 animais disponíveis no momento';
    }
    return total === 1 ? '1 animal esperando por um lar' : `${total} animais esperando por um lar`;
  });

  /** "2 resultados · Fêmea" — só com o filtro ativo. */
  readonly resumoFiltros = computed(() => {
    const sexo = this.sexoSelecionado();
    if (!sexo) {
      return null;
    }
    const total = this.animaisFiltrados().length;
    return `${total === 1 ? '1 resultado' : `${total} resultados`} · ${ROTULO_SEXO[sexo]}`;
  });

  constructor() {
    this.carregarDisponiveis();
  }

  filtrarPorSexo(sexo: string | null): void {
    this.sexoSelecionado.set(sexo as SexoAnimal | null);
    this.mostrarTodos.set(false);
  }

  limparFiltros(): void {
    this.sexoSelecionado.set(null);
    this.mostrarTodos.set(false);
  }

  mostrarMais(): void {
    this.mostrarTodos.set(true);
  }

  private carregarDisponiveis(): void {
    this.carregando.set(true);
    this.animalService
      .animalListarDisponiveis()
      .pipe(
        map((r) => r.dados ?? []),
        catchError(() => {
          this.erro.set('Não foi possível carregar os animais agora.');
          return of([] as AnimalRespostaDto[]);
        }),
      )
      .subscribe((lista) => {
        this.animais.set(lista);
        this.carregando.set(false);
      });
  }
}
