// Confere se todo ícone usado no código está na lista `icon_names` da fonte Material Symbols
// carregada no `src/index.html`.
//
// Por quê: o site baixa só os ícones usados (9 KB, em vez de 342 KB da fonte inteira). Um ícone
// fora da lista não quebra o build sozinho — ele aparece como TEXTO na tela ("pets" escrito no
// lugar do desenho). Este script roda antes do build (`prebuild`) e falha se faltar algum.
//
// Uso: `npm run icones` (lista os usados e confere) — roda sozinho em `npm run build`.
// Ícone novo no código → acrescente o nome em `icon_names=` no index.html (ordem alfabética).
//
// Fontes de nome de ícone que ele enxerga:
// - HTML: texto de <mat-icon>, literais-resultado dentro de {{ }} num <mat-icon> (ex.: ternário),
//   atributo icone="..." / [icone]="'...'" (app-stat-tile). Vale também para o `template:` inline
//   dos componentes em .ts (ex.: o ícone de alerta do ConfirmDialogComponent).
// - TS: literais no valor atribuído a "icone…" (ex.: `icone: 'pets'`) e dentro de constantes
//   ICONE*/ICONES* (ex.: ICONE_POR_STATUS, ICONES da tela de configurações).
// Ícones que chegam só pela API (passos/cards salvos com nome fora da lista da tela de
// configurações) não são vistos aqui — a tela só oferece os da lista ICONES, que é conferida.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const RAIZ = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SRC = join(RAIZ, 'src');
const NOME = /^[a-z][a-z0-9_]*$/;

function arquivos(pasta, extensoes) {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) {
      // client gerado da API: não tem ícone e é grande
      return nome === 'api' && caminho.includes(join('core', 'api')) ? [] : arquivos(caminho, extensoes);
    }
    return extensoes.some((e) => nome.endsWith(e)) ? [caminho] : [];
  });
}

const literais = (texto) => [...texto.matchAll(/'([a-z][a-z0-9_]*)'/g)].map((m) => m[1]);
// Num {{ }} só conta o literal que pode ser o RESULTADO da expressão (logo após {{, ?, : ou ||) —
// não argumentos de função nem comparações (ex.: iconeOrdenacao('nome'), x === 'nome').
const literaisResultado = (texto) =>
  [...texto.matchAll(/(?:^|\{\{|\?|:|\|\|)\s*'([a-z][a-z0-9_]*)'/g)].map((m) => m[1]);
const usados = new Map(); // nome -> primeiro arquivo onde aparece
const registrar = (nome, arquivo) => {
  if (NOME.test(nome) && !usados.has(nome)) usados.set(nome, relative(RAIZ, arquivo));
};

// .ts entra por causa dos templates inline (`template:` dos componentes).
for (const arquivo of [...arquivos(SRC, ['.html']), ...arquivos(join(SRC, 'app'), ['.ts'])]) {
  const html = readFileSync(arquivo, 'utf8');
  for (const [, conteudo] of html.matchAll(/<mat-icon\b[^>]*>([\s\S]*?)<\/mat-icon>/g)) {
    const texto = conteudo.trim();
    if (NOME.test(texto)) registrar(texto, arquivo);
    else literaisResultado(texto).forEach((n) => registrar(n, arquivo));
  }
  for (const [, valor] of html.matchAll(/\sicone="([a-z][a-z0-9_]*)"/g)) registrar(valor, arquivo);
  for (const [, expr] of html.matchAll(/\[icone\]="([^"]*)"/g)) literais(expr).forEach((n) => registrar(n, arquivo));
}

for (const arquivo of arquivos(join(SRC, 'app'), ['.ts'])) {
  const ts = readFileSync(arquivo, 'utf8');
  for (const linha of ts.split('\n')) {
    // Só o valor atribuído (`icone: 'pets'`, `icone = a ? 'x' : 'y'`), até a próxima vírgula/chave —
    // não qualquer menção (ex.: definirIcone('icon')) nem os outros campos da mesma linha
    // (`{ secao: 'ajudar', icone: 'x' }`).
    if (/^\s*(\/\/|\*)/.test(linha)) continue;
    for (const [, valor] of linha.matchAll(/\bicone\w*\s*[:=]\s*([^,;}]*)/gi)) literais(valor).forEach((n) => registrar(n, arquivo));
  }
  for (const [, corpo] of ts.matchAll(/const ICONES?\w*[^=]*=\s*([\[{][\s\S]*?[\]}]);/g)) {
    for (const [, nome] of corpo.matchAll(/nome:\s*'([a-z][a-z0-9_]*)'/g)) registrar(nome, arquivo);
    for (const [, nome] of corpo.matchAll(/\]:\s*'([a-z][a-z0-9_]*)'/g)) registrar(nome, arquivo);
  }
}

if (process.argv.includes('--listar')) {
  console.log([...usados.keys()].sort().join(','));
  process.exit(0);
}

const index = readFileSync(join(SRC, 'index.html'), 'utf8');
const lista = index.match(/icon_names=([a-z0-9_,]+)/)?.[1]?.split(',') ?? [];
if (lista.length === 0) {
  console.error('✗ Não achei `icon_names=` no link do Material Symbols em src/index.html.');
  process.exit(1);
}

const naLista = new Set(lista);
const faltando = [...usados].filter(([nome]) => !naLista.has(nome));
const sobrando = lista.filter((nome) => !usados.has(nome));
const foraDeOrdem = lista.some((nome, i) => i > 0 && lista[i - 1] > nome);

if (sobrando.length) console.warn(`• Na lista mas não encontrados no código (podem sair): ${sobrando.join(', ')}`);
if (foraDeOrdem) {
  console.error('✗ A lista icon_names do index.html precisa estar em ordem alfabética (exigência do Google Fonts).');
  process.exit(1);
}
if (faltando.length) {
  console.error('✗ Ícones usados no código que NÃO estão em icon_names (src/index.html) — apareceriam como texto:');
  for (const [nome, arquivo] of faltando) console.error(`   - ${nome}  (${arquivo})`);
  console.error('  Acrescente-os em icon_names=, em ordem alfabética.');
  process.exit(1);
}
console.log(`✓ Ícones ok: ${usados.size} usados, todos na lista (${lista.length}).`);
