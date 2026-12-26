import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './auth.service';
import { paginaNaoEncontrada } from './nao-encontrado.util';

/**
 * Protege rotas privadas (`/admin`):
 * - logado → acessa;
 * - token vencido mas com sessão ("continuar conectado") → renova e acessa (normalmente o início
 *   do app já renovou; aqui cobre a renovação que demorou mais que o tempo limite);
 * - sessão expirada (havia token vencido neste navegador) → login, guardando a URL em `returnUrl`;
 * - visitante sem sessão → página "não encontrada", mantendo a URL — por segurança, não revela
 *   que a área administrativa existe. Funcionários entram pelo botão "Entrar" do cabeçalho.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.autenticado()) {
    return true;
  }
  const semAcesso = () =>
    auth.sessaoExpirada
      ? router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })
      : paginaNaoEncontrada(router);

  if (auth.temSessao) {
    return auth.renovar().pipe(map((renovou) => (renovou ? true : semAcesso())));
  }
  return semAcesso();
};

/**
 * Protege a tela de login: funcionário já logado vai direto ao painel em vez de ver o
 * formulário de novo. Sem loop com o fluxo de sessão expirada: o 401 da API chama
 * `expirarSessao()` (limpa o token) antes de navegar para `/login`.
 */
export const loginGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.autenticado()) {
    return router.createUrlTree(['/admin']);
  }
  // Sessão ainda válida (token vencido): entra direto, sem pedir a senha
  if (auth.temSessao) {
    return auth.renovar().pipe(map((renovou) => (renovou ? router.createUrlTree(['/admin']) : true)));
  }
  return true;
};
