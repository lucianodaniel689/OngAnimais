import { Routes } from '@angular/router';
import { provideDataBr } from '@app/core/forms/data-br.adapter';

/**
 * Rotas que só existem fora de produção — hoje, o `/styleguide` (catálogo do design system).
 *
 * No build de produção este arquivo é **trocado** por `rotas-desenvolvimento.production.ts`
 * (`fileReplacements` do `angular.json`), que não tem rota nenhuma: o código do styleguide nem
 * entra no pacote publicado, e `/styleguide` cai na página 404 como qualquer URL desconhecida.
 * Não importe o `StyleguideComponent` em nenhum outro lugar — isso o traria de volta à produção.
 */
export const ROTAS_DESENVOLVIMENTO: Routes = [
  {
    path: 'styleguide',
    // Só essa rota (fora do /admin) usa mat-datepicker no catálogo — escopado
    // aqui em vez de global em app.config.ts pra não pesar no bundle inicial
    // do site público, que nunca usa datepicker.
    providers: [provideDataBr()],
    loadComponent: () =>
      import('@app/features/styleguide/styleguide.component').then((m) => m.StyleguideComponent),
    title: 'Styleguide',
  },
];

/** Link de uma rota de desenvolvimento no menu do cabeçalho (funcionário logado). */
export interface LinkDesenvolvimento {
  rota: string;
  rotulo: string;
  icone: string;
}

/**
 * Links do menu do cabeçalho para as rotas acima. Ficam aqui (e não fixos no template do
 * cabeçalho) para o build de produção não carregar nem o texto "/styleguide".
 */
export const LINKS_DESENVOLVIMENTO: readonly LinkDesenvolvimento[] = [
  { rota: '/styleguide', rotulo: 'Styleguide', icone: 'description' },
];
