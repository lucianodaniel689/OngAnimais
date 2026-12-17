import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Uma pegada do rastro: altura na página (%), lado e pé (o direito fica um pouco mais para dentro). */
interface Pegada {
  readonly topo: number;
  readonly lado: 'esquerda' | 'direita';
  readonly pe: 'esquerdo' | 'direito';
  /** Pequena variação de ângulo, para o rastro não parecer carimbado. */
  readonly giro: number;
}

/** Trechos do rastro (em % da altura da home): o bicho anda por uma margem, "passa por trás" do
 * conteúdo e reaparece na outra. Termina antes do "Venha nos conhecer", que tem fundo próprio. */
const TRECHOS: readonly { de: number; ate: number; lado: Pegada['lado'] }[] = [
  { de: 2, ate: 24, lado: 'esquerda' },
  { de: 28, ate: 54, lado: 'direita' },
  { de: 58, ate: 80, lado: 'esquerda' },
];

/** Distância entre uma pegada e a seguinte, em % da altura da página. */
const PASSO = 2.4;

/**
 * Rastro de patinhas no fundo da home: pegadas bem apagadas nas margens laterais, que surgem uma a
 * uma conforme a pessoa rola — como um bicho andando pela página.
 *
 * Leve de propósito: só CSS (`animation-timeline: view()` — a animação de cada pegada segue a
 * posição dela na tela, sem JavaScript na rolagem; o navegador anima só opacidade/escala).
 * Navegador sem suporte e quem pediu menos movimento veem as pegadas paradas. Decorativo
 * (`aria-hidden`), fica atrás do conteúdo e some sob as seções de fundo próprio (faixa, contato).
 */
@Component({
  selector: 'app-rastro-patas',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (p of pegadas; track $index) {
      <span
        class="pegada"
        [class.pegada--direita]="p.lado === 'direita'"
        [class.pegada--pe-direito]="p.pe === 'direito'"
        [style.top.%]="p.topo"
        [style.--pegada-giro.deg]="p.giro"
      ></span>
    }
  `,
  styleUrl: './rastro-patas.component.scss',
  host: { 'aria-hidden': 'true' },
})
export class RastroPatasComponent {
  readonly pegadas: readonly Pegada[] = TRECHOS.flatMap(({ de, ate, lado }) => {
    const quantidade = Math.floor((ate - de) / PASSO) + 1;
    return Array.from({ length: quantidade }, (_, i): Pegada => ({
      topo: de + i * PASSO,
      lado,
      pe: i % 2 === 0 ? 'esquerdo' : 'direito',
      // Variação fixa (não aleatória: o rastro é o mesmo a cada visita).
      giro: [-6, 4, -2, 7, -5, 2][i % 6],
    }));
  });
}
