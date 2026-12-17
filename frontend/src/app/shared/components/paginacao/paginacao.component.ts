import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';

/** Página e tamanho escolhidos (página começa em 1). */
export interface MudancaPagina {
  pagina: number;
  tamanhoPagina: number;
}

/**
 * Rodapé de paginação das listas do painel (design do Figma "Animais cadastrados"): "Itens por
 * página: 10 ⌄" à esquerda e "1–10 de 24" + botões ‹ › à direita (no celular, em duas linhas).
 * Substitui o `mat-paginator` nas listas redesenhadas. Mudar o tamanho volta para a página 1.
 *
 * ```html
 * <app-paginacao [pagina]="pagina()" [tamanhoPagina]="tamanho()" [total]="total()"
 *   (mudou)="aoPaginar($event)" />
 * ```
 */
@Component({
  selector: 'app-paginacao',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, MatSelectModule],
  template: `
    <label class="paginacao__tamanho">
      <span>Itens por página:</span>
      <mat-select
        class="paginacao__select"
        [value]="tamanhoPagina()"
        (valueChange)="mudou.emit({ pagina: 1, tamanhoPagina: $event })"
        aria-label="Itens por página"
      >
        @for (t of tamanhos(); track t) {
          <mat-option [value]="t">{{ t }}</mat-option>
        }
      </mat-select>
    </label>

    <div class="paginacao__navegar">
      <span class="paginacao__intervalo" aria-live="polite">{{ intervalo() }}</span>
      <button
        type="button"
        class="paginacao__botao"
        [disabled]="pagina() <= 1"
        (click)="mudou.emit({ pagina: pagina() - 1, tamanhoPagina: tamanhoPagina() })"
        aria-label="Página anterior"
      >
        <mat-icon>chevron_left</mat-icon>
      </button>
      <button
        type="button"
        class="paginacao__botao"
        [disabled]="pagina() >= totalPaginas()"
        (click)="mudou.emit({ pagina: pagina() + 1, tamanhoPagina: tamanhoPagina() })"
        aria-label="Próxima página"
      >
        <mat-icon>chevron_right</mat-icon>
      </button>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--esp-3) var(--esp-4);
      color: var(--cor-texto-suave);
      font-size: 13px;
    }

    .paginacao__tamanho {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .paginacao__select {
      --mat-select-enabled-trigger-text-color: var(--cor-texto-suave);
      --mat-select-trigger-text-size: 13px;
      width: auto;
      min-width: 44px;
    }

    .paginacao__navegar {
      display: inline-flex;
      align-items: center;
      gap: var(--esp-3);
      margin-left: auto;
    }

    .paginacao__intervalo {
      margin-right: var(--esp-2);
      white-space: nowrap;
    }

    .paginacao__botao {
      display: inline-grid;
      place-items: center;
      width: 32px;
      height: 32px;
      padding: 0;
      border: 1px solid var(--cor-borda);
      border-radius: 10px;
      background-color: var(--cor-superficie);
      color: var(--cor-primaria);
      cursor: pointer;
    }

    .paginacao__botao:hover:not(:disabled) {
      background-color: var(--cor-superficie-alt);
    }

    .paginacao__botao:focus-visible {
      outline: 2px solid var(--cor-primaria);
      outline-offset: 2px;
    }

    .paginacao__botao:disabled {
      color: var(--cor-borda);
      cursor: default;
    }

    .paginacao__botao mat-icon {
      width: 20px;
      height: 20px;
      font-size: 20px;
    }
  `,
})
export class PaginacaoComponent {
  /** Página atual (começa em 1). */
  readonly pagina = input.required<number>();
  readonly tamanhoPagina = input.required<number>();
  /** Total de itens (o `totalItens` do `ResultadoPaginado`). */
  readonly total = input.required<number>();
  readonly tamanhos = input<readonly number[]>([10, 20, 50]);

  readonly mudou = output<MudancaPagina>();

  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.total() / this.tamanhoPagina())));

  /** "1–10 de 24" (ou "0–0 de 0"). */
  readonly intervalo = computed(() => {
    const total = this.total();
    if (total === 0) {
      return '0–0 de 0';
    }
    const inicio = (this.pagina() - 1) * this.tamanhoPagina() + 1;
    const fim = Math.min(this.pagina() * this.tamanhoPagina(), total);
    return `${inicio}–${fim} de ${total}`;
  });
}
