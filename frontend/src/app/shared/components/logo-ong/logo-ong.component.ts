import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Símbolo da ONG (design do Figma "Home lúdica"): selo redondo na cor escura de destaque com a
 * pata na cor de realce — o desenho da pata (`public/home/pata.svg`) é usado como máscara, então
 * as duas cores vêm dos tokens.
 * Usado no cabeçalho, no menu do painel, no login e na modal do animal — sempre ao lado do nome
 * da ONG, por isso é decorativo (`aria-hidden`).
 *
 * ```html
 * <app-logo-ong [altura]="32" />
 * ```
 */
@Component({
  selector: 'app-logo-ong',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      class="logo-ong__selo"
      [style.width.px]="altura()"
      [style.height.px]="altura()"
      aria-hidden="true"
      ><span class="logo-ong__pata"></span
    ></span>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      flex-shrink: 0;
    }

    /* Selo de 40px com a pata de 23px no Figma (57,5%). */
    .logo-ong__selo {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      background-color: var(--cor-primaria-escura);
    }

    /* A pata do Figma ocupa 85% × 73% da caixa de 23px (proporção do desenho: 19,6 × 16,8). */
    .logo-ong__pata {
      width: 49%;
      height: 42%;
      background-color: var(--cor-realce);
      mask: url('/home/pata.svg') center / 100% 100% no-repeat;
    }
  `,
})
export class LogoOngComponent {
  /** Altura (e largura) do selo em px. */
  readonly altura = input(32);
}
