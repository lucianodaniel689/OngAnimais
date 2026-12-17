import { ViewportScroller } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { AuthService } from '@app/core/auth/auth.service';
import { ConfiguracaoOngService } from '@app/core/config/configuracao-ong.service';
import { LogoOngComponent } from '@app/shared/components/logo-ong/logo-ong.component';
import { LINKS_DESENVOLVIMENTO } from '@app/rotas-desenvolvimento';

/** Atalho do cabeçalho para uma seção da home (âncora `#secao`). */
interface Atalho {
  secao: string;
  rotulo: string;
  icone: string;
}

/**
 * Cabeçalho do site público (design do Figma "Home lúdica"): selo + nome da ONG à esquerda; no
 * desktop, atalhos para as seções da home ("Formas de ajudar" e, em pílula, "Visite a ONG →"); no celular, só o botão de menu (com "Quero adotar", os atalhos e o acesso da equipe —
 * Entrar, ou Painel/Meu perfil/Sair). No desktop o acesso da equipe fica no rodapé.
 */
@Component({
  selector: 'app-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatButtonModule, MatIconModule, MatMenuModule, LogoOngComponent],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private configuracaoOng = inject(ConfiguracaoOngService);

  readonly usuario = this.auth.usuario;

  /** Links das rotas de desenvolvimento (Styleguide) — lista vazia no build de produção. */
  readonly linksDesenvolvimento = LINKS_DESENVOLVIMENTO;

  /** Nome da ONG na marca (vem das configurações). */
  readonly nomeOng = this.configuracaoOng.nomeOng;

  /**
   * Atalhos para as seções da home: "Formas de ajudar" sempre; "Visite a ONG" só se a ONG
   * informou algum contato (sem nenhum, a seção some da home — ver HomeComponent).
   */
  readonly atalhos = computed<Atalho[]>(() => {
    const c = this.configuracaoOng.configuracao();
    const temContato = !!(
      c.endereco ||
      c.horarioAtendimento ||
      c.whatsapp ||
      c.emailContato ||
      c.instagram ||
      c.textoContato
    );
    return [
      { secao: 'ajudar', rotulo: 'Formas de ajudar', icone: 'volunteer_activism' },
      ...(temContato ? [{ secao: 'contato', rotulo: 'Visite a ONG', icone: 'location_on' }] : []),
    ];
  });

  constructor() {
    // O cabeçalho é fixo no topo: a rolagem até uma âncora (atalhos "#ajudar", "#contato"...)
    // desconta a altura dele, senão o título da seção para escondido atrás. A rolagem do
    // roteador ignora `scroll-margin` — só respeita este offset.
    const elemento = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    inject(ViewportScroller).setOffset(() => [
      0,
      (elemento.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0,
    ]);
  }

  sair(): void {
    this.auth.logout();
    this.router.navigateByUrl('/');
  }
}
