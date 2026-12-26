import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { catchError, map, of } from 'rxjs';
import { AnimalRespostaDto, AnimalService } from '@app/core/api';
import {
  AnimalCardComponent,
  AnimalCardEsqueletoComponent,
  FOTO_SEM_IMAGEM,
  LoadingComponent,
} from '@app/shared/components';
import { abrirDetalheAnimal } from '@app/features/animais/animal-detalhe-dialog/animal-detalhe-dialog.component';
import { ConfiguracaoOngService } from '@app/core/config/configuracao-ong.service';
import { linkMapa } from '@app/core/http/link-mapa.util';
import { CarrosselFichasComponent } from './carrossel-fichas/carrossel-fichas.component';
import { RastroPatasComponent } from './rastro-patas/rastro-patas.component';

interface ContatoItem {
  /** Nome do item ("Endereço", "WhatsApp"...) — o design mostra rótulo + valor. */
  rotulo: string;
  texto: string;
  href?: string;
  /** Ação explícita no pé do cartão-link ("Abrir no WhatsApp") — só com `href`. */
  acao?: string;
}

/** Um card de "Formas de ajudar": leva a uma rota do site ou a uma âncora da home. */
interface FormaDeAjudar {
  titulo: string;
  descricao: string;
  rotuloAcao: string;
  rota?: string;
  ancora?: string;
}

/** Quantos animais a seção "Chegaram recentemente" mostra. */
const ANIMAIS_NO_MURAL = 3;

/** Quantos animais o carrossel de fichas do hero mostra. */
const ANIMAIS_NO_CARROSSEL = 6;

/**
 * A partir de quantos animais o mural ganha os seus próprios (os mais recentes) sem repetir os
 * do carrossel: o carrossel precisa de pelo menos 3 fichas (a da frente e as duas de trás).
 * Com menos, todos ficam no carrossel e o mural não aparece.
 */
const MINIMO_PARA_O_MURAL = ANIMAIS_NO_MURAL + 3;

/** Título do hero (cartaz em duas linhas — ver `dividirTitulo`). */
const TITULO_HERO = 'Adote um amigo para a vida toda';

/** Texto do convite, embaixo da contagem de animais. */
const SUBTITULO_HERO =
  'Todos já foram resgatados e estão com a saúde em dia. Escolha, converse com a nossa equipe e ' +
  'leve seu novo companheiro pra casa.';

/** Cards de "Formas de ajudar", na ordem da página. */
const FORMAS_DE_AJUDAR: readonly FormaDeAjudar[] = [
  {
    titulo: 'Adote',
    descricao: 'Já é possível agora: veja quem está disponível e comece pela página do animal.',
    rotuloAcao: 'Ver animais disponíveis',
    rota: '/adotar',
  },
  {
    titulo: 'Apadrinhe',
    descricao: 'Contribua mensalmente com ração e cuidados de um animal, mesmo sem levá-lo pra casa.',
    rotuloAcao: 'Falar sobre apadrinhamento',
    ancora: '#contato',
  },
  {
    titulo: 'Seja voluntário',
    descricao: 'Passeios, banho e tosa, transporte ou apoio em feiras de adoção — toda ajuda conta.',
    rotuloAcao: 'Quero ser voluntário',
    ancora: '#contato',
  },
  {
    titulo: 'Divulgue',
    descricao: 'Compartilhe o perfil de um animal com quem você conhece — não custa nada e alcança longe.',
    rotuloAcao: 'Escolher quem divulgar',
    rota: '/adotar',
  },
];

/**
 * Divide o título em duas linhas, como o cartaz do design: quebra entre as palavras onde as
 * linhas ficam mais parecidas. `letras` (a linha mais longa) ajusta o tamanho da fonte para caber
 * na coluna — título curto fica enorme, longo encolhe.
 */
function dividirTitulo(texto: string): { primeira: string; segunda: string | null; letras: number } {
  const palavras = texto.trim().split(/\s+/).filter(Boolean);
  if (palavras.length < 2) {
    const unica = palavras[0] ?? '';
    return { primeira: unica, segunda: null, letras: Math.max(unica.length, 8) };
  }
  let melhor = 1;
  let menorDiferenca = Infinity;
  for (let corte = 1; corte < palavras.length; corte++) {
    const diferenca = Math.abs(
      palavras.slice(0, corte).join(' ').length - palavras.slice(corte).join(' ').length,
    );
    if (diferenca < menorDiferenca) {
      menorDiferenca = diferenca;
      melhor = corte;
    }
  }
  const primeira = palavras.slice(0, melhor).join(' ');
  const segunda = palavras.slice(melhor).join(' ');
  return { primeira, segunda, letras: Math.max(primeira.length, segunda.length, 8) };
}

/**
 * Homepage — design do Figma "Home lúdica" (dez/2026):
 * - **Convite à adoção**: o cartaz (título em duas linhas), a contagem de animais e o CTA "Ver
 *   animais para adoção ↓" (rola até o mural); ao lado, a peça principal: o carrossel de fichas
 *   (`CarrosselFichasComponent`).
 * - **Faixa** amarela com fatos da ONG (adoção gratuita, vacinados, castrados).
 * - **Mural "Chegaram recentemente"**: os 3 animais cadastrados por último, em `app-animal-card`
 *   — só com 6 ou mais disponíveis, e então o carrossel mostra os outros (nada se repete).
 * - **Formas de ajudar** (pílulas numeradas).
 * - **Venha nos conhecer** — contato das configurações da ONG; some se não houver nenhum.
 * Os textos são fixos no código; as seções têm `id` para os atalhos do cabeçalho.
 */
