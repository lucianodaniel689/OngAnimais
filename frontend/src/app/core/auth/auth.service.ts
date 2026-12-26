import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Observable,
  catchError,
  finalize,
  firstValueFrom,
  map,
  of,
  shareReplay,
  tap,
  timeout,
} from 'rxjs';
import {
  PerfilUsuario,
  UsuarioService,
  UsuarioLoginDto,
  UsuarioRegistroDto,
  UsuarioRespostaDto,
} from '@app/core/api';

const CHAVE_TOKEN = 'onganimais.token';

/**
 * Marca de que este navegador tem uma sessão "continuar conectado". O token da sessão fica num
 * cookie HttpOnly que o JavaScript não enxerga — esta marca só evita chamar a renovação em
 * navegadores que nunca entraram (os visitantes do site).
 */
const CHAVE_SESSAO = 'onganimais.sessao';

/** Renova o token quando faltar menos que isso para vencer (ms). */
const MARGEM_RENOVACAO_MS = 60_000;

/** Tempo máximo esperando a renovação ao abrir o site — depois disso o site abre do mesmo jeito. */
const TEMPO_LIMITE_INICIO_MS = 3_000;

/** Claims relevantes do JWT emitido pelo backend. */
interface PayloadToken {
  sub: string;
  email: string;
  given_name: string;
  /** Perfil de acesso ('Admin' | 'Comum') — claim de nome estável emitida pelo backend. */
  perfil?: string;
  exp: number;
}

/** Usuário autenticado, derivado do token. */
export interface UsuarioAutenticado {
  id: number;
  email: string;
  nome: string;
  /** Tokens antigos (anteriores à Fase 14) não têm a claim — tratado como Comum. */
  perfil: PerfilUsuario;
}

