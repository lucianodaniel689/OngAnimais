import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { ConfiguracaoOngService } from './configuracao-ong.service';

/**
 * Título da aba = **só o nome da ONG**, em todas as páginas (pedido do cliente, dez/2026 — antes
 * era "{nome} — {página}"). O nome vem das configurações: trocar no painel muda todas as abas.
 * As rotas continuam declarando `title` (ex.: `'Quero adotar'`) porque o caminho do painel
 * ("Área da equipe / {página}") usa esse valor — ele só não vai mais para a aba.
 */
@Injectable()
export class TituloOngStrategy extends TitleStrategy {
  private title = inject(Title);
  private configuracao = inject(ConfiguracaoOngService);

  override updateTitle(_snapshot: RouterStateSnapshot): void {
    this.title.setTitle(this.configuracao.nomeOng());
  }
}
