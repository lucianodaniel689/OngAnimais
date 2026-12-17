import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '@app/core/auth/auth.service';
import { ConfiguracaoOngService } from '@app/core/config/configuracao-ong.service';

/**
 * Rodapé do site público (design do Figma "Home lúdica"): faixa na cor escura de destaque com o
 * nome da ONG + "© {ano} {nome}" e o botão "Voltar ao início ↑" (pílula de
 * realce). Com um funcionário logado, também o link "Painel da equipe" (no desktop o cabeçalho
 * não tem menu). Deslogado não há link para o login — a equipe entra digitando /login.
 */
@Component({
  selector: 'app-footer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <footer class="rodape">
      <div class="container rodape__interno">
        <div class="rodape__assinatura">
          <span class="rodape__nome">{{ nomeOng() }}</span>
          <span class="rodape__nota">
            © {{ ano }} {{ nomeOng() }}@if (usuario()) {
              <span class="rodape__separador" aria-hidden="true">·</span>
              <a class="rodape__equipe alvo-toque" routerLink="/admin">Painel da equipe</a>
            }
          </span>
        </div>
        <button type="button" class="rodape__topo alvo-toque" (click)="voltarAoInicio()">
          Voltar ao início<span class="rodape__seta" aria-hidden="true">↑</span>
        </button>
      </div>
    </footer>
  `,
  styleUrl: './footer.component.scss',
})
export class FooterComponent {
  private documento = inject(DOCUMENT);

  /** Nome da ONG (vem das configurações). */
  readonly nomeOng = inject(ConfiguracaoOngService).nomeOng;

  /** Ano do "©" — o do dia em que a página abriu. */
  readonly ano = new Date().getFullYear();

  /** Funcionário logado: mostra o link "Painel da equipe". */
  readonly usuario = inject(AuthService).usuario;

  /** Rola até o topo (sem animação para quem pediu menos movimento no sistema). */
  voltarAoInicio(): void {
    const janela = this.documento.defaultView;
    const reduzir = janela?.matchMedia('(prefers-reduced-motion: reduce)').matches;
    janela?.scrollTo({ top: 0, behavior: reduzir ? 'auto' : 'smooth' });
    // Leva o foco junto (teclado/leitor de tela): a marca é o primeiro link da página.
    this.documento.querySelector<HTMLElement>('.cabecalho__marca')?.focus({ preventScroll: true });
  }
}
