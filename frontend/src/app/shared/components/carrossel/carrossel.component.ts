import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  OnInit,
  afterNextRender,
  contentChildren,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { CarrosselSlideDirective } from './carrossel-slide.directive';

/** Peso do arrasto: fração do movimento do ponteiro no começo do arrasto. */
const PESO_INICIAL = 0.7;
/** Peso do arrasto: deslocamento máximo da trilha, em fração da largura do carrossel. */
const PESO_ALCANCE = 0.4;
/** Peso do arrasto: quanto do que falta a trilha anda por quadro (o "atraso" atrás do ponteiro). */
const PESO_SUAVIZACAO = 0.3;

/** `padrao`: indicadores abaixo dos slides. `destaque`: indicadores sobre a imagem (hero). */
export type CarrosselVariante = 'padrao' | 'destaque';

/**
 * Carrossel reutilizável, mobile-first.
 * - Slides definidos via `<ng-template appCarrosselSlide>` (conteúdo livre).
 * - Navegação por setas, indicadores (bolinhas), arrasto (dedo ou mouse — a trilha acompanha o
 *   movimento) e autoplay. Depois de um arrasto, o clique é engolido (o slide clicável não abre).
 * - `[dicaArrastar]="true"`: ao aparecer na tela, a trilha dá uma "espiada" para o lado e volta
 *   (mostra a borda do próximo slide) — indicação leve de que dá para arrastar.
 * - Autoplay desligado para quem pediu menos movimento (`prefers-reduced-motion`).
 * - Desempenho (PC fraco): o `pointermove` fica fora do Angular e, no arrasto, a posição vai
 *   direto no `style` da trilha — mover o mouse ou arrastar não reprocessa a página a cada pixel.
 * - "Peso" no arrasto (sutil, o mesmo das fichas da home): a trilha anda menos que o ponteiro
 *   (70% no começo, com resistência até no máximo 40% da largura) e vem um pouco atrás dele
 *   (`requestAnimationFrame`, 30% do que falta por quadro; sem esse atraso com
 *   `prefers-reduced-motion`). O limite de troca continua medido no ponteiro.
 * - `variante="destaque"`: para carrossel de página inteira (hero da home) — indicadores
 *   sobrepostos no canto da imagem e setas maiores, sem roubar altura da foto.
 *
 * Uso:
 * ```html
 * <app-carrossel [intervalo]="5000">
 *   <ng-template appCarrosselSlide>...slide 1...</ng-template>
 *   <ng-template appCarrosselSlide>...slide 2...</ng-template>
 * </app-carrossel>
 * ```
 */
@Component({
  selector: 'app-carrossel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, MatIconModule],
  templateUrl: './carrossel.component.html',
  styleUrl: './carrossel.component.scss',
  host: {
    '(pointerenter)': 'pausar()',
    '(pointerleave)': 'retomar()',
    '[class.carrossel--destaque]': "variante() === 'destaque'",
  },
})
export class CarrosselComponent implements OnInit {
  /** Slides projetados. */
  readonly slides = contentChildren(CarrosselSlideDirective);

  /** Intervalo do autoplay em ms (0 desliga). */
  readonly intervalo = input<number>(5000);
  /** Texto acessível do carrossel. */
  readonly rotulo = input<string>('Carrossel');
  /** Aparência — ver `CarrosselVariante`. */
  readonly variante = input<CarrosselVariante>('padrao');
  /**
   * Mostra as setas anterior/próximo. O hero da home desliga (design do Figma: só os pontos) —
   * a navegação continua pelos pontos, pelo swipe e pelo autoplay.
   */
  readonly setas = input<boolean>(true);
  /**
   * Indicação de arrasto: uma vez, logo depois que o carrossel aparece na tela, a trilha desliza
   * um pouco para o lado e volta, mostrando a borda do próximo slide. Não acontece se a pessoa já
   * mexeu no carrossel, com um slide só ou com `prefers-reduced-motion`.
   */
  readonly dicaArrastar = input<boolean>(false);

  readonly indiceAtual = signal(0);
  private readonly pausado = signal(false);
  private readonly destroyRef = inject(DestroyRef);

  /**
   * Slides já exibidos (ou vizinhos de um exibido). Só esses têm o conteúdo renderizado: o atual,
   * o próximo e o anterior (para a transição/swipe não mostrar um slide vazio) — os demais ficam
   * vazios até chegar a vez. Desempenho: sem isso, um carrossel de fotos baixava **todas** as fotos
   * na abertura da página (o `loading="lazy"` não ajuda — os slides fora da tela estão na mesma
   * faixa vertical). Uma vez renderizado, fica: voltar a ele não baixa de novo nem pisca.
   */
  private readonly renderizados = signal<ReadonlySet<number>>(new Set([0]));

  /** O slide `indice` deve ter o conteúdo no DOM? */
  deveRenderizar(indice: number): boolean {
    return this.renderizados().has(indice);
  }

