import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { AnimalRespostaDto } from '@app/core/api';
import { ROTULO_SEXO } from '@app/core/models';
import { SeloComponent } from '@app/shared/components/selo/selo.component';
import {
  FOTO_SEM_IMAGEM,
  FotoResponsivaDirective,
} from '@app/shared/components/foto-responsiva/foto-responsiva.directive';
import { abrirDetalheAnimal } from '@app/features/animais/animal-detalhe-dialog/animal-detalhe-dialog.component';

/** `sizes` padrão: a grade de `/adotar` (4 colunas ≥ 1024px, 3 ≥ 768px, 2 ≥ 480px, 1 no celular). */
const TAMANHOS_GRADE = '(min-width: 1024px) 250px, (min-width: 768px) 30vw, 50vw';

/**
 * Cartão de animal do site público — o cartão do "mural" do design do Figma "Home lúdica":
 * retrato, etiqueta numerada opcional (`numero`), nome em serifa, "4 meses · Fêmea"
 * a descrição em 2 linhas e "Conhecer {nome} →" no rodapé. O cartão inteiro é clicável e abre o
 * detalhe em modal. A foto é a
 * principal do animal em versão responsiva (`appFoto` + `srcset`).
 *
 * ```html
 * <app-animal-card [animal]="a" [numero]="i + 1" [prioridade]="i === 0 ? 'alta' : 'adiada'" />
 * ```
 */
@Component({
  selector: 'app-animal-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FotoResponsivaDirective, SeloComponent],
  templateUrl: './animal-card.component.html',
  styleUrl: './animal-card.component.scss',
})
export class AnimalCardComponent {
  private dialog = inject(MatDialog);

  readonly animal = input.required<AnimalRespostaDto>();

  /** Número da etiqueta inclinada sobre a foto ("01", "02"...). Sem ele, não há etiqueta. */
  readonly numero = input<number | null>(null);

  /**
   * Largura que a foto ocupa (`sizes` da imagem responsiva). O padrão serve à grade de `/adotar`;
   * o mural da home (3 colunas de 338px) informa o dele.
   */
  readonly tamanhos = input(TAMANHOS_GRADE);

  /**
   * Quando carregar a foto:
   * - `alta`: na hora e na frente de tudo (`fetchpriority="high"`) — só o 1º card: no celular é a
   *   maior imagem da tela (LCP).
   * - `normal`: na hora, sem prioridade.
   * - `adiada`: `loading="lazy"` — o navegador carrega quando chega perto da tela (as que já estão
   *   visíveis carregam normalmente).
   *
   * Medido: carregar os 4 primeiros na hora (com ou sem prioridade alta) fazia os 4 disputarem a
   * banda no celular, onde só 1 aparece — o LCP piorava. Em `/adotar`: 1º `alta`, resto `adiada`.
   */
  readonly prioridade = input<'alta' | 'normal' | 'adiada'>('adiada');

  readonly fotoPadrao = FOTO_SEM_IMAGEM;

  readonly numeroFormatado = computed(() => {
    const n = this.numero();
    return n ? String(n).padStart(2, '0') : null;
  });

  /** Tom da etiqueta numerada: verde-claro, realce e pêssego, alternando como no design. */
  readonly tom = computed(() => (((this.numero() ?? 1) - 1) % 3) + 1);

  /** "4 meses · Fêmea" — sem o porte (pedido do cliente; ele segue na modal do animal e no
   *  filtro de `/adotar`). */
  readonly meta = computed(() => {
    const { idadeAproximada, sexo } = this.animal();
    return [idadeAproximada ?? '', sexo ? ROTULO_SEXO[sexo] : '']
      .filter(Boolean)
      .join(' · ');
  });

  abrirModal(): void {
    const animalId = this.animal().id;
    if (!animalId) {
      return;
    }
    abrirDetalheAnimal(this.dialog, animalId);
  }
}
