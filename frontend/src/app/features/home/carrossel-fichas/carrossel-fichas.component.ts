import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { AnimalRespostaDto } from '@app/core/api';
import { ROTULO_SEXO } from '@app/core/models';
import { FotoResponsivaDirective } from '@app/shared/components';
import { SeloComponent } from '@app/shared/components/selo/selo.component';

/** Onde cada ficha está no leque: a atual no centro, a anterior à esquerda, a próxima à direita. */
type Posicao = 'centro' | 'esquerda' | 'direita' | 'escondido';

/** Tempo de cada animal no centro (3,6s parado + a troca). */
const INTERVALO_MS = 4200;

/** px de movimento até o gesto deixar de ser um toque/clique e virar arrasto. */
const INICIO_ARRASTO = 8;

/** px de arrasto para trocar de ficha ao soltar. */
const LIMITE_TROCA = 40;

/** Inclinação extra da ficha arrastada: graus por px de arrasto, até o máximo. */
const GIRO_POR_PX = 0.04;
const GIRO_MAXIMO = 8;

/**
 * "Peso" do arrasto (sutil): a ficha anda menos que o ponteiro — 70% no começo, com resistência
 * crescente até no máximo 40% da largura do painel — e vem um pouco atrás dele (a cada quadro
 * percorre 30% do que falta). O limite de troca continua medido no ponteiro (`LIMITE_TROCA`).
 */
const PESO_INICIAL = 0.7;
const PESO_ALCANCE = 0.4;
const PESO_SUAVIZACAO = 0.3;

/**
 * Carrossel de fichas do hero: painel na cor escura de destaque com dois círculos ao fundo e os
 * animais como **fichas de adoção** de papel (foto, nome, "idade · sexo", cuidados de
 * saúde e "Conhecer {nome} →"). A atual fica no centro, levemente inclinada; a anterior à esquerda
 * e a próxima à direita, menores, por trás. "Próximo →" e o relógio trocam a ficha — a troca é uma
 * transição de CSS entre as posições. Também dá para **arrastar** com o dedo ou o mouse: só a ficha
 * da frente acompanha o movimento (inclinando um pouco; as de trás ficam paradas) e, soltando depois
 * de 40px, vem a próxima (para a esquerda) ou a anterior (para a direita). O clique que fecha um
 * arrasto não abre o detalhe.
 *
 * Acessibilidade: troca sozinha só sem `prefers-reduced-motion`, pausa com o mouse em cima ou o
 * foco dentro, e para de vez depois que a pessoa usa o "Próximo" ou arrasta. Só a ficha do centro é botão
 * (abre o detalhe); as de trás são decorativas.
 *
 * Desempenho (PC fraco): o `pointermove` fica **fora do Angular** — passar o mouse por cima não
 * dispara detecção de mudanças, e durante o arrasto a posição vai direto no `style` da ficha da
 * frente (`translate`/`rotate`), sem reprocessar o template nem recalcular o estilo das outras
 * fichas. O Angular só entra quando o arrasto começa e quando termina.
 */
@Component({
  selector: 'app-carrossel-fichas',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, FotoResponsivaDirective, MatIcon, SeloComponent],
  templateUrl: './carrossel-fichas.component.html',
  styleUrl: './carrossel-fichas.component.scss',
  host: {
    '(mouseenter)': 'pausado.set(true)',
    '(mouseleave)': 'pausado.set(false)',
    '(focusin)': 'pausado.set(true)',
    '(focusout)': 'pausado.set(false)',
  },
})
export class CarrosselFichasComponent {
  private documento = inject(DOCUMENT);
  private zona = inject(NgZone);
  private readonly painel = viewChild.required<ElementRef<HTMLElement>>('painel');

  readonly animais = input.required<AnimalRespostaDto[]>();

  /** Foto de reserva para animal sem foto. */
  readonly fotoPadrao = input<string>();

  /** Clique na ficha do centro (abre o detalhe do animal). */
  readonly abrir = output<AnimalRespostaDto>();

  readonly atual = signal(0);
  readonly pausado = signal(false);