  // --- Arrasto ---------------------------------------------------------------------------
  private readonly janela = viewChild.required<ElementRef<HTMLElement>>('janela');
  private readonly trilha = viewChild.required<ElementRef<HTMLElement>>('trilha');
  private readonly zona = inject(NgZone);
  /** Deslocamento extra da trilha em px (arrasto em andamento ou a "espiada" da dica). */
  readonly deslocamento = signal(0);
  /** Arrasto em andamento: a trilha segue o ponteiro sem transição. */
  readonly arrastando = signal(false);
  private xInicial: number | null = null;
  /** A pessoa já mexeu no carrossel — a dica de arrasto não precisa mais aparecer. */
  private interagiu = false;
  /** Último gesto foi um arrasto: o clique que vem logo depois não deve abrir o slide. */
  private engolirClique = false;
  /** px de movimento até o gesto deixar de ser um toque e virar arrasto. */
  private static readonly INICIO_ARRASTO = 8;
  /** px de arrasto para trocar de slide ao soltar. */
  private static readonly LIMITE_TROCA = 40;
  /** px que a trilha desliza na dica de arrasto. */
  private static readonly DISTANCIA_DICA = 44;
  /** Onde a trilha deve chegar (já com o peso) e onde ela está agora, em px. */
  private alvoArrasto = 0;
  private posicaoArrasto = 0;
  private quadroArrasto: number | null = null;
  /** Quem pediu menos movimento: a trilha segue o alvo na hora, sem o atraso. */
  private readonly semSuavizacao =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** `transform` da trilha: o slide atual + o deslocamento do arrasto/dica. */
  transformTrilha(deslocamento = this.deslocamento()): string {
    return `translateX(calc(${-this.indiceAtual() * 100}% + ${deslocamento}px))`;
  }

  constructor() {
    // Garante que o índice nunca fique fora do range se a lista de slides mudar.
    effect(() => {
      const total = this.slides().length;
      if (total > 0 && this.indiceAtual() >= total) {
        this.indiceAtual.set(0);
      }
    });

    afterNextRender(() => {
      const janela = this.janela().nativeElement;
      // Fase de captura: o clique que fecha um arrasto não chega ao conteúdo do slide (ex.: o
      // slide do hero é um botão que abre a modal do animal).
      const aoClicar = (evento: MouseEvent) => {
        if (this.engolirClique) {
          evento.stopPropagation();
          evento.preventDefault();
          this.engolirClique = false;
        }
      };
      janela.addEventListener('click', aoClicar, true);
      // `pointermove` fora do Angular: dispara a cada pixel, inclusive só com o mouse passando.
      const aoMover = (evento: PointerEvent) => this.aoMoverArrasto(evento);
      this.zona.runOutsideAngular(() => janela.addEventListener('pointermove', aoMover));
      this.destroyRef.onDestroy(() => {
        janela.removeEventListener('click', aoClicar, true);
        janela.removeEventListener('pointermove', aoMover);
      });
      this.agendarDicaArrastar(janela);
    });

    // Atual + vizinhos (circular: no 1º slide, o "anterior" é o último).
    effect(() => {
      const total = this.slides().length;
      if (total === 0) {
        return;
      }
      const atual = this.indiceAtual();
      const vizinhos = [atual, (atual + 1) % total, (atual - 1 + total) % total];
      const ja = untracked(this.renderizados);
      if (vizinhos.every((i) => ja.has(i))) {
        return;
      }
      this.renderizados.set(new Set([...ja, ...vizinhos]));
    });
  }

