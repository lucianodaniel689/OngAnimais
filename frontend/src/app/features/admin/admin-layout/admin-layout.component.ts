import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { IsActiveMatchOptions, NavigationEnd, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { MatSidenavModule, MatDrawerMode } from '@angular/material/sidenav';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { PerfilUsuario } from '@app/core/api';
import { AuthService } from '@app/core/auth/auth.service';
import { ROTULO_PERFIL_USUARIO } from '@app/core/models';
import { ConfiguracaoOngService } from '@app/core/config/configuracao-ong.service';
import { LogoOngComponent } from '@app/shared/components/logo-ong/logo-ong.component';
import { telaPequena } from '@app/core/layout/breakpoint.util';
import { Router } from '@angular/router';

interface ItemMenu {
  rota: string;
  icone: string;
  rotulo: string;
  exato?: boolean;
  /** Item visível só para funcionários com perfil Admin. */
  soAdmin?: boolean;
  /**
   * Item de uso eventual (gestão, conta): fica no grupo recolhível "Mais opções", abaixo dos
   * principais, para não competir com o trabalho do dia a dia (animais e adoções).
   */
  secundario?: boolean;
}

/**
 * Shell da área administrativa (design do Figma "Dashboard"): menu lateral fixo no desktop (marca,
 * "Área da equipe", itens e, no rodapé, a conta conectada + "Ver site" + "Sair") e barra do
 * topo com o caminho da página; no celular, a barra mostra a marca + o botão que abre o menu
 * como gaveta (com botão de fechar).
 */
@Component({
  selector: 'app-admin-layout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    RouterOutlet,
    MatSidenavModule,
    MatButtonModule,
    MatIconModule,
    LogoOngComponent,
  ],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.scss',
})
export class AdminLayoutComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly usuario = this.auth.usuario;

  private readonly itensMenu: ItemMenu[] = [
    { rota: '/admin', icone: 'dashboard', rotulo: 'Dashboard', exato: true },
    { rota: '/admin/animais', icone: 'pets', rotulo: 'Animais cadastrados' },
    { rota: '/admin/animais/novo', icone: 'add_circle', rotulo: 'Cadastrar animal' },
    { rota: '/admin/adocoes', icone: 'volunteer_activism', rotulo: 'Adoções' },
    { rota: '/admin/usuarios', icone: 'group', rotulo: 'Funcionários', soAdmin: true, secundario: true },
    { rota: '/admin/auditoria', icone: 'assignment', rotulo: 'Auditoria', soAdmin: true, secundario: true },
    { rota: '/admin/perguntas', icone: 'quiz', rotulo: 'Perguntas da adoção', soAdmin: true, secundario: true },
    { rota: '/admin/configuracoes', icone: 'settings', rotulo: 'Configurações', soAdmin: true, secundario: true },
    { rota: '/admin/perfil', icone: 'person', rotulo: 'Meu perfil', secundario: true },
  ];

  /** Nome da ONG na marca do sidenav (vem das configurações). */
  readonly nomeOng = inject(ConfiguracaoOngService).nomeOng;

  /** Menu visível conforme o perfil: itens `soAdmin` somem para o funcionário Comum. */
  readonly menu = computed<ItemMenu[]>(() =>
    this.itensMenu.filter((item) => !item.soAdmin || this.auth.ehAdmin()),
  );

  /** Itens principais: sempre visíveis, no topo do menu. */
  readonly menuPrincipal = computed(() => this.menu().filter((item) => !item.secundario));

  /** Itens de uso eventual: escondidos no grupo "Mais opções" até abrir. */
  readonly menuSecundario = computed(() => this.menu().filter((item) => item.secundario));

  /** Grupo "Mais opções" aberto? Começa fechado (abre sozinho numa página dele). */
  readonly maisOpcoesAberto = signal(false);

  /** URL atual — recalcula o item ativo a cada navegação. */
  private readonly urlAtual = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /**
   * Rota do item de menu destacado. Não usamos `routerLinkActive` direto porque ele casa por
   * prefixo item a item: em `/admin/animais/novo`, "Animais cadastrados" (`/admin/animais`) e
   * "Cadastrar animal" acenderiam juntos. Aqui, entre os itens que casam com a URL, vence o
   * **mais específico** (rota mais longa) — `/admin/animais/12` (ficha) continua destacando
   * "Animais cadastrados", e `/admin/animais/novo` só "Cadastrar animal".
   */
  readonly rotaAtiva = computed<string | null>(() => {
    this.urlAtual(); // dependência: reavalia ao navegar
    const casam = this.menu().filter((item) =>
      this.router.isActive(item.rota, this.opcoesAtivo(item)),
    );
    return casam.reduce<ItemMenu | null>(
      (maisEspecifico, item) =>
        !maisEspecifico || item.rota.length > maisEspecifico.rota.length ? item : maisEspecifico,
      null,
    )?.rota ?? null;
  });

  /** Rótulo do perfil do funcionário logado ("Administrador" / "Comum"). */
  readonly perfilRotulo = computed(() =>
    ROTULO_PERFIL_USUARIO[this.auth.ehAdmin() ? PerfilUsuario.Admin : PerfilUsuario.Comum],
  );

  /** Título da página atual (o `title` da rota mais interna) — vai no caminho do topo. */
  readonly tituloPagina = computed(() => {
    this.urlAtual(); // dependência: reavalia ao navegar
    let rota = this.router.routerState.snapshot.root;
    while (rota.firstChild) {
      rota = rota.firstChild;
    }
    const titulo = rota.routeConfig?.title;
    return typeof titulo === 'string' ? titulo : 'Painel';
  });

  private opcoesAtivo(item: ItemMenu): IsActiveMatchOptions {
    return {
      paths: item.exato ? 'exact' : 'subset',
      queryParams: 'ignored',
      fragment: 'ignored',
      matrixParams: 'ignored',
    };
  }

  /** True em telas pequenas (≤ 768px). */
  private readonly mobile = telaPequena();

  /** No mobile o sidenav sobrepõe (over); no desktop fica fixo (side). */
  readonly modo = computed<MatDrawerMode>(() => (this.mobile() ? 'over' : 'side'));
  readonly aberto = signal(true);

  constructor() {
    // Abre por padrão no desktop e fecha no mobile quando o breakpoint muda.
    effect(() => this.aberto.set(!this.mobile()));

    // Numa página do grupo "Mais opções" (ex.: Meu perfil pelo menu do site), o grupo abre para
    // o item ativo aparecer destacado. Sair dela não fecha — quem abriu continua vendo.
    effect(() => {
      const ativa = this.rotaAtiva();
      if (this.menuSecundario().some((item) => item.rota === ativa)) {
        this.maisOpcoesAberto.set(true);
      }
    });
  }

  alternar(): void {
    this.aberto.update((v) => !v);
  }

  alternarMaisOpcoes(): void {
    this.maisOpcoesAberto.update((v) => !v);
  }
 
  /** No mobile, fecha o menu ao navegar. */
  aoNavegar(): void {
    if (this.mobile()) {
      this.aberto.set(false);
    }
  }

  sair(): void {
    this.auth.logout();
    this.router.navigateByUrl('/');
  }
}
