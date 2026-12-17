import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Esqueleto do `app-animal-card`: o mesmo formato do cartão (foto, nome, "idade · sexo · porte",
 * 2 linhas de descrição e a ação) em blocos de papel kraft, com um brilho que passa devagar —
 * ocupa o lugar dos cartões enquanto a lista carrega, para a página não "pular" quando os dados
 * chegam (NN/g: telas de esqueleto para esperas de 1 a 10 s).
 *
 * É só visual (`aria-hidden`): quem usa coloca, junto da grade, um aviso para leitor de tela —
 * `<p class="sr-only" role="status">Carregando animais...</p>`. Com `prefers-reduced-motion`, o
 * brilho não anda.
 *
 * ```html
 * @for (i of [1, 2, 3]; track i) { <app-animal-card-esqueleto /> }
 * ```
 */
@Component({
  selector: 'app-animal-card-esqueleto',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <div class="esqueleto">
      <span class="esqueleto__bloco esqueleto__foto"></span>
      <div class="esqueleto__perfil">
        <span class="esqueleto__bloco esqueleto__nome"></span>
        <span class="esqueleto__bloco esqueleto__meta"></span>
        <span class="esqueleto__bloco esqueleto__linha"></span>
        <span class="esqueleto__bloco esqueleto__linha esqueleto__linha--curta"></span>
        <span class="esqueleto__bloco esqueleto__acao"></span>
      </div>
    </div>
  `,
  styles: `
    /* Mesmas medidas do app-animal-card: papel com borda fina, cantos de 13px, 14px de respiro,
       foto 338:205 de cantos de 7px e o perfil com 8px de recuo. */
    :host {
      display: block;
      height: 100%;
    }

    .esqueleto {
      display: flex;
      flex-direction: column;
      gap: 12px;
      height: 100%;
      padding: 14px;
      border: 1px solid var(--cor-borda);
      border-radius: 13px;
      background-color: var(--cor-superficie);
    }

    .esqueleto__perfil {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 9px;
      padding: 4px 8px 1px;
    }

    /* Bloco kraft com uma faixa clara que atravessa da esquerda para a direita. */
    .esqueleto__bloco {
      display: block;
      border-radius: 6px;
      background: linear-gradient(
          90deg,
          transparent 0%,
          color-mix(in srgb, var(--cor-superficie) 65%, transparent) 50%,
          transparent 100%
        )
        -150% 0 / 60% 100% no-repeat,
        var(--cor-superficie-alt);
      animation: esqueleto-brilho 1.6s ease-in-out infinite;
    }

    .esqueleto__foto {
      aspect-ratio: 338 / 205;
      border-radius: 7px;
    }

    .esqueleto__nome {
      width: 55%;
      height: 30px;
    }

    .esqueleto__meta {
      width: 72%;
      height: 14px;
    }

    .esqueleto__linha {
      width: 100%;
      height: 13px;
    }

    .esqueleto__linha--curta {
      width: 80%;
    }

    .esqueleto__acao {
      width: 45%;
      height: 14px;
      margin-top: auto;
    }

    @keyframes esqueleto-brilho {
      to {
        background-position:
          250% 0,
          0 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .esqueleto__bloco {
        animation: none;
      }
    }
  `,
})
export class AnimalCardEsqueletoComponent {}