  ngOnInit(): void {
    const ms = this.intervalo();
    // Slide trocando sozinho é movimento não pedido — respeita quem desligou animações no
    // sistema (setas, bolinhas e swipe continuam funcionando).
    const menosMovimento =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (ms > 0 && !menosMovimento) {
      interval(ms)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => {
          if (!this.pausado() && this.slides().length > 1) {
            this.proximo();
          }
        });
    }
  }

  irPara(indice: number): void {
    const total = this.slides().length;
    if (total === 0) {
      return;
    }
    this.indiceAtual.set((indice + total) % total);
  }

  proximo(): void {
    this.irPara(this.indiceAtual() + 1);
  }

  anterior(): void {
    this.irPara(this.indiceAtual() - 1);
  }

  pausar(): void {
    this.pausado.set(true);
  }

  retomar(): void {
    this.pausado.set(false);
  }

  // --- Arrasto (dedo ou mouse) ------------------------------------------------------------
  aoIniciarArrasto(evento: PointerEvent): void {
    if (evento.pointerType === 'mouse' && evento.button !== 0) {
      return;
    }
    this.interagiu = true;
    this.engolirClique = false;
    this.xInicial = evento.clientX;
  }

  /**
   * Roda **fora** do Angular (ver construtor): só volta para dentro quando o arrasto começa; o
   * deslocamento vai direto no `style` da trilha.
   */
  private aoMoverArrasto(evento: PointerEvent): void {
    if (this.xInicial === null || this.slides().length < 2) {
      return;
    }
    let delta = evento.clientX - this.xInicial;
    if (!this.arrastando()) {
      if (Math.abs(delta) < CarrosselComponent.INICIO_ARRASTO) {
        return; // ainda pode ser um toque/clique
      }
      this.zona.run(() => this.arrastando.set(true));
      // Só captura depois que virou arrasto: capturar no pointerdown mudaria o alvo do clique
      // de um toque simples (o slide clicável deixaria de receber).
      (evento.currentTarget as HTMLElement).setPointerCapture(evento.pointerId);
    }
    // Nas pontas da trilha não há slide do outro lado: o arrasto "pesa" mais (soltar ainda
    // troca — o carrossel é circular).
    const total = this.slides().length;
    const naPonta =
      (this.indiceAtual() === 0 && delta > 0) || (this.indiceAtual() === total - 1 && delta < 0);
    if (naPonta) {
      delta *= 0.3;
    }
    // Resistência: anda 70% do ponteiro no começo e nunca passa de 40% da largura.
    const alcance = (evento.currentTarget as HTMLElement).clientWidth * PESO_ALCANCE;
    this.alvoArrasto =
      Math.sign(delta) * alcance * (1 - Math.exp((-Math.abs(delta) * PESO_INICIAL) / alcance));
    if (this.semSuavizacao) {
      this.posicaoArrasto = this.alvoArrasto;
      this.desenharArrasto();
    } else if (this.quadroArrasto === null) {
      this.quadroArrasto = requestAnimationFrame(() => this.aproximarArrasto());
    }
  }

  /** Um quadro do atraso: anda parte do que falta até o alvo (fora do Angular). */
  private aproximarArrasto(): void {
    const falta = this.alvoArrasto - this.posicaoArrasto;
    this.posicaoArrasto =
      Math.abs(falta) < 0.5 ? this.alvoArrasto : this.posicaoArrasto + falta * PESO_SUAVIZACAO;
    this.desenharArrasto();
    this.quadroArrasto =
      this.posicaoArrasto === this.alvoArrasto
        ? null
        : requestAnimationFrame(() => this.aproximarArrasto());
  }

  private desenharArrasto(): void {
    this.trilha().nativeElement.style.transform = this.transformTrilha(this.posicaoArrasto);
  }

  aoFinalizarArrasto(evento: PointerEvent): void {
    if (this.xInicial === null) {
      return;
    }
    const delta = evento.clientX - this.xInicial;
    if (this.arrastando()) {
      this.engolirClique = true;
      // Se nenhum clique vier (ex.: soltou fora do slide), não engole o próximo toque.
      setTimeout(() => (this.engolirClique = false));
    }
    if (delta > CarrosselComponent.LIMITE_TROCA) {
      this.anterior();
    } else if (delta < -CarrosselComponent.LIMITE_TROCA) {
      this.proximo();
    }
    this.cancelarArrasto();
  }

  /** Solta o arrasto e devolve a trilha ao lugar (também no `pointercancel` — ex.: rolagem). */
  cancelarArrasto(): void {
    const arrastou = this.arrastando();
    if (this.quadroArrasto !== null) {
      cancelAnimationFrame(this.quadroArrasto);
      this.quadroArrasto = null;
    }
    this.alvoArrasto = 0;
    this.posicaoArrasto = 0;
    this.xInicial = null;
    this.arrastando.set(false);
    this.deslocamento.set(0);
    // O arrasto escreveu direto no `style`; o binding do template só reescreve quando o valor
    // dele muda — sem esta linha, soltar sem trocar de slide deixaria a trilha deslocada.
    if (arrastou) {
      this.trilha().nativeElement.style.transform = this.transformTrilha();
    }
  }

  // --- Dica de arrasto ---------------------------------------------------------------------
  /** Espera o carrossel aparecer na tela e, pouco depois, dá a "espiada" (uma vez). */
  private agendarDicaArrastar(janela: HTMLElement): void {
    const menosMovimento =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!this.dicaArrastar() || menosMovimento || typeof IntersectionObserver !== 'function') {
      return;
    }
    const temporizadores: ReturnType<typeof setTimeout>[] = [];
    const observador = new IntersectionObserver(
      (entradas) => {
        if (!entradas.some((e) => e.isIntersecting)) {
          return;
        }
        observador.disconnect();
        temporizadores.push(
          setTimeout(() => {
            if (this.interagiu || this.slides().length < 2) {
              return;
            }
            this.deslocamento.set(-CarrosselComponent.DISTANCIA_DICA);
            temporizadores.push(
              setTimeout(() => {
                if (!this.arrastando()) {
                  this.deslocamento.set(0);
                }
              }, 550),
            );
          }, 1200),
        );
      },
      { threshold: 0.6 },
    );
    observador.observe(janela);
    this.destroyRef.onDestroy(() => {
      observador.disconnect();
      temporizadores.forEach(clearTimeout);
    });
  }
}