  /** Depois que a pessoa usa o "Próximo", o carrossel não troca mais sozinho. */
  private readonly autoplayLigado = signal(
    !this.documento.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  /**
   * Fichas que já tiveram a foto montada. Só monta a atual e as vizinhas (as de trás aparecem
   * na troca seguinte); uma vez montada, fica — voltar não baixa de novo.
   */
  private readonly montados = signal<ReadonlySet<number>>(new Set());

  readonly total = computed(() => this.animais().length);

  // --- Arrasto (dedo ou mouse) ---------------------------------------------------------------
  /** Arrasto em andamento: as fichas seguem o ponteiro sem transição. */
  readonly arrastando = signal(false);
  private xInicial: number | null = null;
  /** Ficha da frente durante o arrasto — recebe `translate`/`rotate` direto no `style`. */
  private fichaArrastada: HTMLElement | null = null;
  /** Onde a ficha deve chegar (já com a resistência) e onde ela está agora, em px. */
  private alvoArrasto = 0;
  private posicaoArrasto = 0;
  /** Quadro agendado da ficha indo até o alvo (`requestAnimationFrame`). */
  private quadroArrasto: number | null = null;
  private readonly semSuavizacao = !!this.documento.defaultView?.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  /** O último gesto foi um arrasto: o clique que vem logo depois não abre o detalhe. */
  private engolirClique = false;

  readonly contador = computed(
    () => `${String(this.atual() + 1).padStart(2, '0')} / ${String(this.total()).padStart(2, '0')}`,
  );

  constructor() {
    // Marca para montar a atual e as vizinhas (inclusive a que entra na próxima troca).
    effect(() => {
      const n = this.total();
      const i = this.atual();
      if (n === 0) {
        return;
      }
      const vizinhos = [i, (i + 1) % n, (i + n - 1) % n, (i + 2) % n];
      this.montados.update((m) => (vizinhos.every((v) => m.has(v)) ? m : new Set([...m, ...vizinhos])));
    });

    // Troca sozinha (um timer por vez; recomeça a contar a cada troca, pausa ou retomada).
    const destroyRef = inject(DestroyRef);
    let timer: ReturnType<typeof setTimeout> | undefined;
    effect(() => {
      clearTimeout(timer);
      this.atual();
      if (this.autoplayLigado() && !this.pausado() && this.total() > 1) {
        timer = setTimeout(() => this.avancar(), INTERVALO_MS);
      }
    });
    destroyRef.onDestroy(() => clearTimeout(timer));

    // `pointermove` fora do Angular: dispara a cada pixel, inclusive só com o mouse passando por
    // cima — dentro da zona, cada um reprocessaria a página inteira.
    afterNextRender(() => {
      const painel = this.painel().nativeElement;
      const aoMover = (evento: PointerEvent) => this.aoMoverArrasto(evento);
      this.zona.runOutsideAngular(() => painel.addEventListener('pointermove', aoMover));
      destroyRef.onDestroy(() => painel.removeEventListener('pointermove', aoMover));

      // Fundo vivo (círculos + luz): pausado fora da tela — mesmo rodando na placa de vídeo, uma
      // animação infinita custa um pouco por quadro. A classe vai direto no elemento, sem passar
      // pelo Angular.
      if (typeof IntersectionObserver !== 'undefined') {
        const observador = new IntersectionObserver(([entrada]) =>
          painel.classList.toggle('fichas--fora-da-tela', !entrada.isIntersecting),
        );
        observador.observe(painel);
        destroyRef.onDestroy(() => observador.disconnect());
      }
    });
  }

  /** Posição da ficha `indice` no leque. Com 2 animais não há "anterior" — só a próxima à direita. */
  posicao(indice: number): Posicao {
    const n = this.total();
    const distancia = (indice - this.atual() + n) % n;
    if (distancia === 0) {
      return 'centro';
    }
    if (distancia === 1) {
      return 'direita';
    }
    if (distancia === n - 1 && n > 2) {
      return 'esquerda';
    }
    return 'escondido';
  }

  montado(indice: number): boolean {
    return this.montados().has(indice);
  }

  /** "6 meses · Fêmea" — sem o porte (pedido do cliente; ele segue na modal do animal). */
  meta(animal: AnimalRespostaDto): string {
    const { idadeAproximada, sexo } = animal;
    return [idadeAproximada?.trim() ?? '', sexo ? ROTULO_SEXO[sexo] : '']
      .filter(Boolean)
      .join(' · ');
  }

  /** "Próximo →": troca e desliga a troca automática (a pessoa assumiu o controle). */
  proximo(): void {
    this.autoplayLigado.set(false);
    this.avancar();
  }

  /** Clique numa ficha: a do centro abre o detalhe; uma de trás vem para o centro. */
  aoClicar(indice: number, animal: AnimalRespostaDto): void {
    if (this.engolirClique) {
      this.engolirClique = false;
      return;
    }
    if (this.posicao(indice) === 'centro') {
      this.abrir.emit(animal);
      return;
    }
    this.autoplayLigado.set(false);
    this.atual.set(indice);
  }

  aoIniciarArrasto(evento: PointerEvent): void {
    // Só o botão principal do mouse; "Próximo" e "Ver todos" continuam sendo só botão/link.
    if (evento.pointerType === 'mouse' && evento.button !== 0) {
      return;
    }
    if ((evento.target as Element).closest('button, a') || this.total() < 2) {
      return;
    }
    this.engolirClique = false;
    this.xInicial = evento.clientX;
  }

  /** Roda **fora** do Angular (ver construtor): só volta para dentro quando o arrasto começa. */
  private aoMoverArrasto(evento: PointerEvent): void {
    if (this.xInicial === null) {
      return;
    }
    const delta = evento.clientX - this.xInicial;
    if (!this.fichaArrastada) {
      if (Math.abs(delta) < INICIO_ARRASTO) {
        return; // ainda pode ser um toque/clique
      }
      const painel = evento.currentTarget as HTMLElement;
      this.fichaArrastada = painel.querySelector<HTMLElement>('.ficha--centro');
      this.zona.run(() => {
        this.arrastando.set(true);
        this.autoplayLigado.set(false); // a pessoa assumiu o controle
      });
      // Só captura depois que virou arrasto: capturar no pointerdown tiraria o clique simples
      // da ficha do centro.
      painel.setPointerCapture(evento.pointerId);
    }
    // Só a ficha da frente segue o ponteiro — com resistência e um pouco atrás dele.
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

  /** Um quadro da ficha indo até o alvo (fora do Angular: o rAF foi agendado fora da zona). */
  private aproximarArrasto(): void {
    this.quadroArrasto = null;
    if (!this.fichaArrastada) {
      return;
    }
    const falta = this.alvoArrasto - this.posicaoArrasto;
    this.posicaoArrasto =
      Math.abs(falta) < 0.5 ? this.alvoArrasto : this.posicaoArrasto + falta * PESO_SUAVIZACAO;
    this.desenharArrasto();
    if (this.posicaoArrasto !== this.alvoArrasto) {
      this.quadroArrasto = requestAnimationFrame(() => this.aproximarArrasto());
    }
  }

  /** Põe a posição atual na ficha da frente, inclinando para o lado do movimento. */
  private desenharArrasto(): void {
    const giro = Math.max(-GIRO_MAXIMO, Math.min(GIRO_MAXIMO, this.posicaoArrasto * GIRO_POR_PX));
    this.fichaArrastada?.style.setProperty('translate', `${this.posicaoArrasto}px 0`);
    this.fichaArrastada?.style.setProperty('rotate', `${giro}deg`);
  }

  aoFinalizarArrasto(evento: PointerEvent): void {
    if (this.xInicial === null) {
      return;
    }
    const delta = evento.clientX - this.xInicial;
    if (this.arrastando()) {
      this.engolirClique = true;
      // Se nenhum clique vier (ex.: soltou fora da ficha), não engole o próximo toque.
      setTimeout(() => (this.engolirClique = false));
      if (delta < -LIMITE_TROCA) {
        this.avancar();
      } else if (delta > LIMITE_TROCA) {
        this.voltar();
      }
    }
    this.cancelarArrasto();
  }

  /**
   * Solta o arrasto e devolve a ficha ao lugar (também no `pointercancel` — ex.: rolagem): tirar
   * o `style` junto com a classe de arrasto faz a transição levá-la de onde está até a posição.
   */
  cancelarArrasto(): void {
    this.xInicial = null;
    this.arrastando.set(false);
    if (this.quadroArrasto !== null) {
      cancelAnimationFrame(this.quadroArrasto);
      this.quadroArrasto = null;
    }
    this.alvoArrasto = 0;
    this.posicaoArrasto = 0;
    this.fichaArrastada?.style.removeProperty('translate');
    this.fichaArrastada?.style.removeProperty('rotate');
    this.fichaArrastada = null;
  }

  private voltar(): void {
    const n = this.total();
    if (n > 1) {
      this.atual.update((i) => (i + n - 1) % n);
    }
  }

  private avancar(): void {
    const n = this.total();
    if (n > 1) {
      this.atual.update((i) => (i + 1) % n);
    }
  }
}