@Component({
  selector: 'app-home',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    AnimalCardComponent,
    AnimalCardEsqueletoComponent,
    CarrosselFichasComponent,
    RastroPatasComponent,
    LoadingComponent,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent {
  private animalService = inject(AnimalService);
  private dialog = inject(MatDialog);
  private configuracaoOng = inject(ConfiguracaoOngService);

  /** Foto de reserva (animal sem foto, ou vitrine vazia). */
  readonly imagemPadrao = FOTO_SEM_IMAGEM;

  /** Fatos da ONG na faixa amarela (texto fixo; no celular aparece só o 1º). */
  // A ordem importa: o celular mostra só a 1ª frase e o tablet as 2 primeiras.
  readonly frasesFaixa = ['Adoção gratuita', 'Animais vacinados', 'Castrados e vermifugados'];

  /**
   * Largura da foto dos cartões do mural: 3 colunas de 338px no desktop (cartão de 368 − 2×14 de
   * respiro − 2 de borda), 2 colunas a partir de 600px, 1 no celular.
   */
  readonly tamanhosMural =
    '(min-width: 1280px) 338px, (min-width: 900px) calc((100vw - 208px) / 3), ' +
    '(min-width: 600px) calc((100vw - 140px) / 2), calc(100vw - 78px)';

  /** Contato da ONG (editável em /admin/configuracoes) — ver ConfiguracaoOngService. */
  readonly configuracao = this.configuracaoOng.configuracao;

  readonly titulo = dividirTitulo(TITULO_HERO);
  readonly subtitulo = SUBTITULO_HERO;
  readonly formasDeAjudar = FORMAS_DE_AJUDAR;

  /** Itens de contato que a ONG preencheu (os vazios não aparecem). */
  readonly contato = computed<ContatoItem[]>(() => {
    const config = this.configuracao();
    const itens: (ContatoItem | null)[] = [
      config.endereco
        ? {
            rotulo: 'Endereço',
            texto: config.endereco,
            href: linkMapa(config.endereco),
            acao: 'Ver no mapa',
          }
        : null,
      config.horarioAtendimento
        ? { rotulo: 'Horários de visita', texto: config.horarioAtendimento }
        : null,
      this.configuracaoOng.whatsappFormatado()
        ? {
            rotulo: 'WhatsApp',
            texto: this.configuracaoOng.whatsappFormatado()!,
            href: this.configuracaoOng.linkWhatsapp() ?? undefined,
            acao: 'Abrir no WhatsApp',
          }
        : null,
      config.emailContato
        ? {
            rotulo: 'Email',
            texto: config.emailContato,
            href: `mailto:${config.emailContato}`,
            acao: 'Enviar email',
          }
        : null,
      this.configuracaoOng.instagram()
        ? {
            rotulo: 'Instagram',
            texto: this.configuracaoOng.instagram()!,
            href: this.configuracaoOng.instagramUrl() ?? undefined,
            acao: 'Ver no Instagram',
          }
        : null,
    ];
    return itens.filter((item): item is ContatoItem => item !== null);
  });

  readonly animais = signal<AnimalRespostaDto[]>([]);
  readonly carregando = signal(true);

  /** Animais do mural: os 3 cadastrados por último — só quando há animais para os dois. */
  readonly animaisMural = computed(() => {
    const lista = this.animais();
    if (lista.length < MINIMO_PARA_O_MURAL) {
      return [];
    }
    const data = (a: AnimalRespostaDto) => Date.parse(a.dataCadastro ?? '') || 0;
    return [...lista].sort((a, b) => data(b) - data(a)).slice(0, ANIMAIS_NO_MURAL);
  });

  /** Animais do carrossel de fichas do hero: os que não estão no mural. */
  readonly animaisDestaque = computed(() => {
    const doMural = new Set(this.animaisMural().map((a) => a.id));
    return this.animais()
      .filter((a) => !doMural.has(a.id))
      .slice(0, ANIMAIS_NO_CARROSSEL);
  });

  /** Cartões-esqueleto do mural enquanto a lista carrega (um por cartão do mural). */
  readonly esqueletosMural = Array.from({ length: ANIMAIS_NO_MURAL }, (_, i) => i);

  constructor() {
    this.carregarDisponiveis();
  }

  /** Abre os detalhes do animal — mesmo modal dos cartões do mural e de `/adotar`. */
  abrirDetalhe(animal: AnimalRespostaDto): void {
    const animalId = animal.id;
    if (!animalId) {
      return;
    }
    abrirDetalheAnimal(this.dialog, animalId);
  }

  private carregarDisponiveis(): void {
    this.carregando.set(true);
    this.animalService
      .animalListarDisponiveis()
      .pipe(
        map((r) => r.dados ?? []),
        catchError(() => of([] as AnimalRespostaDto[])),
      )
      .subscribe((lista) => {
        this.animais.set(lista);
        this.carregando.set(false);
      });
  }
}
