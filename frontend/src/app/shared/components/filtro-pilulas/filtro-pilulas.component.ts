import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Uma opção do filtro: o valor (enviado em `valor`), o texto da pílula e, opcionalmente, quantos itens ela traz. */
export interface OpcaoFiltro {
  valor: string;
  rotulo: string;
  /**
   * Quantos itens a opção mostraria (já combinada com os outros filtros ativos) — vira "Gato (4)".
   * Com `0` a pílula fica desabilitada: escolher levaria a uma lista vazia.
   */
  quantidade?: number;
}

/**
 * Grupo de filtro em pílulas (design do Figma "Quero adotar"): rótulo + "Todos" + uma pílula por
 * opção; só uma ativa por vez, na cor de destaque. No celular as pílulas formam uma faixa que
 * rola para o lado (com uma seta › ao lado do rótulo indicando que há mais); a partir de 768px
 * quebram linha normalmente. Cada pílula é um `<button>` com `aria-pressed`.
 *
 * Com `quantidade` nas opções (e `quantidadeTodos` para o "Todos"), cada pílula mostra quantos
 * itens traz — "Gato (4)" — e as de zero ficam desabilitadas (Baymard: a pessoa sabe antes de
 * clicar o que vai encontrar e não cai numa lista vazia).
 *
 * ```html
 * <app-filtro-pilulas rotulo="Espécie" [opcoes]="especies" [(valor)]="especieSelecionada" />
 * ```
 * `valor` é `null` quando "Todos" está ativo.
 */
@Component({
  selector: 'app-filtro-pilulas',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <div class="filtro__cabecalho">
      <span class="filtro__rotulo" [id]="idRotulo">{{ rotulo() }}</span>
      <mat-icon class="filtro__mais" aria-hidden="true">chevron_right</mat-icon>
    </div>
    <div class="filtro__faixa" role="group" [attr.aria-labelledby]="idRotulo">
      <button
        type="button"
        class="filtro__pilula"
        [class.filtro__pilula--ativa]="valor() === null"
        [attr.aria-pressed]="valor() === null"
        (click)="valor.set(null)"
      >
        Todos
        @if (quantidadeTodos() !== null) {
          <span class="filtro__quantidade">({{ quantidadeTodos() }})</span>
        }
      </button>
      @for (opcao of opcoes(); track opcao.valor) {
        <button
          type="button"
          class="filtro__pilula"
          [class.filtro__pilula--ativa]="valor() === opcao.valor"
          [attr.aria-pressed]="valor() === opcao.valor"
          [disabled]="opcao.quantidade === 0 && valor() !== opcao.valor"
          (click)="valor.set(opcao.valor)"
        >
          {{ opcao.rotulo }}
          @if (opcao.quantidade !== undefined) {
            <span class="filtro__quantidade">({{ opcao.quantidade }})</span>
          }
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0; /* sem isso a faixa cresce para caber tudo em vez de rolar */
    }

    .filtro__cabecalho {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .filtro__rotulo {
      font-size: var(--texto-sm);
      font-weight: 800;
    }

    .filtro__mais {
      width: 18px;
      height: 18px;
      font-size: 18px;
      color: var(--cor-texto-suave);
    }

    /* Celular: faixa com rolagem lateral, sem barra visível. */
    .filtro__faixa {
      display: flex;
      gap: var(--esp-2);
      overflow-x: auto;
      padding: 2px; /* anel de foco não é cortado */
      margin: -2px;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;
    }

    .filtro__faixa::-webkit-scrollbar {
      display: none;
    }

    .filtro__pilula {
      flex-shrink: 0;
      min-width: 112px;
      height: 44px; /* área de toque mínima (WCAG 2.5.5) */
      padding: 0 var(--esp-4);
      border: 1px solid var(--cor-borda);
      border-radius: var(--raio-full);
      background-color: var(--cor-superficie);
      color: var(--cor-texto);
      font: inherit;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      transition:
        background-color var(--transicao-rapida),
        border-color var(--transicao-rapida);
    }

    .filtro__pilula:hover {
      border-color: var(--cor-primaria);
    }

    .filtro__pilula:focus-visible {
      outline: 2px solid var(--cor-primaria);
      outline-offset: 2px;
    }

    .filtro__pilula--ativa,
    .filtro__pilula--ativa:hover {
      border-color: var(--cor-primaria);
      background-color: var(--cor-primaria);
      color: var(--cor-texto-inverso);
    }

    /* "(4)": mais leve que o rótulo; na pílula ativa herda o texto claro. */
    .filtro__quantidade {
      margin-left: 2px;
      color: var(--cor-texto-suave);
      font-weight: 600;
    }

    .filtro__pilula--ativa .filtro__quantidade {
      color: inherit;
    }

    /* Opção que levaria a uma lista vazia: tracejada, sem hover nem clique. */
    .filtro__pilula:disabled {
      border-style: dashed;
      background-color: transparent;
      color: var(--cor-texto-suave);
      cursor: not-allowed;
    }

    /* Desktop: pílulas do tamanho do texto, quebrando linha; sem a seta de "tem mais". */
    @media (min-width: 768px) {
      .filtro__mais {
        display: none;
      }

      .filtro__faixa {
        flex-wrap: wrap;
        overflow-x: visible;
      }

      .filtro__pilula {
        min-width: 0;
      }
    }
  `,
})
export class FiltroPilulasComponent {
  private static proximoId = 0;

  /** Nome do grupo ("Espécie", "Porte"...). */
  readonly rotulo = input.required<string>();
  /** Opções além de "Todos". */
  readonly opcoes = input.required<readonly OpcaoFiltro[]>();
  /** Quantos itens o "Todos" traz — `null` (padrão) não mostra número. */
  readonly quantidadeTodos = input<number | null>(null);
  /** Opção ativa (`null` = "Todos"). Use `[(valor)]`. */
  readonly valor = model<string | null>(null);

  readonly idRotulo = `filtro-pilulas-${++FiltroPilulasComponent.proximoId}`;
}
