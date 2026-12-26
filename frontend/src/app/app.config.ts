import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideZoneChangeDetection,
} from '@angular/core';
import {
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from '@angular/material/form-field';
import { MatIconRegistry } from '@angular/material/icon';

import { environment } from '@env/environment';
import { BASE_PATH } from '@app/core/api';
import { routes } from './app.routes';
import { authInterceptor } from '@app/core/auth/auth.interceptor';
import { AuthService } from '@app/core/auth/auth.service';
import { errorInterceptor } from '@app/core/http/error.interceptor';
import { ConfiguracaoOngService } from '@app/core/config/configuracao-ong.service';
import { TituloOngStrategy } from '@app/core/config/titulo-ong.strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    // Sem isso, trocar de página (ex.: home → /adotar) mantém a rolagem onde
    // estava, em vez de voltar pro topo — parece bug pra quem usa o site.
    // `anchorScrolling` cobre os links internos tipo `#contato`/`#ajudar`.
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
    ),
    // Ordem importa: o authInterceptor (mais perto da API) vê o 401 primeiro e tenta renovar a
    // sessão; só se não der o errorInterceptor leva ao login.
    provideHttpClient(withInterceptors([errorInterceptor, authInterceptor])),
    provideAnimationsAsync(),
    // Configurações da ONG (nome, contato, textos da home) antes da primeira tela — evita o
    // site abrir com o texto padrão e "piscar" para o da ONG. Tem tempo limite e nunca falha
    // (ver ConfiguracaoOngService.carregar).
    provideAppInitializer(() => inject(ConfiguracaoOngService).carregar()),
    // "Continuar conectado": voltou com o token vencido → renova antes da primeira tela (só em
    // navegador que já entrou; tempo limite de 3s, nunca falha — ver AuthService.inicializar).
    provideAppInitializer(() => inject(AuthService).inicializar()),
    // Ícones: Material Symbols Outlined (traço fino do design), carregado no index.html só com
    // os ícones usados — o <mat-icon> passa a usar essa fonte em vez da Material Icons.
    provideAppInitializer(() => {
      inject(MatIconRegistry).setDefaultFontSetClass('material-symbols-outlined');
    }),
    { provide: TitleStrategy, useClass: TituloOngStrategy },
    // URL base dos services gerados pelo openapi-generator.
    // Em dev é '' (caminhos relativos passam pelo proxy); em prod, a URL da API.
    { provide: BASE_PATH, useValue: environment.apiUrl },
    // Por padrão o Material reserva altura fixa (1 linha) pro hint/erro do
    // form-field, posicionado em `position: absolute` — um `mat-hint` que
    // quebra em 2+ linhas (comum no celular) "flutua" fora do fluxo normal e
    // sobrepõe o que vem depois no layout. `dynamic` faz essa área crescer de
    // verdade com o conteúdo, em vez de só ficar bonito quando cabe numa linha.
    { provide: MAT_FORM_FIELD_DEFAULT_OPTIONS, useValue: { subscriptSizing: 'dynamic' } },
  ],
};
