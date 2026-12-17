import { Routes } from '@angular/router';

/**
 * Versão de PRODUÇÃO de `rotas-desenvolvimento.ts` (trocada no build pelo `fileReplacements` do
 * `angular.json`): sem rota nenhuma — o `/styleguide` não existe no site publicado, nem o código
 * dele no pacote. Mantenha os mesmos nomes exportados do arquivo original.
 */
export const ROTAS_DESENVOLVIMENTO: Routes = [];

/**
 * Sem links de desenvolvimento no menu em produção. (O tipo vai escrito aqui: este arquivo
 * **substitui** `rotas-desenvolvimento.ts` no build, então não pode importar nada dele.)
 */
export const LINKS_DESENVOLVIMENTO: readonly { rota: string; rotulo: string; icone: string }[] = [];