/**
 * Gerencia autenticação e estado do token. As chamadas HTTP usam o `UsuarioService` gerado pelo
 * openapi-generator; aqui ficam a persistência do token e os signals de estado.
 *
 * **Continuar conectado:** o JWT dura poucos minutos; o login também abre uma sessão (cookie
 * HttpOnly, 30 dias desde o último uso) que troca por um JWT novo em `renovar()` — o
 * `authInterceptor` chama antes de o token vencer e depois de um 401, e o início do app chama
 * se o navegador voltou com o token vencido. Só "Sair", troca/reset de senha ou conta
 * desativada pedem a senha de novo.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private usuarioApi = inject(UsuarioService);

  /**
   * True quando o navegador tinha uma sessão que acabou (token vencido sem conseguir renovar).
   * O `authGuard` usa isso para mandar essa pessoa ao login em vez da página 404 que visitantes
   * sem sessão veem. Declarado antes de `_token`, que o preenche ao inicializar.
   */
  private _sessaoExpirada = false;

  /** Estado reativo do token. */
  private readonly _token = signal<string | null>(this.lerTokenValido());

  /** Renovação em andamento — várias requisições ao mesmo tempo esperam a mesma. */
  private renovacao$: Observable<boolean> | null = null;

  /** Usuário autenticado derivado do token (ou null). */
  readonly usuario = computed<UsuarioAutenticado | null>(() => {
    const token = this._token();
    if (!token) {
      return null;
    }
    const payload = this.decodificar(token);
    if (!payload) {
      return null;
    }
    return {
      id: Number(payload.sub),
      email: payload.email,
      nome: payload.given_name,
      perfil: payload.perfil === PerfilUsuario.Admin ? PerfilUsuario.Admin : PerfilUsuario.Comum,
    };
  });

  /** True quando há token válido (não expirado). */
  readonly autenticado = computed(() => this.usuario() !== null);

  /** True quando o funcionário logado tem perfil Admin (gestão de funcionários). */
  readonly ehAdmin = computed(() => this.usuario()?.perfil === PerfilUsuario.Admin);

  constructor() {
    // Outra aba entrou, renovou ou saiu: esta acompanha (sem isso, sair numa aba deixava a
    // outra logada até o próximo 401).
    window.addEventListener('storage', (evento) => {
      if (evento.key === CHAVE_TOKEN) {
        this._token.set(evento.newValue);
      }
    });
  }

  /**
   * Chamado ao abrir o app (`provideAppInitializer`): se o navegador tem sessão mas o token
   * venceu (voltou no dia seguinte), renova antes da primeira tela — o painel abre direto, sem
   * piscar o login. Tem tempo limite e nunca falha.
   */
  inicializar(): Promise<void> {
    if (!this.temSessao || this.tokenValidoPorMais(MARGEM_RENOVACAO_MS)) {
      return Promise.resolve();
    }
    return firstValueFrom(
      this.renovar().pipe(
        timeout(TEMPO_LIMITE_INICIO_MS),
        catchError(() => of(false)),
        map(() => undefined),
      ),
    );
  }

  registrar(dto: UsuarioRegistroDto): Observable<UsuarioRespostaDto> {
    return this.usuarioApi
      .usuarioRegistrar({ usuarioRegistroDto: dto })
      .pipe(map((r) => r.dados!));
  }

  login(dto: UsuarioLoginDto): Observable<UsuarioAutenticado> {
    return this.usuarioApi.usuarioLogin({ usuarioLoginDto: dto }).pipe(
      tap((r) => {
        const token = (r.dados as { token?: string } | null)?.token;
        if (!token) {
          throw new Error('Resposta de login sem token.');
        }
        this.guardarToken(token);
        localStorage.setItem(CHAVE_SESSAO, '1');
      }),
      map(() => this.usuario()!),
    );
  }

  /**
   * Troca a sessão do cookie por um token novo. Devolve `true` se renovou. Sessão recusada pela
   * API (vencida, encerrada, conta desativada) encerra a sessão local; falha de rede não — a
   * pessoa continua com a sessão para a próxima tentativa.
   */
  renovar(): Observable<boolean> {
    if (!this.temSessao) {
      return of(false);
    }
    if (!this.renovacao$) {
      this.renovacao$ = this.usuarioApi.usuarioRenovarSessao().pipe(
        map((r) => (r.dados as { token?: string } | null)?.token ?? null),
        tap((token) => {
          if (!token) {
            throw new Error('Resposta de renovação sem token.');
          }
          this.guardarToken(token);
        }),
        map(() => true),
        catchError((erro: unknown) => {
          if (erro instanceof HttpErrorResponse && erro.status === 401) {
            this.expirarSessao();
          }
          return of(false);
        }),
        finalize(() => (this.renovacao$ = null)),
        shareReplay(1),
      );
    }
    return this.renovacao$;
  }

  /** "Sair": encerra a sessão na API (apaga o cookie) e limpa o navegador. */
  logout(): void {
    if (this.temSessao) {
      this.usuarioApi.usuarioEncerrarSessao().subscribe({ error: () => undefined });
    }
    this.limpar();
    this._sessaoExpirada = false;
  }

  /** Encerra a sessão por expiração (401 da API) — o próximo acesso ao admin leva ao login. */
  expirarSessao(): void {
    this.limpar();
    this._sessaoExpirada = true;
  }

  get token(): string | null {
    return this._token();
  }

  /** Ver `_sessaoExpirada`. */
  get sessaoExpirada(): boolean {
    return this._sessaoExpirada;
  }

  /** True se este navegador entrou com "continuar conectado" (ver `CHAVE_SESSAO`). */
  get temSessao(): boolean {
    return localStorage.getItem(CHAVE_SESSAO) !== null;
  }

  /** True se há sessão e o token vence (ou já venceu) em menos de um minuto. */
  get precisaRenovar(): boolean {
    return this.temSessao && !this.tokenValidoPorMais(MARGEM_RENOVACAO_MS);
  }

  // --- internos -------------------------------------------------------------

  private guardarToken(token: string): void {
    localStorage.setItem(CHAVE_TOKEN, token);
    this._token.set(token);
    this._sessaoExpirada = false;
  }

  private limpar(): void {
    localStorage.removeItem(CHAVE_TOKEN);
    localStorage.removeItem(CHAVE_SESSAO);
    this._token.set(null);
  }

  private tokenValidoPorMais(ms: number): boolean {
    const token = this._token();
    const payload = token ? this.decodificar(token) : null;
    return !!payload && payload.exp * 1000 - Date.now() > ms;
  }

  /**
   * Lê o token do storage só se ainda for válido; senão limpa. Token vencido com sessão não é
   * "sessão expirada" — `inicializar()` ainda vai tentar renovar.
   */
  private lerTokenValido(): string | null {
    const token = localStorage.getItem(CHAVE_TOKEN);
    if (!token) {
      return null;
    }
    const payload = this.decodificar(token);
    if (!payload || payload.exp * 1000 <= Date.now()) {
      localStorage.removeItem(CHAVE_TOKEN);
      this._sessaoExpirada = !!payload && localStorage.getItem(CHAVE_SESSAO) === null;
      return null;
    }
    return token;
  }

  private decodificar(token: string): PayloadToken | null {
    try {
      const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(base64)) as PayloadToken;
    } catch {
      return null;
    }
  }
}
