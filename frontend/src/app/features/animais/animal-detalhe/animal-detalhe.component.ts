import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AnimalRespostaDto } from '@app/core/api';
import { urlMidia } from '@app/core/http/media-url.util';
import { ConfiguracaoOngService } from '@app/core/config/configuracao-ong.service';
import { AnimalDetalheConteudoComponent } from '@app/features/animais/animal-detalhe-conteudo/animal-detalhe-conteudo.component';

const DESCRICAO_PADRAO = 'Conheça os animais disponíveis para adoção e as outras formas de ajudar.';
/** Imagem padrão de compartilhamento (`public/compartilhar.png`, 1200 × 630) — a mesma da API. */
const IMAGEM_OG_PADRAO = '/compartilhar.png';

/**
 * Página pública com os detalhes de um animal (link direto/compartilhável).
 * Ajusta as meta tags (descrição/Open Graph) com os dados do animal carregado — para o
 * Google, que executa JavaScript. A prévia do link no WhatsApp/Facebook **não** sai daqui
 * (esses robôs não executam JavaScript): o Caddy os manda para a API
 * (`/api/compartilhar/animal/{id}`), que monta as mesmas tags no servidor. Mantenha o
 * título e a descrição iguais aos do `CompartilhamentoModulo`.
 */
@Component({
  selector: 'app-animal-detalhe',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatButtonModule, MatIconModule, AnimalDetalheConteudoComponent],
  templateUrl: './animal-detalhe.component.html',
  styleUrl: './animal-detalhe.component.scss',
})
export class AnimalDetalheComponent {
  private title = inject(Title);
  private meta = inject(Meta);
  private nomeOng = inject(ConfiguracaoOngService).nomeOng;

  readonly id = input.required<string>();
  readonly animalId = computed(() => Number(this.id()));

  constructor() {
    inject(DestroyRef).onDestroy(() => this.restaurarMetaPadrao());
  }

  aoAnimalCarregado(animal: AnimalRespostaDto | null): void {
    if (!animal) {
      this.restaurarMetaPadrao();
      return;
    }

    // A aba mostra só o nome da ONG (como todas as páginas); o nome do animal fica no og:title.
    const titulo = `${animal.nome} · ${this.nomeOng()}`;
    const descricao =
      animal.descricao?.slice(0, 160) ||
      `${animal.nome} está disponível para adoção na ${this.nomeOng()}.`;
    const imagem = this.urlAbsoluta(urlMidia(animal.fotoPrincipalUrl)) ?? this.urlAbsoluta(IMAGEM_OG_PADRAO);

    this.title.setTitle(this.nomeOng());
    this.meta.updateTag({ name: 'description', content: descricao });
    this.meta.updateTag({ property: 'og:title', content: titulo });
    this.meta.updateTag({ property: 'og:description', content: descricao });
    this.meta.updateTag({ property: 'og:image', content: imagem ?? IMAGEM_OG_PADRAO });
  }

  private restaurarMetaPadrao(): void {
    const tituloPadrao = this.nomeOng();
    this.title.setTitle(tituloPadrao);
    this.meta.updateTag({ name: 'description', content: DESCRICAO_PADRAO });
    this.meta.updateTag({ property: 'og:title', content: tituloPadrao });
    this.meta.updateTag({ property: 'og:description', content: DESCRICAO_PADRAO });
    this.meta.updateTag({ property: 'og:image', content: this.urlAbsoluta(IMAGEM_OG_PADRAO) ?? IMAGEM_OG_PADRAO });
  }

  private urlAbsoluta(url: string | undefined): string | undefined {
    if (!url) {
      return undefined;
    }
    return /^https?:\/\//i.test(url) ? url : `${window.location.origin}${url}`;
  }
}
