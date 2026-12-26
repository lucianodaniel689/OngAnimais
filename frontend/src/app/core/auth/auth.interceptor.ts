import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, of, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Adiciona `Authorization: Bearer {token}` em toda requisição autenticada e mantém o
 * funcionário conectado:
 * - token perto de vencer (e o navegador tem sessão) → renova antes de enviar;
 * - a API respondeu 401 mesmo assim (ex.: token recusado) → renova uma vez e reenvia.
 * Se a renovação falhar, o 401 segue para o `errorInterceptor`, que leva ao login.
 *
 * Ficam de fora o `/usuario/login` (é a forma de obter um token) e as rotas
 * `/usuario/sessao/*` (usam o cookie da sessão, não o token — e renovar dentro da renovação
 * daria laço). `/usuario/registrar` exige funcionário logado e `/adocao` (criar) é público mas
 * aceita o header, então ambos recebem o token normalmente quando disponível.
 *
 * ⚠️ Registrado **depois** do `errorInterceptor` em `app.config.ts` (mais perto da API): assim
 * ele vê o 401 primeiro e tenta renovar antes de o `errorInterceptor` encerrar a sessão.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);

  if (req.url.includes('/usuario/login') || req.url.includes('/usuario/sessao/')) {
    return next(req);
  }

  const comToken = (r: HttpRequest<unknown>) => {
    const token = auth.token;
    return token ? r.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : r;
  };

  const antes$ = auth.precisaRenovar ? auth.renovar() : of(false);

  return antes$.pipe(
    switchMap((jaRenovou) =>
      next(comToken(req)).pipe(
        catchError((erro: HttpErrorResponse) => {
          if (erro.status !== 401 || jaRenovou || !auth.temSessao) {
            return throwError(() => erro);
          }
          return auth
            .renovar()
            .pipe(switchMap((renovou) => (renovou ? next(comToken(req)) : throwError(() => erro))));
        }),
      ),
    ),
  );
};
