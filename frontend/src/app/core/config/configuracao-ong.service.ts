import { Injectable, computed, inject, signal } from '@angular/core';
import { catchError, firstValueFrom, map, of, timeout } from 'rxjs';
import {
  ConfiguracaoOngPublicaDto,
  ConfiguracaoOngRespostaDto,
  ConfiguracaoService,
  EspecieAnimal,
} from '@app/core/api';

/** Tempo máximo que a abertura do site espera pela configuração antes de seguir com o padrão. */
const TEMPO_LIMITE_CARREGAMENTO_MS = 3000;

/**
 * Configuração usada enquanto a da API não chega ou se ela falhar — **sem contato nenhum**: com a
 * API fora do ar é melhor esconder WhatsApp/endereço do que mostrar um número de exemplo que
 * alguém tentaria chamar.
 */
const CONFIGURACAO_PADRAO: ConfiguracaoOngPublicaDto = {
  nomeOng: 'OngAnimais',
  especiesComPorte: Object.values(EspecieAnimal),
  exibirCastrado: true,
  exibirVermifugado: true,
  telefoneObrigatorio: true,
  exibirWhatsappAnimal: true,
  moduloVacinas: true,
  diasAlertaVacina: 30,
};

/**
 * Formata o WhatsApp (só dígitos, com DDI) para exibição: número brasileiro vira
 * "(11) 99999-9999"; os demais, "+DDI...". `null` se não houver número.
 */
export function formatarWhatsapp(digitos: string | null | undefined): string | null {
  if (!digitos) {
    return null;
  }
  const brasileiro = /^55(\d{2})(\d{4,5})(\d{4})$/.exec(digitos);
  return brasileiro ? `(${brasileiro[1]}) ${brasileiro[2]}-${brasileiro[3]}` : `+${digitos}`;
}

/**
 * Configurações da ONG (nome, contato, regras do formulário de adoção...) editáveis no painel em
 * `/admin/configuracoes`. Carregadas **uma vez** na abertura do app (`provideAppInitializer`
 * em `app.config.ts`, com tempo limite) e expostas como signal — os componentes leem daqui em
 * vez de ter os dados fixos no código. Depois de salvar, o painel chama `aplicar()` para o site
 * refletir a mudança sem recarregar.
 */
@Injectable({ providedIn: 'root' })
export class ConfiguracaoOngService {
  private api = inject(ConfiguracaoService);

  private readonly estado = signal<ConfiguracaoOngPublicaDto>(CONFIGURACAO_PADRAO);

  /** Configuração pública atual. */
  readonly configuracao = this.estado.asReadonly();

  /** Nome da ONG (cabeçalho, rodapé, títulos das abas, mensagens). */
  readonly nomeOng = computed(() => this.estado().nomeOng || CONFIGURACAO_PADRAO.nomeOng!);

  /** WhatsApp formatado para exibição, ou `null` se a ONG não informou. */
  readonly whatsappFormatado = computed(() => formatarWhatsapp(this.estado().whatsapp));

  /** "@usuario" do Instagram, ou `null`. */
  readonly instagram = computed(() => {
    const usuario = this.estado().instagram;
    return usuario ? `@${usuario}` : null;
  });

  /** URL do perfil do Instagram, ou `null`. */
  readonly instagramUrl = computed(() => {
    const usuario = this.estado().instagram;
    return usuario ? `https://instagram.com/${usuario}` : null;
  });

  /**
   * Busca a configuração pública na API. Nunca rejeita: falha ou demora acima do limite mantém
   * a configuração padrão, para o site abrir mesmo com a API instável.
   */
  carregar(): Promise<void> {
    return firstValueFrom(
      this.api.configuracaoObterPublica().pipe(
        timeout(TEMPO_LIMITE_CARREGAMENTO_MS),
        map((r) => r.dados ?? null),
        catchError(() => of(null)),
      ),
    ).then((configuracao) => {
      if (configuracao) {
        this.aplicar(configuracao);
      }
    });
  }

  /** Substitui a configuração em uso — chamado após salvar no painel. */
  aplicar(configuracao: ConfiguracaoOngPublicaDto | ConfiguracaoOngRespostaDto): void {
    this.estado.set(configuracao);
  }

  /**
   * Link `wa.me` com mensagem pré-preenchida, ou `null` se a ONG não informou WhatsApp
   * (quem usa esconde o botão). Sem `mensagem`, usa a mensagem padrão configurada.
   */
  linkWhatsapp(mensagem?: string): string | null {
    const { whatsapp, mensagemWhatsapp } = this.estado();
    if (!whatsapp) {
      return null;
    }
    const texto = mensagem ?? mensagemWhatsapp;
    return texto
      ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(texto)}`
      : `https://wa.me/${whatsapp}`;
  }
}
