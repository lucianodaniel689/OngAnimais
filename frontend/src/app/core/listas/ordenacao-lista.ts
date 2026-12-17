import { signal } from '@angular/core';

// Ícones do cabeçalho ordenável (em constantes ICONE_* para o verificador de ícones enxergar).
const ICONE_SEM_ORDEM = 'swap_vert';
const ICONE_CRESCENTE = 'arrow_upward';
const ICONE_DECRESCENTE = 'arrow_downward';

/**
 * Estado da ordenação de uma lista do painel (padrão `.lista-tabela` + `button.lista-ordenar`):
 * coluna atual, direção, ícone e `aria-sort` de cada cabeçalho. Clicar na mesma coluna inverte;
 * clicar em outra começa crescente — exceto as colunas de `colunasDecrescentes` (datas: mais
 * recentes primeiro).
 *
 * ```ts
 * readonly ordenacao = new OrdenacaoLista<'nome' | 'dataCadastro'>('dataCadastro', true, ['dataCadastro']);
 * ordenar(c) { this.ordenacao.alternar(c); this.pagina.set(1); this.carregar(); }
 * ```
 * ```html
 * <th [attr.aria-sort]="ordenacao.ariaSort('nome')">
 *   <button class="lista-ordenar" [class.lista-ordenar--ativa]="ordenacao.coluna() === 'nome'"
 *     (click)="ordenar('nome')">Nome<mat-icon>{{ ordenacao.icone('nome') }}</mat-icon></button>
 * ```
 */
export class OrdenacaoLista<C extends string> {
  readonly coluna;
  readonly descendente;

  constructor(
    colunaInicial: C,
    descendenteInicial: boolean,
    private readonly colunasDecrescentes: readonly C[] = [],
  ) {
    this.coluna = signal<C>(colunaInicial);
    this.descendente = signal(descendenteInicial);
  }

  alternar(coluna: C): void {
    if (this.coluna() === coluna) {
      this.descendente.update((d) => !d);
    } else {
      this.coluna.set(coluna);
      this.descendente.set(this.colunasDecrescentes.includes(coluna));
    }
  }

  icone(coluna: C): string {
    if (this.coluna() !== coluna) {
      return ICONE_SEM_ORDEM;
    }
    return this.descendente() ? ICONE_DECRESCENTE : ICONE_CRESCENTE;
  }

  ariaSort(coluna: C): 'ascending' | 'descending' | null {
    if (this.coluna() !== coluna) {
      return null;
    }
    return this.descendente() ? 'descending' : 'ascending';
  }
}
