# CLAUDE.md — OngAnimais Frontend (Angular)

Guia para construir o **frontend Angular** que consome a API **OngAnimais** (ASP.NET Core).
O backend já está pronto (Fases 1–6). Este app é a "segunda parte" do projeto.
Código, textos e comentários em **português**.

> O contrato do backend está descrito aqui. A referência do backend fica em
> `../OngAnimais/CLAUDE.md` e `../OngAnimais/OngAnimais/Roadmap.md`.

---

## Stack (implementada)

- **Angular 19** (standalone components, sem NgModules) + **TypeScript** (strict). `signal()` para estado local.
- **Angular Material** (tema M3, paleta laranja primária / verde terciária) como biblioteca de UI.
  Fontes Bebas Neue/Playfair Display (site público), Fredoka (painel), Nunito Sans e Space Mono + ícones Material Symbols Outlined (só os usados — ver "Ícones") no `index.html`. `provideAnimationsAsync()` no `app.config.ts`.
- **HttpClient** com **interceptors** funcionais (`provideHttpClient(withInterceptors([...]))`).
- Roteamento com **lazy loading** por feature e **guards** funcionais (`CanActivateFn`).
- **Reactive Forms** para formulários.
- **Client da API GERADO** com `openapi-generator` (gerador `typescript-angular`) a partir do
  swagger.json — ver seção "Geração do client" abaixo. **Não escrever services à mão.**
- Design system próprio: tokens SCSS em `src/styles/` (cores/espaçamento/tipografia, mobile-first) —
  ver seção "Sistema de design" abaixo. Onde o Material não cobre, há componentes próprios (ex.:
  **carrossel**).

### O que já existe

- **Layout do site público (design do Figma "Home lúdica", dez/2026)**: `.container` global com
  largura máxima `--largura-conteudo` (1280px) e margens laterais 24px (celular) / 40px (≥ 768) /
  64px (≥ 1024).
  - `app-header`: `<header>` nativo (não `mat-toolbar`), fixo no topo (`sticky`), fundo da página
    **sem** linha embaixo, 72px de altura (82px ≥ 900). Marca (`app-logo-ong` 40px + nome em
    **Playfair** 22 → 24px) à esquerda; no desktop (≥ 900) os **atalhos das seções da home**
    ("Formas de ajudar" e "Visite a ONG" → `routerLink="/"` + `fragment`, computed `atalhos` — o
    de contato só quando a ONG informou algum), o último numa **pílula** clara com "→"
    (`.cabecalho__link--pilula`). **Sem** botão de menu no desktop (deslogado, no desktop não há link
    para o login — a equipe digita `/login`; logado, o rodapé tem "Painel da equipe"); no celular, o botão **"Adotar"** sempre visível (`.cabecalho__adotar`, pílula de 44px
    na cor do CTA → `/adotar` — a ação principal não fica só dentro do menu; se o nome da ONG não
    couber numa linha ao lado dele, quebra em duas equilibradas, 20px — 17px abaixo de 360px —, com altura de linha 1,25: menos que isso corta o "g" da Playfair) + o botão de menu, cujo
    `mat-menu` tem "Quero adotar", os atalhos e o
    acesso da equipe (logado: nome, Painel, Meu perfil, Styleguide — só fora de produção —, Sair; deslogado: "Área da
    equipe" → `/login`). O cabeçalho registra `ViewportScroller.setOffset` com a própria altura —
    a rolagem até âncora do roteador (`anchorScrolling`) **ignora `scroll-margin`**, sem isso o
    título da seção para atrás dele.
  - `app-footer`: faixa na cor de destaque escura (`--cor-primaria-escura`) com o nome em Playfair,
    "© {ano} {nome}" (+ "· Painel da equipe" → `/admin` só com funcionário logado — o link "Área
    da equipe" para o `/login` saiu a pedido, dez/2026) e o botão-pílula de realce **"Voltar ao início ↑"** (rola ao topo — sem animação
    com `prefers-reduced-motion` — e põe o foco na marca do cabeçalho). Empilhado no celular, nas
    pontas ≥ 768.
- **Home** (`/`, pública — design do Figma "Home lúdica", frame de 1280px; o design só tem o
  desktop, no celular tudo empilha). Seções encostadas; títulos de seção em **cartaz** (Bebas Neue,
  caixa alta) **sem** chamada nem subtítulo em cima (as chamadas "Para adoção"/"Como
  contribuir"/"Visite a ONG", a numeração "01 / …" do design e a frase "Mesmo sem adotar…" saíram
  a pedido); nomes e frases de destaque em
  **serifa** (Playfair Display). Textos fixos no código — escolhidos um a um (dez/2026) para
  manter o tom **sério e informativo**, sem frases de efeito ("Recompensa: uma amizade…", "Um
  pouquinho seu…" e afins saíram): selo "✦ Animais para adoção", botão "Ver animais para adoção",
  os fatos da faixa e "Conheça quem espera por um lar". Também fixos (dez/2026, quando a
  configuração da página inicial saiu do painel): o título "Adote um amigo para a vida toda", o
  subtítulo do hero e os 4 cards de "Formas de ajudar" (`TITULO_HERO`/`SUBTITULO_HERO`/
  `FORMAS_DE_AJUDAR` no `home.component.ts`). Só o contato vem das Configurações.
  - **Hero**: o carrossel é a **peça principal** — no desktop (≥ 1024) ocupa 60% da largura, à
    direita (`grid-template-areas` "cabeca vitrine" / "convite vitrine"), e o cartaz + convite
    ficam centrados na altura dele; no celular/tablet vem **logo depois do título** (título →
    carrossel → convite; até 640px de largura no tablet). À esquerda: o selo de realce inclinado,
    o título de cartaz (dividido em **duas linhas equilibradas** por `dividirTitulo`, a 2ª na cor
    de destaque; o tamanho encolhe pela linha mais longa via `--titulo-letras`), "Hoje são N
    animais esperando por um lar." (com 1: "Hoje há 1 animal…") + o subtítulo e o CTA
    **"Ver animais para adoção ↓"** (`.botao-cta` em pílula → `fragment="mural"`; sem animais,
    "Quero adotar" → `/adotar`).
    **`app-carrossel-fichas`** (`features/home/carrossel-fichas/`, só da home): painel escuro de
    cantos de 32px (6:5; 5:6 no celular) com dois círculos (`public/home/circulo-*.svg` como
    máscara) e os animais como **fichas de adoção** de papel, sem cabeçalho escrito — foto 4:3
    (`appFoto`), nome em Playfair, "idade · Sexo" na cor de destaque (sem o porte — pedido do cliente, dez/2026), cuidados de saúde (`.selos-cuidado`, só os positivos) e "Conhecer
    {nome} →". A do centro inclinada −3°; a anterior à esquerda (−9°) e a próxima à direita (8°),
    a 72% e um pouco apagadas; trocar anima `transform` em 620ms. Posições em `cqi` (o painel é
    `container-type: inline-size`; `--ficha-largura` 50cqi, 68cqi no celular) e textos em `clamp`
    (não ficam miúdos no celular). Autoplay de 4,2s (pausa com mouse/foco em cima; desliga com
    `prefers-reduced-motion` e depois que a pessoa usa "Próximo", arrasta ou clica numa ficha
    lateral), **arrasto com o dedo ou o mouse** (mesmo padrão do `app-carrossel`: **só a ficha da
    frente** segue o ponteiro, inclinando um pouco — `--arrasto`/`--arrasto-giro` nas propriedades
    `translate`/`rotate`, que compõem com o `transform` da posição; as de trás ficam paradas;
    soltar depois de 40px troca — para a esquerda a próxima, para a direita a anterior; o clique
    que fecha um arrasto não abre a modal; `touch-action: pan-y` deixa a página rolar na vertical),
    contador "01 / 05" e botão "Próximo →". Clicar na ficha do centro abre o
    `AnimalDetalheDialogComponent`. Monta só a atual, as vizinhas e a seguinte (`montados`).
    **Desempenho (PC fraco):** o `pointermove` é ligado **fora do Angular** (`NgZone.runOutsideAngular`)
    e o arrasto escreve `translate`/`rotate` **direto no `style` da ficha da frente** — não volte a
    usar variável CSS no painel (as outras fichas herdam e recalculam a cada pixel) nem
    `(pointermove)` no template (cada movimento do mouse, mesmo sem arrastar, reprocessava a
    página). As três fichas à vista têm `will-change` (camada própria). Medido com a CPU 6× mais
    lenta: mouse por cima de ~170 → ~25 ms de processamento; arrasto de ~350 → ~55 ms de estilo.
    O `app-carrossel` segue o mesmo padrão (o arrasto escreve o `transform` da trilha).
    **Fundo vivo** (leve): os dois círculos do painel "respiram" (escala 0,97 ↔ 1,04, 9s/7s fora
    de compasso) e uma luz quente (`::after` do painel, gradiente radial de `--cor-realce`)
    passeia devagar por trás das fichas (22s). Só `transform`/`opacity` — roda na placa de vídeo,
    sem estilo/layout por quadro. Desliga com `prefers-reduced-motion` e pausa com o painel fora
    da tela (`IntersectionObserver` põe `.fichas--fora-da-tela`, sem passar pelo Angular).
    **Peso no arrasto** (só nas fichas): a ficha anda menos que o ponteiro (70% no começo, com
    resistência até no máximo 40% da largura do painel) e vem um pouco atrás dele
    (`requestAnimationFrame`, 30% do que falta por quadro; sem esse atraso com
    `prefers-reduced-motion`) — constantes `PESO_*`. O limite de troca (40px) continua medido no
    ponteiro, não na ficha.
    (Substituiu o carrossel de selos postais do Figma — selo não tinha a ver com adoção.)
  - **Rastro de patinhas** (`app-rastro-patas`, `features/home/rastro-patas/`, só da home): no
    fundo, pegadas da pata do logo (`public/home/pata.svg` como máscara) bem apagadas (9–10% da cor
    de destaque) nas **margens laterais**, em trechos que trocam de lado (esquerda no hero, direita
    no mural, esquerda em "Formas de ajudar"; termina antes do contato) — cada uma **surge ao
    entrar na tela** (`animation-timeline: view()`, só opacidade/escala: sem JavaScript na
    rolagem). Sem suporte ou com `prefers-reduced-motion`, ficam paradas e visíveis. Fica atrás de
    tudo (`z-index: -1` com a home em `isolation: isolate`) e some sob as seções de fundo próprio.
    ⚠️ A camada usa `overflow: clip` — `hidden` viraria contêiner de rolagem e a `view()` pararia
    de seguir a página. Posições em % da altura da home (`TRECHOS`/`PASSO`).
  - **Faixa** na cor de realce com **fatos da ONG** em cartaz entre estrelas — "Adoção
    gratuita", "Animais vacinados", "Castrados e vermifugados" (`frasesFaixa`, nessa ordem: 1 no
    celular — por isso "Adoção gratuita" vem primeiro —, 2 ≥ 600, 3 ≥ 900). ⚠️ Só fatos que a ONG garante — se a política mudar, mude a faixa.
  - **Mural** (`#mural`): título "Conheça quem espera por um lar" e, à direita, o botão de contorno
    em pílula **"Ver todos →"** (`.mural__ver-todos`, `mat-stroked-button` de 44px — secundário,
    o CTA cheio da página é o do hero; `aria-label` "Ver todos os N animais para adoção"; vai para
    `/adotar`, só quando há mais animais que os 3 do mural); 3
    `app-animal-card` (`[tamanhos]="tamanhosMural"`, sem o número sobre a foto) — 1 → 2 → 3 colunas.
    Enquanto carrega, 3 `app-animal-card-esqueleto` (a seção só some se não houver animal).
  - **Formas de ajudar** (`#ajudar`): **pílulas** de papel com marcador numerado (tons
    alternados), título + descrição e a ação ("Quero ser voluntário ↗" — no celular só a seta); a
    pílula inteira é o link (`rota` do site ou `ancora` da home). Não há "Como adotar" nem bloco
    de doação/PIX na home (saíram com a aba "Página inicial" das Configurações).
  - **Venha nos conhecer** (`#contato`, fundo `--cor-cartao-3`): cartões brancos (rótulo + valor)
    numa grade `auto-fit`. Item com link (endereço, WhatsApp, email, Instagram) é um **cartão-link inteiro**
    (alvo de toque grande) com a ação escrita no pé — "Abrir no WhatsApp ↗", "Enviar email ↗", "Ver
    no Instagram ↗", "Ver no mapa ↗" (`ContatoItem.acao`, `.link-acao`) — e "(abre em nova aba)" `sr-only` nos
    externos; hover/foco põe a borda na cor de destaque. O endereço abre a busca no Google Maps (`linkMapa`, `core/http/link-mapa.util.ts` — só um link, sem chave nem script do Google; a ficha da candidatura usa a mesma função); o horário segue só texto.
  - Deliberadamente **sem** filtros na home — isso vive em `/adotar` (ver abaixo).
- **Quero adotar** (`/adotar`, pública, `AnimaisDisponiveisComponent` em
  `features/animais/animais-disponiveis/` — design do Figma "Quero adotar · Desktop/Celular"):
  link "← Voltar ao início" no topo (`.ficha-voltar` + `.alvo-toque` → `/`), título em cartaz (Bebas, caixa alta) + subtítulo "Todos os animais disponíveis para adoção na
  {nome}." e a **contagem** ("9 animais esperando por um lar"; embaixo no
  celular, à direita no desktop); **filtros por espécie/porte/sexo** em `app-filtro-pilulas`
  entre duas linhas (client-side sobre a lista já carregada de `animalListarDisponiveis`; cada
  grupo só oferece os valores presentes, na ordem do enum — Pequeno → Médio → Grande — e só
  aparece quando há mais de um) — cada pílula com a **contagem** "Gato (4)" (`quantidade` +
  `[quantidadeTodos]`), já combinada com os outros filtros ativos (a base de cada grupo é a lista
  filtrada pelos outros dois — `baseEspecie`/`basePorte`/`baseSexo`); opção com 0 fica tracejada e
  desabilitada; com filtro ativo, o **resumo** "N resultados · Gato · Porte
  grande"; enquanto carrega, **8 cartões-esqueleto** (`app-animal-card-esqueleto`) no lugar da
  grade + aviso `sr-only` `role="status"`; grade de `AnimalCardComponent` (1 → 2 → 3 → 4 colunas) e "Mostrar mais animais"
  incremental (`QUANTIDADE_INICIAL` = 12). Estados vazios com mini etiqueta + ícone: **filtro
  sem resultado** (lupa, "Limpar filtros" — um `<button>` com cara de `.link-acao`) e **lista
  vazia** (coração em rosa, "Outras formas de ajudar ↗" para `/#ajudar`; os filtros não
  aparecem — no Figma aparecem, mas filtrar uma lista vazia não ajuda).
- **Card de animal (`AnimalCardComponent`)** — o cartão do **mural** (design "Home lúdica"), usado
  na home e em `/adotar`: `div[role=button]` de papel com borda fina, foto 338:205 de cantos de 7px,
  número opcional sobre a foto (`[numero]` → "01", fundo em tons alternados), nome em Playfair,
  "idade · Sexo" na cor de destaque (sem o porte — segue na modal e no filtro), descrição de 2 linhas e **"Conhecer {nome} →"** no
  pé (`aria-hidden` — o sinal visível de que o cartão abre o detalhe; mesma ação das fichas do
  carrossel); levanta no hover. **Sem** selo de status (só aparece animal disponível).
  **`app-animal-card-esqueleto`** (mesma pasta): o formato do cartão em blocos kraft com brilho
  (parado com `prefers-reduced-motion`, `aria-hidden`) — no mural da home (3) e em `/adotar` (8)
  enquanto a lista carrega. `[tamanhos]` = o `sizes` da
  foto (o padrão serve para a grade de `/adotar`). Abre a modal com `abrirDetalheAnimal`.
- **Configurações da ONG (Fase 24)** — `ConfiguracaoOngService` (`core/config/`): nome e contato
  (WhatsApp/Instagram/email/endereço/horário/textos) vêm da API (`GET /api/configuracao/publica`),
  **não** de constantes no código (o antigo `ong.config.ts` foi removido). Carregado uma vez no `provideAppInitializer`
  (`app.config.ts`, tempo limite de 3s, nunca falha) e exposto como signal (`configuracao()`,
  `nomeOng()`, `whatsappFormatado()`, `instagram()`, `linkWhatsapp(msg)` — `null` sem WhatsApp, o
  botão some). Se a API falhar, fica um padrão **sem contato nenhum** (melhor esconder do que mostrar
  número de exemplo). O título das abas é montado pela `TituloOngStrategy`: **só o nome da ONG**, em todas as
  páginas (pedido do cliente, dez/2026 — inclusive a do animal, que põe o nome dele só no
  `og:title`). As rotas seguem declarando a página (`title: 'Quero adotar'`) porque o caminho do
  painel usa esse valor — **não** ponha o nome fixo nelas.
  Na home, item de contato vazio some e a seção de contato some se não houver nada.
  **Tela de edição: `/admin/configuracoes`** (`ConfiguracoesComponent`, `adminGuard`, item
  "Configurações" no sidenav só para Admin; design do Figma "Configurações · Identidade") — um
  `.formulario__cartao` com as seções numeradas "Identidade" (nome) e "Contato" (Instagram com o
  prefixo "@" fixo — o valor fica sem "@"), campos `.campo`, sem abas. (As abas "Página inicial"
  e "Aparência" — logo, paleta, textos da home — foram **removidas** em dez/2026.) **Barra fixa no rodapé** (de borda a borda da área de trabalho)
  com o estado — "Alterações não salvas" / "Salvando..." (campos travados em kraft) / "Todas as
  alterações salvas" (Salvar desabilitado em kraft) — e, acima do cartão, "Confira os N campos
  destacados" ou a faixa verde "Configurações salvas." (some na próxima alteração). Sem "Desfazer" (saiu
  com o design). ⚠️ O `PUT` substitui a configuração **inteira**: os campos
  sem tela ainda (espécies, regras de adoção, módulos) são reenviados como vieram do `GET`
  (`montarDto`) — ao criar a tela de um deles, mova-o do bloco "reenviados" para o form. WhatsApp
  usa a máscara `appTelefone` e é enviado só com dígitos (sem "+" e com 10–11 dígitos → acrescenta o DDI
  55). Ao salvar, `ConfiguracaoOngService.aplicar()` atualiza o site sem recarregar.
- **Cores**: uma paleta só — **Patas** (verde-floresta + amarelo sobre creme, do design "Home
  lúdica"), com os valores direto no `_tokens.scss` (não há troca de paleta nem `paletas.ts`). O
  verde de texto é `#267349`, não o `#2a7f50` do design: o do design não passava 4,5:1 sobre o
  creme. Token extra **`--cor-realce`** (o amarelo `#ffd371` — faixa, selo do hero, rodapé).
  **Nunca** use hex fixo em componente: só `var(--cor-*)`.
- **Logo (`app-logo-ong`, `shared/components/logo-ong/`)**: o **selo** do design — círculo
  `--cor-primaria-escura` com a pata do Figma (`public/home/pata.svg` como máscara) em
  `--cor-realce`, sempre decorativo (`aria-hidden`, fica ao lado do nome); usado no cabeçalho do
  site (40px), no painel e na modal (23px) e no login. Não há envio de logo. **Favicon** = o mesmo selo (`public/favicon.svg` +
  `favicon.ico` 16/32/48 + `apple-touch-icon.png` 180px, ligados no `index.html`), com a pata
  um pouco maior que no logo para ser legível em 16px — mudou a cor ou a pata do logo, gere os
  três de novo.
- **Modal do animal (design do Figma "Amora · Desktop/Celular")** — `AnimalDetalheDialogComponent`
  envolvendo o `AnimalDetalheConteudoComponent` (o mesmo conteúdo da página `/animais/:id`).
  **Abra sempre com `abrirDetalheAnimal(dialog, animalId)`** (home e `AnimalCardComponent`), não
  com `dialog.open` direto: no celular (< 768px) ela abre em **tela inteira** (cabeçalho com a
  marca da ONG + fechar), no desktop com **900px** (barra "Conheça {nome}" + fechar; o título vem
  do `animalCarregado`). Cabeçalho fixo, só o corpo rola. Fundo (`backdropClass:
  'detalhe-animal-fundo'`): véu escuro de 45% + **desfoque leve** (`backdrop-filter: blur(6px)`) da
  página atrás. Componente com
  `ViewEncapsulation.None` (o painel/fundo do overlay ficam fora do host) e todas as regras
  prefixadas `.detalhe-animal`. Conteúdo: galeria (`app-carrossel` destaque, pontos centralizados;
  quadrada de borda a borda no celular, 9:10 à esquerda no desktop) + **etiqueta**
  (`.etiqueta--lateral`: nome em Playfair, selo de status `[ponto]="true"`, "Espécie · Sexo · Porte
  x · idade", selos de saúde em pílula kraft com ✓, descrição, "Quero adotar" `.botao-cta` +
  "Falar no WhatsApp" + o link **"Compartilhar no WhatsApp ↗"** (`linkCompartilhar`: `wa.me/?text=`
  sem número, com "Conheça {nome}, para adoção na {ONG}: {url de /animais/:id}" — a pessoa escolhe o
  contato; só para animal disponível e **some depois de enviada a solicitação**; fica na etiqueta também no celular). **No celular (< 768px)** essas duas ações saem da etiqueta e vão para uma
  **barra fixa no pé** (`.detalhe__barra`, `position: sticky` na área que rola — corpo da modal ou
  a página; "Quero adotar" + "WhatsApp" lado a lado; some com o formulário aberto, enviado ou
  animal indisponível; o corpo da modal perde o `padding-bottom` com `:has(.detalhe__barra)`).
  No formulário, o Enter do teclado mostra "Próximo" (`enterkeyhint="next"`) e passa ao campo
  seguinte (nome → email → telefone → observações) em vez de enviar pela metade; nas
  Observações o Enter quebra linha. Estados: **formulário** abaixo da grade, separado por uma linha (2
  colunas ≥ 600px; **rótulo acima do campo** — `<label for>` + `mat-form-field` sem `mat-label`,
  caixa de papel de 48px com cantos de 12px; ações lado a lado no desktop, empilhadas com Enviar
  em cima no celular; rola até ele ao abrir), **enviado** (dentro da etiqueta: check fino +
  "Solicitação enviada!" em verde-musgo, mensagem e "Avisar também pelo WhatsApp") e
  **indisponível** (relógio + aviso + link
  "Conhecer outros animais ↗" para `/adotar`, que **fecha a modal** — `MatDialogRef` opcional;
  o `MatDialog` só fecha sozinho no "voltar" do navegador). Margem lateral do celular por
  `--detalhe-margem` (24px na modal; 0 na página, que já tem a do container).
- **Página do animal (`/animais/:id`)**: antes do formulário, um botão **"Falar no WhatsApp"**
  (`ConfiguracaoOngService.linkWhatsapp()`, mensagem pré-preenchida com o nome do animal) — canal mais
  direto pra quem prefere não preencher nada. O formulário "Quero adotar" tem os 4 campos que o
  backend exige (`nome`/`email`/`telefone`/**`endereco`** — `AdocaoCreateDto` não aceita menos que
  isso; endereço num campo só, "Rua, número, bairro e cidade", `autocomplete="street-address"`, e o
  Enter do telefone leva a ele) **+ observações opcional** (largura toda na grade) (grava em `adocoes.observacoes`, coluna `TEXT` sem limite no backend;
  `Validators.maxLength(500)` no front é só UX, não reflete restrição da API). Ao salvar com sucesso
  (aparece pro admin em `/admin/adocoes`), aparece um segundo botão **"Avisar também pelo WhatsApp"**
  (`linkWhatsappPosEnvio`) com nome/telefone/observação que a pessoa acabou de digitar — reforça o
  aviso pra equipe sem pedir de novo os mesmos dados. As duas ações de WhatsApp (antes e depois do
  form) são independentes: nenhuma delas grava nada sozinha, quem grava é sempre o
  `POST /api/adocao`; o WhatsApp é só um segundo canal de aviso, opcional. A página
  também ajusta as **meta tags** (`Meta` do Angular; a aba fica só com o nome da ONG) com nome/descrição/foto do
  animal quando carrega (`AnimalDetalheComponent.aoAnimalCarregado`, alimentado pelo `output()`
  `animalCarregado` do `AnimalDetalheConteudoComponent` — só emitido na página, não no modal da
  home, que não tem URL própria) — isso serve ao Google (executa JS ao indexar). A **prévia do
  link no WhatsApp/Facebook** não sai daqui (esses robôs não executam JavaScript): o `Caddyfile`
  manda só esses robôs para a API (`/api/compartilhar/animal/{id}`), que devolve as mesmas tags
  montadas no servidor — mantenha título (`{nome} · {ONG}`) e descrição iguais aos do
  `CompartilhamentoModulo`. Imagem padrão de compartilhamento: `public/compartilhar.png`
  (1200 × 630, o selo da ONG — mudou o logo, gere de novo). Ver "Prévia dos links" no CLAUDE.md
  da raiz.
- **Styleguide** (`/styleguide`) — ⚠️ **nunca existe em produção**: a rota e o link do menu ficam
  em `src/app/rotas-desenvolvimento.ts` (`ROTAS_DESENVOLVIMENTO`/`LINKS_DESENVOLVIMENTO`), que o
  build de produção **troca** por `rotas-desenvolvimento.production.ts` (listas vazias —
  `fileReplacements` do `angular.json`). Resultado: o código do styleguide nem entra no pacote
  (conferido: nenhum arquivo do `dist` menciona "styleguide") e `/styleguide` cai na página 404
  como qualquer URL desconhecida. **Nunca** importe o `StyleguideComponent` nem escreva
  `"/styleguide"` fora desse arquivo — traria de volta à produção. Catálogo vivo dos componentes (botões, chips, cards, form fields,
  datepicker, loading, badges de status, carrossel, upload de imagens, stat tile, selo genérico, avatar de iniciais, foto responsiva `appFoto`, máscara de telefone, escolha única `mat-radio`, logo da ONG `app-logo-ong`, filtro em pílulas `app-filtro-pilulas`, paginação `app-paginacao`, padrões `.campo`/`.lista`) e dos tokens de
  cor/tipografia.
- **Loading padrão**: `LoadingComponent` (`app-loading`) substitui qualquer bloco de
  `mat-progress-spinner` centralizado (listas, formulários carregando dados, seções públicas) —
  **não** é para o spinner pequeno dentro de um botão de submit (`diameter="20"` direto no botão,
  isso continua igual). Além disso, `AppComponent` escuta os eventos do `Router` e mostra uma
  `mat-progress-bar` fina fixa no topo durante qualquer troca de rota — cobre o delay do
  lazy-loading do chunk (inclusive nas trocas de aba dentro do `/admin`), antes mesmo do componente
  novo montar e mostrar seu próprio `app-loading` enquanto busca os dados.
- **Layout do painel (`AdminLayoutComponent`, design do Figma "Dashboard")**: menu lateral de
  248px (marca, itens com ícone — o da página atual em rosa-claro, o mais
  específico vence —, com **hierarquia**: os principais (Dashboard, Animais cadastrados,
  Cadastrar animal, Adoções) sempre visíveis e os de uso eventual (`secundario: true` no
  `itensMenu` — Funcionários, Auditoria, Configurações, Meu perfil) escondidos no grupo
  recolhível **"Mais opções"** (separado por uma linha, itens menores em texto suave; começa
  fechado e abre sozinho quando a página atual é dele) — e, no rodapé, nome · perfil (sem o rótulo "Conta conectada"), "Ver site ↗" e "Sair") e
  barra do topo com o **caminho** "Área da equipe / {página}" (o `title` da rota mais interna —
  por isso o título da rota do dashboard é "Dashboard"; a conta **não** aparece no topo — só no
  rodapé do menu). No celular (≤ 768px,
  `BREAKPOINT_MOBILE`) a barra mostra a marca + botão com borda que abre o menu como **gaveta**
  (com botão de fechar; navegar fecha) — **sem** o caminho "Área da equipe / …", que só
  existe no desktop (no celular poluía o topo, dez/2026), e sem nome · perfil da conta (nem na gaveta nem no pé da página — também só no desktop). Sem `mat-toolbar`/`mat-nav-list` — links e botões próprios.
  ⚠️ O `mat-sidenav` arredonda o canto por padrão: `--mat-sidenav-container-shape: 0`.
- **Dashboard** (`/admin`, design do Figma "Dashboard · Desktop/Celular"): "Olá, {primeiro
  nome}!" em Fredoka + 3 KPIs `app-stat-tile` — animais disponíveis, adoções pendentes (em
  **alerta**, fundo pêssego, só quando > 0) e **animais em tratamento** (`status=EmTratamento`, ícone `healing`, para todos os perfis —
  substituiu "funcionários ativos" a pedido, dez/2026; no celular ocupa a linha inteira e fica horizontal — `[horizontalNoCelular]`) — cada um clicável via
  `rota` + `queryParams` — **a lista de destino abre já com o mesmo filtro que gerou o número**
  (as listas leem os query params via `ActivatedRoute.snapshot` ao iniciar: `status`/`ativo` em
  animais, `status` em adoções). Abaixo, o cartão "Solicitações de
  adoção pendentes" (até 5, "Ver todas ↗" para `/admin/adocoes?status=Pendente`): cada linha é um
  **link** para a ficha da candidatura (`/admin/adocoes/:id`) com a foto do animal
  (`fotoAnimalUrl` via `appFoto`, `sizes="48px"`), animal, adotante, o selo **"Questionário: …"**
  (todas as situações, inclusive "Não enviado" — numa pendente é o próximo passo; cores de
  `corSituacaoQuestionario`) e "Solicitado em dd/MM/yyyy" (selo + data numa linha própria
  embaixo no celular); sem pendências, ícone de caixa de entrada + "Nenhuma solicitação pendente
  no momento.". Os contadores vêm de `totalItens` dos próprios `GET` paginados (`tamanhoPagina: 1`
  quando só o número interessa) — **não existe endpoint de estatísticas dedicado**, e não crie um
  só por conveniência do dashboard. (Os KPIs de vacina que existiam antes saíram do dashboard —
  vacinas ficam na ficha do animal.)
- **Animais cadastrados** (`/admin/animais`, `AnimalListaComponent`, design do Figma) — **a lista
  modelo** para as demais do painel: título Fredoka + "+ Cadastrar animal" (`.botao-cta` 44px),
  filtros com rótulo acima (`.campo`; Nome, Espécie, Status, Situação + "Limpar"; no celular, busca
  + botão "Filtros (N)" que abre os seletores), resumo dos filtros ativos (`.lista-resumo`), tabela
  `.lista-tabela` com linha clicável (foto redonda + nome — link — + selo "N candidaturas" que abre a
  aba Candidaturas; status com ponto; inativo esmaecido) e **cartões no celular**; ordenação
  server-side pelos cabeçalhos (padrão: `dataCadastro` decrescente — mais recentes primeiro) e
  `app-paginacao`. Os query params do dashboard (`status`/`ativo`) pré-aplicam os filtros. Sem
  `mat-table`/`matSort`/`mat-paginator` (tabela HTML + `OrdenacaoLista`).
  **Seguem o mesmo modelo** (sem design próprio no Figma, só os padrões `.lista-*`/`.campo`):
  **Solicitações de adoção** (filtro de status sempre visível — `.lista-filtros--simples`; animal
  com foto → ficha do animal na aba Candidaturas; adotante + email → ficha da candidatura; selo
  `app-status-adocao-badge [ponto]`), **Funcionários** (avatar de iniciais; a linha/cartão abre a
  ficha em **modal**, o nome é um botão; "(você)" na própria conta) e **Auditoria** (só leitura —
  `.lista-tabela--leitura` e cartões `div` sem clique; filtros de categoria e período "De/Até" com
  datepicker dentro de `.campo`). As quatro ordenam pelos cabeçalhos com `OrdenacaoLista` (datas:
  mais recentes primeiro).
- **Ficha do animal** (`AnimalFichaComponent`): **o lugar único do animal no admin** — leitura,
  cadastro e edição no mesmo componente (não existe mais `AnimalFormComponent` nem a rota
  `animais/:id/editar`):
  - `/admin/animais/:id` — leitura (design do Figma "Ficha do animal"): link "← Animais
    cadastrados" (`.ficha-voltar`) + **etiqueta de identidade** sempre visível (`.etiqueta
    --lateral`, grade com áreas: foto 144px, nome em Fredoka 48px + selo de status com ponto +
    "Inativo", "Espécie · Sexo · Porte x · idade", `.selos-cuidado` e as ações Editar/Página
    pública numa coluna à direita; no celular foto de 88px ao lado do nome e o resto embaixo) +
    **abas próprias** (`.ficha-abas`, `role="tablist"` com setas/Home/End — o `mat-tab-group` não
    faz as 2 linhas do celular) com contagem no rótulo ("Fotos (6)", "Vacinas (3)" + pontinho
    vermelho com dose atrasada) + o painel da aba (`.ficha-painel`): Resumo ("Sobre {nome}",
    descrição, Cadastrado em/Situação), Fotos (`AnimalFotosComponent`: grade 2 → 3 colunas com a
    pílula "★ Principal" e a dropzone embaixo; emite `fotosAlteradas` → a ficha atualiza a
    contagem e a foto da etiqueta), Vacinas (carteira via `GET /api/vacina/animal/{id}` em
    `.ficha-registros`: nome, Reaplicar/Editar, selo de prazo `app-selo [ponto]` — Atrasada /
    Próxima dose (30 dias) / Agendada — e Data de aplicação/Veterinário/Próxima dose; "Registrar
    vacina" abre `/admin/vacinas/nova?animalId=X`) e Candidaturas (`GET /api/adocao?animalId=X`:
    adotante → ficha da candidatura, selo com ponto, Email/Telefone/Data, "Alterar status" e,
    no desktop, "Ver candidatura" (botão cheio); no celular o **item inteiro** abre a candidatura
    (o `::after` do link do nome cobre o item, com "›" no topo; "Alterar status" fica por cima,
    `z-index: 1`). "Alterar status"
    reutiliza o `AdocaoStatusDialogComponent` — mudar status recarrega a ficha inteira, pois
    aprovar/concluir também muda o status do animal; botão "Registrar candidatura" abre
    `/admin/adocoes/nova?animalId=X&origem=ficha`, visível só para animal `Disponivel`). Links que saem da ficha levam `?origem=ficha` e os forms voltam para a
    ficha ao salvar/cancelar (ver Vacina abaixo). A aba ativa
    fica no query param `?aba=` (F5 e deep-link preservam; os links de adoção apontam para
    `?aba=candidaturas`).
  - **Edição in-place**: o botão "Editar" (ou chegar com `?editar=1`, usado pelo lápis da lista de
    animais) habilita os campos **no próprio layout da ficha** — nome/status/espécie/sexo/porte/
    idade viram campos `.campo` (rótulo acima; o nome continua em Fredoka) nas mesmas áreas da
    etiqueta e descrição + caixas "Sim/Não" de castrado/vermifugado/ativo na aba Resumo (a ficha
    pula para essa aba ao editar). As ações viram Salvar/Cancelar/Excluir (Excluir com contorno
    na cor de perigo). Não há tela de formulário separada para edição.
  - `/admin/animais/novo` — criação (design do Figma "Cadastrar animal", **o modelo dos
    formulários do painel**): só o formulário (as abas precisam de um id existente), no padrão
    global `.formulario__*` — 3 seções numeradas (Quem é o animal / Saúde e situação / Descrição),
    obrigatórios com `*`, Castrado/Vermifugado como Sim/Não (`.opcoes-caixa`, "Não" marcado — o
    padrão do backend), resumo "Confira os N campos destacados" depois de tentar enviar e
    "Cadastrar e adicionar fotos" — ao salvar segue para a ficha do animal novo já na aba
    Fotos (`?aba=fotos`). Enquanto salva, o form fica desabilitado (campos em kraft) com "Salvando
    cadastro. Aguarde para continuar." e "Salvando...".
  - O nome do animal nas listas do admin (animais, adoções, prévia do dashboard) linka para a ficha.
  ⚠️ A rota `animais/:id` precisa vir **depois** de `animais/novo` no `app.routes.ts` (`:id`
  também casaria com "novo"). ⚠️ O alias `@if (expr; as x)` **não** funciona em `@else if` no
  Angular 19 — use um `@if` aninhado dentro do `@else` (foi preciso na ficha).
- **Ficha da candidatura** (`/admin/adocoes/:id`, `AdocaoFichaComponent`, design do Figma "Ficha
  da candidatura"): link de volta ("Solicitações de adoção" ou "Ficha de {animal}" com
  `?origem=ficha`), etiqueta `.ficha-id` (foto do animal 128px, "Candidatura de {adotante}" em
  Fredoka, selo com ponto, "para {animal} · Solicitado em …"; ações "Alterar status" — principal em
  Pendente/Aprovada, contorno em Concluída, **some** em Recusada/Cancelada, que são finais
  (`TRANSICOES_PERMITIDAS`, exportado do `AdocaoStatusDialogComponent`) — e "Ver ficha do animal
  ↗"), aviso de **próximo passo** (`.ficha-aviso`: pêssego "Aguardando análise…", musgo
  "Reservado para {nome}…", kraft concluída/recusada/cancelada; devolução em pêssego) e abas
  `.ficha-abas` Candidatura (mensagem do adotante, Solicitado/Concluído em, Status) e Adotante (N)
  (Email — só o texto, sem botão de enviar email, a pedido —, Telefone + "Falar no WhatsApp" `wa.me` — sem DDI assume 55 —,
  Endereço + "Ver no mapa" (busca no Google Maps; "Não informado" nas candidaturas antigas),
  aviso "Já devolveu N animais" e o histórico de candidaturas com miniatura, selo, "Esta
  candidatura" e "Devolução"; as outras candidaturas linkam para a ficha delas) e
  **Questionário** (`AdocaoQuestionarioComponent` — ver "Questionário de adoção" abaixo; pontinho
  na aba quando há respostas).
- **Questionário de adoção (Fase 27)** — a ONG pergunta ao adotante por um link, sem login:
  - **Perguntas** (`/admin/perguntas`, `PerguntasListaComponent`, `adminGuard`, "Mais opções" →
    "Perguntas da adoção"): lista na ordem em que o adotante vê, setas ↑↓ (troca na hora e desfaz
    se a API recusar; as setas **não** ficam desabilitadas enquanto grava — o foco acompanha a
    pergunta movida e se perderia num botão desabilitado), editar e excluir (questionários já
    enviados guardam uma cópia). `PerguntaDialogComponent` (`.dialogo` + `dialogo-painel--largo`):
    pergunta, explicação, tipo, opções (só escolha única/múltipla: 2–20, sem repetir — o erro
    aparece ao vivo depois da 1ª tentativa), obrigatória e, na edição, ativa; **prévia** com o
    `app-pergunta-campo`. Salva sozinho e fecha com a pergunta salva.
  - **Envio** (aba Questionário da ficha da candidatura, qualquer perfil): "Gerar link do
    questionário" → caixa com a mensagem pronta ("Olá, {primeiro nome}! Aqui é a {ONG}…{link}
    (válido até dd/MM).") + "Abrir no WhatsApp" (`wa.me/{55+número}?text=` — envio **manual**,
    nunca automático; sem telefone válido, só copiar), "Copiar mensagem" e "Copiar só o link"
    (`Clipboard` do CDK). ⚠️ O token **só volta da API no envio** (o banco guarda o hash): o link
    só aparece logo depois de gerado — perdeu, "Gerar novo link" (confirma; o anterior deixa de
    valer). Depois: situação (`app-selo`), enviado em/por, válido até, "Cancelar link" e, quando
    respondido, perguntas → respostas ("Nao" → "Não", múltipla em lista, número com vírgula,
    vazio = "Não respondida"). Envio só com a candidatura Pendente/Aprovada (regra do backend).
  - **Lista de adoções**: selo da situação (`corSituacaoQuestionario`,
    `adocao-questionario/situacao-questionario.util.ts`; "Não enviado" não aparece) + filtro
    "Questionário" (query param `?questionario=` pré-aplica).
  - **Página pública** (`/questionario/:token`, `QuestionarioComponent`, `features/questionario/`):
    etiqueta com a foto do animal, "Olá, {nome}!", prazo; perguntas numeradas
    (`app-pergunta-campo` + `controlePergunta`/`respostaDaPergunta`), resumo "Confira as N
    perguntas destacadas" (rola até a primeira), "Enviar respostas" `.botao-cta`, tela de enviado.
    Link com problema → a mensagem do backend (inválido/vencido/cancelado/já respondido) + WhatsApp
    da ONG. ⚠️ O token vai no **corpo** de `questionarioAbrir`/`questionarioResponder` — nunca
    num GET com o token na URL da API (telemetria). `noindex` via `Meta` + `X-Robots-Tag` em
    `/questionario/*` no `Caddyfile`.
  - Depois da candidatura pública, "Avisar também pelo WhatsApp" ficou **em destaque**
    (`mat-flat-button` + frase pedindo para mandar mensagem): o adotante escrever primeiro diminui
    o risco de o WhatsApp da ONG ser marcado como spam ao mandar o link depois.
- **Fotos de animal**: `AnimalFotosComponent` gerencia a galeria — upload múltiplo (via
  `UploadImagensComponent`, componente reutilizável de dropzone), marcar principal, excluir.
  Embutido na aba Fotos da ficha do animal (único lugar). Ver seção "Foto" abaixo.
- **Vacinas** (`/admin/vacinas`): lista paginada (filtros por animal/nome e **próxima dose de/até**,
  datepickers que alimentam `proximaDoseDe`/`proximaDoseAte`) + form de registrar/editar,
  seguindo o mesmo padrão de `animais`/`adocoes`. O form de criação aceita `?animalId=` (query param
  → input, via `withComponentInputBinding`) para pré-selecionar o animal — é como a aba Vacinas da
  ficha do animal abre a tela — e também `?nome=`/`?veterinario=` (ação **"Reaplicar"** nas linhas
  de vacina da ficha e da lista: pré-preenche a vacina anterior e sugere hoje como data de
  aplicação). **Retorno por origem**: todo link de vacina/candidatura saindo da ficha leva
  `?origem=ficha` — salvar/excluir/cancelar volta para a ficha do animal (aba certa) em vez da
  lista; sem o param, o form volta para a lista como sempre (`linkVoltar()`/`queryParamsVoltar()`
  nos forms de vacina e adoção). **Visual:** modelo `.formulario__*` (sem design próprio no
  Figma) — link de volta "Ficha de {animal}" (ou "Animais cadastrados"), seções Vacina / Datas /
  Observações, resumo "Confira os N campos destacados", campos travados com "Salvando..." e, na
  edição, "Excluir" com contorno de perigo (à esquerda no desktop, por último no celular; diálogo com
  `pergunta`/`rodape`). A próxima dose não pode ser antes da aplicação (validador compartilhado
  `naoAntesDoCampo` em `core/forms/validadores.ts` — só no front; o backend não tem essa regra).
  O animal só é selecionável na criação — `VacinaUpdateDto` não tem `animalId`, então o campo fica
  desabilitado na edição (com a dica "O animal não muda na edição."; depois de um erro o form
  volta habilitado mas o animal continua travado — `liberarForm`).
  **Datepicker em pt-BR:** as rotas `/admin` e `/styleguide` usam `provideDataBr()`
  (`core/forms/data-br.adapter.ts`) no lugar do `provideNativeDateAdapter()` — o adapter nativo
  seguia o `LOCALE_ID` (en-US): exibia "10/18/2026" e recusava "18/10/2026" digitado. Agora exibe
  e lê "dd/mm/aaaa" (31/02 é recusado) e o calendário sai em português. Todo datepicker novo herda
  isso — não volte a usar `provideNativeDateAdapter()`.
  ⚠️ O backend usa `DateOnly` para essas datas (coluna `DATE` no Postgres) — o form **não** pode
  mandar `Date.toISOString()` (inclui hora/fuso, o `DateOnly` rejeita com 400). `VacinaFormComponent`
  tem helpers privados `paraDataIso` (Date → `"yyyy-MM-dd"`) e `deDataIso` (`"yyyy-MM-dd"` → Date
  local, evitando o shift de fuso de `new Date(string)`) — reaproveite esse padrão em qualquer campo
  de data novo.
- **Auth**: `AuthService` (token em `localStorage`, signals, decodifica JWT — inclusive a claim
  `perfil` → `ehAdmin()`), `authInterceptor`, `errorInterceptor` (401 → logout + `/login`, **exceto** o 401 do próprio
  `/usuario/login` — senha errada não é sessão expirada), `authGuard` (logado?) e `adminGuard`
  (perfil Admin? — protege `/admin/usuarios/**` e `/admin/auditoria`).
- **Login** (`/login`, `LoginComponent`, design do Figma "Login · Padrão/Erro/Carregando"):
  etiqueta de canil de 420px (largura útil no celular) com a marca da ONG (o título "Área da equipe" ficou só para leitor de tela, `sr-only`), Email/Senha com rótulo acima (`.campo`, 50px), "Entrar" `.botao-cta` na largura toda e a
  dica "Esqueceu a senha? Fale com um administrador da ONG." (não existe auto-cadastro nem "esqueci
  a senha" — o reset é do Admin). Erro na faixa vermelho-clara (`--cor-perigo-escura` sobre
  `--cor-perigo-bg`); enquanto entra, campos desabilitados e "Entrando..." com spinner. Embaixo,
  "← Voltar para o site".
- **Página 404** — visual do Figma "Página 404": etiqueta rosa inclinada (−5°) com "404" em
  cartaz (Bebas; título "Página não encontrada" também), presa por um barbante ondulado (`public/etiqueta/barbante-ondulado.svg` como máscara),
  "Ver animais para adoção" (principal) e "Ir para o início". **Não** pode mencionar login nem
  área restrita (ver abaixo).
- **Página 404 (`NaoEncontradoComponent`, `features/nao-encontrado/`)**: rota `**` (URL
  desconhecida) **e** destino dos guards quando falta acesso — por segurança, quem não tem acesso
  vê "Página não encontrada" em vez de "sem acesso", sem saber que a área existe. Os guards usam
  `paginaNaoEncontrada(router)` (`core/auth/nao-encontrado.util.ts`: `RedirectCommand` com
  `skipLocationChange`, a URL digitada continua na barra). Visitante sem sessão em `/admin/**` →
  404; funcionário com token **expirado** neste navegador (`AuthService.sessaoExpirada`) → login
  com `returnUrl`; Comum em rota Admin → 404. Funcionário entra pelo botão "Entrar" do cabeçalho.
  ⚠️ URL inválida e área restrita precisam continuar com a **mesma** resposta — não volte o `**`
  para `redirectTo: `.
- Client gerado em `src/app/core/api/` (services por controller — inclusive `ConfiguracaoService` —
  + models + enums + envelopes).

---

## Sistema de design

Identidade própria — **não** é o Material Design padrão nem a paleta genérica de ONG (laranja +
verde-água). Racional completo do redesign (jul/2026): partiu de um objetivo explícito de fugir do
"tom de site gerado por IA" (Material puro, Roboto, gradiente + emoji no hero, paleta
laranja-acolhedor/teal-confiança). A direção escolhida ancora a identidade num objeto real do mundo
da adoção: a **etiqueta de canil** (a plaquinha de papel kraft amarrada com barbante na jaula, com
nome/idade do animal). Todo o site é **mobile-first** (ver `_base.scss`/`_tokens.scss`, breakpoints
`min-width` a partir do layout mobile) — qualquer peça nova do design system precisa funcionar em
telas pequenas antes de ganhar variantes de desktop.

### Paleta (`_tokens.scss`)

Os valores do `_tokens.scss` são a paleta **Patas** do design do Figma "Home lúdica" (dez/2026):
verde-floresta + amarelo sobre creme. É a única do site — não há troca de paleta.

| Token | Hex | Papel |
|---|---|---|
| `--cor-primaria` | `#267349` | destaque (links, ícones, estados ativos) — 5,1:1 sobre o creme |
| `--cor-primaria-escura` | `#20503a` | fundo do botão do Material (texto claro 9,2:1); rodapé do site |
| `--cor-primaria-clara` | `#dce9d9` | item ativo do menu, áreas de destaque |
| `--cor-secundaria` | `#20503a` | CTA principal |
| `--cor-realce` | `#ffd371` | amarelo: faixa de fatos, selo do hero, "Voltar ao início" (texto 10:1) |
| `--cor-sucesso` | `#5b7a4f` | musgo — disponibilidade/sucesso |
| `--cor-fundo` | `#f7f0de` | creme — fundo da página |
| `--cor-superficie` | `#fffcf1` | papel — fundo de cards |
| `--cor-superficie-alt` | `#eee5cc` | kraft — seções alternadas |
| `--cor-borda` | `#e5dcc4` | bordas e divisores |
| `--cor-texto` | `#182e22` | texto — não preto puro |
| `--cor-texto-suave` | `#4d5f53` | ≥ 5,4:1 em todos os fundos |

Cada cor tem variantes `-escura`/`-clara` já existentes nos tokens; estados (`--cor-alerta`,
`--cor-perigo`, `--cor-info`) seguem a mesma lógica de nomes. **Nunca** hard-code hex em componentes
— sempre `var(--cor-*)`; se faltar um tom, adicione o token em `_tokens.scss` primeiro.

O tema do Angular Material (`styles.scss`): o `mat.theme(...)` gera as variáveis `--mat-sys-*`
(base `mat.$rose-palette`) e, num bloco `html` **logo depois**, essas variáveis são reapontadas
para os tokens (`--mat-sys-primary: var(--cor-primaria-escura)`, superfícies → `--cor-superficie*`,
etc.). Resultado: botões, campos, abas e checkboxes batem exatamente com o design — mudar um
token muda o Material junto. O primário usa o tom **escuro** porque é fundo de botão com texto
claro.
⚠️ As sobrescritas ficam num bloco **separado** do `@include mat.theme`: dentro do mesmo bloco, o
Sass dispara o aviso de depreciação "mixed-decls" (430 avisos no build).

### Tipografia (carregada no `index.html` via Google Fonts)

- **`--fonte-cartaz` (Bebas Neue, sempre em caixa alta):** só no **site público** — título do
  hero, títulos de seção e de página (`/adotar`, 404) e faixa de fatos.
- **`--fonte-serifa` (Playfair Display 700):** só no **site público** — marca no cabeçalho/rodapé,
  nome do animal (card, ficha do carrossel, modal, página).
- **`--fonte-display` (Fredoka):** fica para o **painel** — números grandes (stat-tile), títulos
  das fichas e do login. Usar **com moderação** — nunca em texto corrido.
- **`--fonte-base` / `--fonte-titulo` (Nunito Sans):** fonte de trabalho de todo o site — parágrafos e
  `h1`-`h6` padrão (`_base.scss`), inclusive no `/admin`. As fontes de cartaz/serifa são aplicadas
  **na página**, não no `--fonte-titulo`, para não chegarem às telas densas do `/admin`.
- **`--fonte-mono` (Space Mono):** dado "carimbado" pontual — hoje só na lista de auditoria. **Não**
  usar em texto corrido nem em blocos maiores — é um destaque curto, não uma fonte de leitura.

### Padrões de tela: classes globais (`_padroes.scss`)

A estrutura que toda lista/formulário do painel repetia (copiada com outro prefixo BEM) virou
classes globais em `src/styles/_padroes.scss` (importado em `styles.scss`). **Use-as no template em
vez de recriar o CSS no componente** — o SCSS do componente fica só com o que é da tela (colunas,
miniaturas, grids próprios).

| Classe | Uso |
|---|---|
| `.pagina` (+ `--larga` 1200 / `--media` 720 / `--estreita` 560; padrão 1100px) | container centralizado da página |
| `.pagina-cabecalho` (+ `--voltar` p/ formulário com botão voltar) | h1 + subtítulo + ação principal |
| `.instrucao-toque` | "Toque em um ... para ver a ficha" — opcional; as listas e formulários do painel **não** têm mais texto de ajuda (instrução de toque, subtítulo do formulário, dicas sob os campos — removidos a pedido, dez/2026) |
| `.card-conteudo` (+ `--form`) | padding do `mat-card` da lista / do formulário |
| `.filtros` + `.filtros__principal` (campo de busca, cresce) + `.filtros-toggle` | barra de filtros; largura dos campos via `--filtro-largura` (padrão 220px) |
| `.tabela-wrapper` / `.tabela-clicavel` (no `<table mat-table>`) | rolagem horizontal / linha inteira clicável (a `<tr>` só leva o `(click)`) |
| `.mensagem-erro` (com `role="alert"`) / `.estado-vazio` | erro ao carregar/salvar / lista sem resultados |
| `.form-coluna` / `.form-grade` (+ `__inteiro`) / `.form-acoes` (+ `__excluir`) | campos empilhados / 2 colunas ≥ 600px / barra Cancelar-Salvar |
| **Figma:** `.campo` + `.campo__rotulo` (+ `--ativo`) | campo com **rótulo acima** (`mat-form-field` sem `mat-label`, caixa de papel 44px, cantos 12px; `subscriptSizing="dynamic"` em filtros); `--ativo` = filtro em uso na cor de destaque |
| **Figma:** `.lista` + `table.lista-tabela` (+ `__linha--inativa`, `__seta`) + `button.lista-ordenar` (+ `--ativa`) + `.lista-vazia` + `.lista-resumo` | cartão da lista com tabela de cabeçalho kraft, ordenação com `swap_vert`/seta e `aria-sort`, linha clicável de 60px, inativa esmaecida, estado vazio e resumo dos filtros — com `app-paginacao` no rodapé |
| **Figma:** `.ficha-id` (+ `__foto`/`__foto-vazia`/`__nome` + `--coluna`/`__selos-status`/`__meta`/`__cuidados`/`__acoes` + `--empilhadas`; tamanhos por `--ficha-id-foto`/`--ficha-id-acoes`/`--ficha-id-nome`) e `.ficha-aviso` (+ `--alerta`/`--sucesso`) | etiqueta de identidade das fichas (com `.etiqueta .etiqueta--lateral`) e a faixa de próximo passo/alerta |
| **Figma:** `.formulario__sucesso` | confirmação verde no topo de um cartão de formulário ("Dados salvos.") |
| **Figma:** `.opcoes-cartao--lado-a-lado` | duas opções em cartões lado a lado também no celular (título de 14px, rádio com área de toque menor) — ex.: perfil Comum/Administrador |
| **Figma:** `.dialogo` (painel `dialogo-painel`: `.dialogo__topo`/`__titulo`/`__fechar`, `mat-dialog-content.dialogo__corpo`, `mat-dialog-actions.dialogo__acoes`, `form.dialogo__form`, `__destaque`/`__texto-suave`/`__icone-alerta`/`__itens`/`__aviso-perigo`/`__acao-isolada`) e `.opcoes-cartao` (+ `__opcao`/`--selecionada`/`__titulo`/`__descricao`) | **todo diálogo** do painel (Figma "Alterar status", "Ficha do funcionário", "Resetar senha", "Excluir animal"): o componente chama `dialogRef.addPanelClass('dialogo-painel')` no construtor — **não** via `MAT_DIALOG_DEFAULT_OPTIONS` no `app.config` (puxaria o código do diálogo para o bundle inicial e estoura o orçamento de 750 kB). 440px no desktop (`dialogo-painel--largo`: 600px, para diálogo com mais conteúdo — ex.: cadastro de pergunta com prévia); no celular quase tela cheia, ações empilhadas com a principal em cima. Não passe `width` no `dialog.open`. Cartões de escolha com rádio (ex.: novo status da adoção) |
| **Figma:** `.formulario` (+ `__cabecalho`/`__titulo`/`__subtitulo`, `form.formulario__cartao`, `__secao` + `__secao-titulo`/`__numero`, `__obrigatorios`/`__nota`, `__campos` (1 → 2 colunas) + `__inteiro`, `__erros`, `__aviso`, `__acoes` + `__principal`), `.campo__obrigatorio` e `.opcoes-caixa` | **todo formulário** do painel (modelo do Figma "Cadastrar animal"): cartão com seções numeradas, campos `.campo` (erro na cor de perigo, dica/erro alinhados ao campo, desabilitado em kraft), resumo da validação, ações com Cancelar `.botao-neutro` (empilhadas no celular, principal em cima) e Sim/Não em caixas |
| **Figma:** `.ficha-voltar`, `.ficha-abas` (+ `__aba`/`__aba--ativa`/`__alerta`), `.ficha-painel` (+ `__cabecalho`/`__titulo`/`__subtitulo`/`__vazio`), `.ficha-registros` (+ `__topo`/`__titulo`/`__dados`), `.dado` (+ `__rotulo`/`__valor`), `.selos-cuidado` | a **ficha** do modelo "Ficha do animal": link de volta, abas próprias (2 por linha no celular), cartão da aba, linhas de registro (vacina, candidatura), rótulo + valor e pílulas de cuidado (também na modal pública) |
| **Figma:** `.lista-cabecalho` (+ `__titulo`/`__dica`/`__acao`), `.lista-filtros` (+ `--simples`, `__busca`, `__rotulo-desktop`, `__abrir` + `--ativo`, `__limpar`; colunas no desktop por `--lista-filtros-colunas`), `.lista-conteudo` (+ `__erro`, `__paginacao`), `.lista-principal` (+ `__texto`/`__nome`/`__extra`), `.lista-miniatura` (+ `--vazia`), `.lista-tabela--leitura`, `.lista-tabela__truncado`, `.lista-tabela__linha-vazia`, `.lista-cartao` (+ `--sem-foto`, `--inativo`, `__texto`/`__topo`/`__lateral`/`__meta`/`__selos`), `.lista-cartao-vazio` | a **página de lista inteira** do modelo "Animais cadastrados": cabeçalho, filtros (no celular busca + "Filtros (N)"), célula principal, cartões do celular. A ordenação usa `OrdenacaoLista` (`core/listas/ordenacao-lista.ts`: coluna, direção, ícone e `aria-sort`) |

- **Ajuste por tela sem duplicar:** estilos de componente têm especificidade maior que os globais
  (atributo do encapsulamento), então uma regra local sempre vence — ex.: `AnimalListaComponent`
  usa `class="filtros animal-lista__filtros"` e redefine só o grid; a auditoria só seta
  `--filtro-largura: 190px`.
- Spinner dentro de botão (`<mat-progress-spinner diameter="20">`) já sai centralizado e na cor do
  texto por uma regra global em `_base.scss` — não repita no componente.
- Os estados vazios das **fichas** (dentro de abas, alinhados à esquerda, mais compactos) ficaram
  locais de propósito — não são o `.estado-vazio` das listas.
- Catalogado em `/styleguide` → "Padrões de tela". Ao criar um padrão novo que se repete em 2+
  telas, adicione aqui e lá (mesma regra dos componentes compartilhados).

### Botão de chamada principal: `.botao-cta` (`_base.scss`)

Para a ação mais importante de uma página pública (hoje: "Quero adotar" no hero da home), num
`mat-flat-button`: cor do CTA (`--cor-secundaria`), 52px de altura, texto 16px ExtraBold, como no
Figma. **No máximo um por tela** — o resto usa os botões normais (a ação secundária do hero virou
link de texto para não competir). Catalogado em `/styleguide` → Botões.

Botões de contorno extras (`_base.scss`): **`.botao-perigo-contorno`** (excluir ao lado de
Cancelar/Salvar numa edição) e **`.botao-neutro`** (contorno barbante, o "Cancelar" dos diálogos).

**Todos os botões** (regra no `html` em `_base.scss`, via variáveis `--mdc-*-button-*` que o
Material lê com valor de reserva): cantos de 12px (`--raio-md`, não pílula), texto ExtraBold
(800; botão de texto 700) e o de contorno (`mat-stroked-button`) com borda de 1,4px na cor de
destaque — tudo do design do Figma.

### Link de ação: `.link-acao` (`_base.scss`)

Texto sublinhado ExtraBold 14px com a seta ↗ — `<a class="link-acao">Ver animais<mat-icon
aria-hidden="true">north_east</mat-icon></a>` ("Conheça Amora", "Ver animais" no design). Cor
`--cor-link`: o verde-floresta (`#20503a`). É texto corrido (`display: inline`, não
flex): em card estreito o rótulo quebra linha e a seta acompanha a última palavra. ⚠️ O
`<mat-icon>` vai **colado** no texto — um espaço antes dele sairia sublinhado (o afastamento é a
margem do ícone).

### Área de toque: `.alvo-toque` (`_base.scss`)

Link/botão pequeno e sozinho (não dentro de parágrafo) ganha área de toque de no mínimo 44 × 44px
(WCAG 2.5.5) **sem mudar o visual** — um `::after` invisível e centralizado. Em uso: "Próximo" do
carrossel do hero, setas do `app-carrossel`, "Painel da equipe" e "Voltar
ao início". ⚠️ Não use em elemento que já desenha algo no próprio `::after`. As pílulas de filtro
têm 44px de altura de verdade.

### Ícones: Material Symbols Outlined (só os usados)

O `<mat-icon>` usa a fonte **Material Symbols Outlined** com traço fino (peso 300), como no Figma
(`MatIconRegistry.setDefaultFontSetClass('material-symbols-outlined')` em `app.config.ts`). O
`index.html` baixa **só os ícones usados** (`icon_names=` no link do Google Fonts, ~9 KB contra
125 KB da Material Icons antiga e 342 KB da fonte inteira). ⚠️ **Ícone novo no código → acrescente
o nome em `icon_names=`, em ordem alfabética**: fora da lista ele aparece como **texto** ("pets"
escrito). O `npm run build` roda `scripts/verificar-icones.mjs` antes (`prebuild`) e **falha** se
algum ícone usado não estiver na lista (`npm run icones` roda só a checagem). O script enxerga
texto de `<mat-icon>` (no `.html` **e** nos `template:` inline dos `.ts`), literais-resultado dentro de `{{ }}` num `<mat-icon>` (o que vem logo após `{{`, `?`, `:` ou `||` — não argumentos de função nem comparações; ícone devolvido por uma função vai numa constante `ICONE_*`), `icone="..."`/`[icone]`, o
valor de `icone: '...'` (só o valor — não os outros campos da mesma linha) e constantes `ICONE*`/`ICONES*` em `.ts`. Ele também lista os nomes que estão no
`icon_names` mas não aparecem mais no código ("podem sair") — tire-os para a fonte não crescer à toa.

### Carrossel: `app-carrossel` (`shared/components/carrossel/`)

O `app-carrossel` tem `variante="destaque"` (indicadores numa pílula sobre a imagem, no canto
inferior direito — centralizada com `--carrossel-indicadores-esquerda: 0` +
`--carrossel-indicadores-direita: 0`, como na galeria da modal do animal; corta só na horizontal —
o que sobra para baixo do slide, como a etiqueta pendurada do hero, aparece) para carrossel de
página inteira, e o arredondamento é ajustável por `--carrossel-raio`. `[setas]="false"` esconde as setas (o hero da home navega pelos
indicadores, swipe e autoplay). **Arrasto:** com o dedo ou o mouse a trilha acompanha o movimento
(soltar após 40px troca — medido no ponteiro; o mesmo **peso** das fichas da home: a trilha anda 70% do ponteiro no começo, com resistência até 40% da largura, e vem um pouco atrás dele via `requestAnimationFrame` — sem o atraso com `prefers-reduced-motion`; nas pontas pesa ainda mais) e o clique que fecha um arrasto é engolido
na fase de captura — o slide clicável do hero não abre a modal sem querer.
`[dicaArrastar]="true"` (hero da home): ao aparecer na tela, a trilha dá uma "espiada" de 44px para
o lado e volta, mostrando a borda do próximo slide — uma vez, só se ninguém mexeu ainda e nunca com
`prefers-reduced-motion`. Por isso as fotos do hero **não** usam `loading="lazy"` (o carrossel já
só monta o atual e os vizinhos; o vizinho precisa estar carregado) — vizinhos com
`fetchpriority="low"`. O autoplay desliga sozinho com `prefers-reduced-motion`. Setas
são botões de papel de 36px com borda e chevron do Material Symbols (sem sombra, mesma linguagem
do botão de menu do cabeçalho); pontos redondos de 6px, o ativo de 8px na cor de destaque.

### Assinatura: `.etiqueta` (`_base.scss`)

Classe utilitária global que aplica o padrão "cartão de identidade", com o desenho do Figma:
**cantos de cima cortados em diagonal**, contorno fino, **furo com aro** e, opcionalmente, divisor
pontilhado (`.etiqueta__separador`). O formato é desenhado por dois pseudo-elementos atrás do
conteúdo, com `clip-path` (`::before` = contorno, `::after` = papel + furo via `radial-gradient`),
por isso:
- **o componente não define fundo, borda, arredondamento nem sombra** — a etiqueta desenha tudo, e
  num `mat-card` ela zera o fundo/borda/cantos do Material (variáveis `--mdc-*-card-*`) e devolve
  a margem de 1px do `::after` (o `mat-card` usa o próprio `::after` com `top: 0; width: 100%`, e
  os estilos dele entram depois dos globais — sem a regra `.mat-mdc-card.etiqueta::after` o papel
  cobria o contorno);
- sombra é `filter: drop-shadow` (segue o recorte; `box-shadow` sairia retangular);
- ajuste fino por variáveis: `--etiqueta-fundo`, `--etiqueta-contorno`, `--etiqueta-aro`,
  `--etiqueta-furo-x/y`, `--etiqueta-canto-lateral` (tokens base `--etiqueta-*` em `_tokens.scss`).

Variantes: `--lateral` (só o canto esquerdo cortado, furo à esquerda), `--pendurada` (inclinada
−3°, com sombra e sem contorno — a etiqueta sobre a foto do hero; o design do Figma de out/2026
trouxe a inclinação de volta, a v1 tinha sido endireitada por feedback de produto), `--destaque`
(contorno na cor de destaque), `--tom-1/2/3` (fundos alternados `--cor-cartao-1/2/3`). Foto no topo da etiqueta (card de
animal): classe **`.etiqueta__midia`** nela — recebe o mesmo recorte e um buraco no lugar do furo.
**Só etiqueta clicável** (`a`, `button`, `role="button"`) levanta no hover/foco.

Aplicada nas fichas do admin (animal, adoção, funcionário), no login, na 404 e na modal/página do
animal (não use junto com `.hover-elevar` — as duas brigariam pelo `transform`). A home e o card do
mural **não** usam mais etiqueta desde o design "Home lúdica" (dez/2026) — as variantes
`--pendurada`/`--destaque`/`--tom-N` ficam no catálogo para quem precisar. Use `.etiqueta` em qualquer novo "cartão de identidade" **antes** de recorrer a um
`mat-card` genérico. Catalogada em `/styleguide` → seção "Assinatura: etiqueta de canil".

⚠️ Ao criar ou alterar um token de cor/tipografia ou um padrão visual reutilizável como este, **sempre
atualize `/styleguide` na mesma tarefa** (regra já existente na seção "Convenções" abaixo) — é o
catálogo vivo, não pode divergir do que está realmente em produção.

---

## Como rodar e conectar na API

A API roda localmente em:
- **HTTP:** `http://localhost:5049`
- **HTTPS:** `https://localhost:7120`

O CORS do backend já libera a origem `http://localhost:4200` (porta padrão do `ng serve`).
Se mudar a porta do Angular, ajuste `Cors:AllowedOrigins` no `appsettings.json` da API.

O **`proxy.conf.json` já está configurado** (e referenciado em `angular.json → serve`) apontando
para a porta **HTTPS**:

```json
// proxy.conf.json
{
  "/api": { "target": "https://localhost:7120", "secure": false, "changeOrigin": true },
  "/uploads": { "target": "https://localhost:7120", "secure": false, "changeOrigin": true }
}
```

⚠️ **`/uploads` também precisa estar no proxy.** As fotos de animal são servidas como arquivo
estático pelo backend (`GET /uploads/animais/{arquivo}`, fora do prefixo `/api`) — sem essa entrada
o `ng serve` não encaminha essas requisições e as imagens quebram em dev (o upload em si funciona,
só a exibição falha). Ver "Upload de fotos" abaixo.

⚠️ **Não aponte o proxy para a porta HTTP (5049).** O backend tem `UseHttpsRedirection()` ligado,
então toda chamada em HTTP volta como `307` para a porta HTTPS. O dev-server não segue esse
redirect internamente — ele repassa a resposta ao navegador, que refaz a requisição direto na porta
7120 (troca real de origem). Nessa segunda volta o navegador **descarta o header `Authorization`**
por ser um redirect cross-origin, então toda chamada autenticada (tudo exceto login/registro) falha
com 401 mesmo com um token válido, e o `errorInterceptor` derruba a sessão. `"secure": false` no
proxy existe justamente para aceitar o certificado de dev autoassinado da porta 7120.

`apiUrl` está definido em `src/environments/environment.ts` (`''` em dev → caminhos relativos passam
pelo proxy) e `environment.production.ts` (**também `''`**: em produção o Caddy serve o site e
repassa `/api`/`/uploads` para a API no mesmo endereço — só preencha se a API for para outro
domínio, e aí libere a origem no CORS da API). O valor é injetado nos services
gerados via o token `BASE_PATH` em `app.config.ts`:

```ts
{ provide: BASE_PATH, useValue: environment.apiUrl }
```

### Publicação (Docker + Caddy)

`Dockerfile` (Node 22 compila → imagem `caddy:2-alpine` com o `dist`) e `Caddyfile` (fallback do
SPA, `/api` e `/uploads` → API, cache de 1 ano só para arquivos com hash, cabeçalhos de
segurança, e os robôs de prévia de link → `/api/compartilhar/...`). Sobe pelo
`docker-compose.prod.yml` da raiz — passo a passo em `../PUBLICACAO.md`.
- ⚠️ **CSP com `script-src 'self'`**: nenhum script inline (nem `onclick="..."` em HTML estático,
  nem `<script>` no `index.html`). Por isso o build de produção tem `inlineCritical: false` no
  `angular.json` — o CSS crítico do Angular usa `onload="this.media='all'"`, que a CSP bloquearia
  (site sem estilo). Fonte/imagem de um domínio novo também precisa entrar na CSP do `Caddyfile`
  (hoje: fontes do Google; imagens só do próprio site, `data:` e `blob:`).
- O `package-lock.json` precisa estar completo para o `npm ci` do Linux: depois de mexer em
  dependências, confira com o build da imagem (já faltaram os binários do esbuild do vite).

### Comandos

```bash
npm start        # ng serve (http://localhost:4200)
npm run build    # build de produção
npm run api      # baixa o swagger.json da API + regenera o client (precisa da API rodando)
```

---

## Geração do client (openapi-generator)

Os **models e services da API são gerados**, não escritos à mão.

- Ferramenta: `@openapitools/openapi-generator-cli` (gerador `typescript-angular`).
  Versão do generator fixada em `openapitools.json`. Requer **Java**.
- Scripts (`package.json`):
  - `npm run api:spec` — baixa `swagger.json` de `http://localhost:5049/swagger/v1/swagger.json`
    (`scripts/fetch-spec.mjs`; a **API precisa estar rodando**: `dotnet run` no projeto backend).
  - `npm run api:gen` — gera o client em `src/app/core/api/`.
  - `npm run api` — faz os dois em sequência.
- Saída em `src/app/core/api/`: services (`AnimalService`, `AdocaoService`, `FotoService`,
  `UsuarioService`, `VacinaService`, todos `providedIn: 'root'`), models/DTOs, enums (string) e
  envelopes `ApiResponseOf*` / `ResultadoPaginadoOf*`.
- **Convenções da geração** (flags em `api:gen`): `stringEnums`, `useSingleRequestParameter=true`
  (métodos recebem um objeto de params, ex.: `animalListar({ pagina, especie, ... })`),
  `withInterfaces=true`, `providedInRoot=true`, `fileNaming=kebab-case`.
- **Nomes dos métodos** = `{tag}{Operacao}` em camelCase: `animalListar`, `animalListarDisponiveis`,
  `animalObterPorId`, `animalCriar`, `animalAtualizar`, `animalExcluir` (idem outras entidades).
- **Regenerar sempre que o backend mudar.** Não editar arquivos em `core/api/` à mão.

> ⚠️ Isto **supera** o padrão antigo de "service hand-written que desembrulha o `ApiResponse`".
> Hoje os services gerados retornam o **envelope**; o desembrulho é feito **inline** no consumidor
> (`.pipe(map(r => r.dados))`) — ver "Convenções".

---

## Contrato da API (essencial)

### Envelope de resposta — TODA resposta vem embrulhada

JSON em **camelCase**. Enums vêm como **string** (ex: `"Cachorro"`, não `0`). Datas em ISO 8601.
Forma conceitual abaixo; no código os tipos são **gerados** como `ApiResponseOf<X>` (ex.:
`ApiResponseOfAnimalRespostaDto`).

```ts
export interface ApiResponse<T> {
  sucesso: boolean;
  mensagem: string;
  dados: T;          // null em respostas de erro
}
```

### Listagens são paginadas (envelopadas dentro de ApiResponse)

```ts
export interface ResultadoPaginado<T> {
  itens: T[];
  pagina: number;
  tamanhoPagina: number;
  totalItens: number;
  totalPaginas: number;
  temPaginaAnterior: boolean;
  temProximaPagina: boolean;
}
```

Query string de listagem (todos os `GET` de lista):
`?pagina=1&tamanhoPagina=20&ordenarPor=nome&descendente=false` + filtros da entidade.
`tamanhoPagina` é limitado a **100**. `ordenarPor` só aceita campos da whitelist (ver tabela de cada entidade).

### Erros

- **400** (validação ou regra de negócio), **401** (login inválido / token ausente/expirado),
  **404** (não encontrado), **500** (erro interno). Todos no formato `ApiResponse` com `sucesso:false`
  e `mensagem` legível → **exiba `erro.error.mensagem`** ao usuário.

---

## Autenticação (JWT Bearer)

⚠️ **Login é exclusivo dos funcionários da ONG** (área `/admin`). Quem quer adotar **não loga** —
preenche um formulário público de contato (nome/email/telefone) direto na página do animal, que
vira um registro em `adotantes` (tabela separada de `usuarios`, sem senha). Ver seção "Adotante ×
Usuário" abaixo antes de mexer em telas de adoção.

Não há refresh token ainda. Token expira em ~60 min (dev: 120 min), **sem tolerância** (ClockSkew = 0).

**Fluxo:**
1. `POST /api/usuario/login` com `{ email, senha }` → `dados: { token }`.
2. Guardar o token (ex: `localStorage`), decodificar `exp`/`sub`/`email`/`given_name` se precisar.
3. **Interceptor** adiciona `Authorization: Bearer {token}` em toda requisição, **exceto `/login`**
   (é a única forma de obter um token, não faz sentido exigir um).
4. **Guard** protege rotas privadas: token expirado → `/login`; sem sessão nenhuma → página 404
   (não revela que o `/admin` existe — ver "Página 404" em "O que já existe").
5. **Interceptor de erro**: ao receber **401**, limpar token e mandar para `/login`.

Claims no token: `sub` (id do usuário), `email`, `given_name` (nome), `perfil` (`"Admin"` |
`"Comum"` — nome estável para o front; o backend também emite o claim de role padrão do ASP.NET,
mas **decodifique sempre `perfil`**) e `jti`. Tokens emitidos antes da Fase 14 não têm `perfil` —
o `AuthService` os trata como `Comum` (a pessoa precisa relogar para o perfil valer).

Implementado em `core/auth/`: o token é guardado em `localStorage` na chave **`onganimais.token`**
e exposto via signals (`AuthService.usuario()` / `autenticado()`). O login chama o `UsuarioService`
**gerado** (`usuarioLogin`); `usuarioRegistrar` (cadastrar novo funcionário) é usado só de dentro do
`/admin`, por um funcionário já logado — **não existe mais tela pública de auto-cadastro**. O
`authInterceptor` adiciona o header (o `Configuration` do client gerado **não** injeta o Bearer —
quem injeta é o interceptor):

```ts
// core/auth/auth.interceptor.ts
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token;
  const publico = req.url.includes('/usuario/login');
  if (token && !publico) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }
  return next(req);
};
```

⚠️ Se algum dia adicionar outra rota pública que também precise de token opcional (como
`POST /api/adocao`, que é `[AllowAnonymous]` mas aceita o header sem problema), **não** a adicione
à lista de exclusão do interceptor só porque é pública — só exclua rotas que o **backend rejeitaria**
ao receber um token (hoje, só `/login`). Foi exatamente esse erro (excluir `/registrar` da lista,
uma decisão que fazia sentido quando ele era público) que quebrou o cadastro de funcionário quando
o endpoint passou a exigir `[Authorize]`.

---

## Endpoints por entidade

Legenda: 🔓 público (`AllowAnonymous`) · 🔒 exige Bearer token.
Listas marcadas **(paginado)** retornam `ResultadoPaginado<T>`; as demais retornam `T` ou `T[]`.

### Usuário (funcionário) — `/api/usuario`
Legenda extra: 🔑 = exige perfil **Admin** (Comum recebe **404** "Recurso não encontrado." — o backend mascara o 403 para não revelar o
recurso; esconda a UI em vez de tratar a mensagem).

| Verbo | Rota | Auth | Body | Retorno (`dados`) |
|---|---|---|---|---|
| POST | `/login` | 🔓 | `{ email, senha }` | `{ token }` (200) |
| POST | `/registrar` | 🔑 | `{ nome, email, senha, perfil }` | `Usuario` (201) — cadastra outro funcionário |
| GET | `` | 🔑 | — (query: `busca`, `ativo`) | `ResultadoPaginado<Usuario>` |
| GET | `/{id}` | 🔑 | — | `Usuario` / 404 |
| PUT | `/{id}` | 🔑 | `{ nome, email, perfil, ativo }` | `Usuario` |
| PUT | `/{id}/senha` | 🔑 | `{ novaSenha }` | `true` — reset de senha (não exige a atual) |
| DELETE | `/{id}` | 🔑 | — | `true` |
| GET | `/me` | 🔒 | — | `Usuario` — autoatendimento, sem `{id}` |
| PUT | `/me` | 🔒 | `{ nome, email }` | `Usuario` — autoatendimento (sem `perfil`/`ativo` de propósito) |
| PUT | `/me/senha` | 🔒 | `{ senhaAtual, novaSenha }` | `true` — autoatendimento, sem `{id}` |

Ordenar por: `nome`, `email`, `dataCriacao`. `perfil` é o enum `PerfilUsuario` (`Admin`/`Comum` —
rótulos em `PERFIS_USUARIO`/`ROTULO_PERFIL_USUARIO` de `rotulos.ts`). `ativo = false` bloqueia o
login (mensagem "Usuário inativo"), sem excluir a conta — é a forma de tirar o acesso de alguém sem
apagar o histórico. O front impede (e o backend também recusa, com 400) o funcionário logado de excluir/desativar/rebaixar a própria
conta (ver `UsuarioFichaDialogComponent`); o menu "Funcionários", o KPI do
dashboard e as rotas `/admin/usuarios/**` (via `adminGuard`) só existem para Admin.

**Ficha do funcionário em modal** (`UsuarioFichaDialogComponent`): a lista de funcionários segue o
padrão das listas de animais/adoções — **sem coluna de ícones**, a linha inteira é clicável — mas
abre uma **modal** (não uma página: funcionário tem poucos dados, sem abas) com cartão `.etiqueta`
(avatar com iniciais, nome, email, selos de perfil/situação, data de cadastro) e as ações
**Editar** e **Resetar senha**. **Edição in-place** (como a ficha do animal): "Editar" troca o
cartão pelos campos nome/email/perfil/ativo e as ações viram Excluir/Cancelar/Salvar — o PUT e o
DELETE saem da própria modal (não existe mais a rota `usuarios/:id/editar`; o
`UsuarioFormComponent` é **só cadastro**, `/admin/usuarios/novo` — design do Figma "Cadastrar
funcionário", no modelo `.formulario__*`: seções "Quem é" e "Acesso", perfil em cartões lado a lado
(`.opcoes-cartao--lado-a-lado`, Comum por padrão) e **Confirmar senha** (só da tela — validador
compartilhado `igualAoCampo('senha')`, o erro aparece no próprio campo; o backend recebe uma senha)). Na própria conta, perfil/ativo
ficam desabilitados e Excluir/Resetar senha indisponíveis. A modal abre com `disableClose` e trata
Esc/clique fora sozinha (não fecha durante a edição, para não perder o digitado), fechando sempre
com `UsuarioFichaDialogResultado` (`alterado` → a lista recarrega; `resetarSenha` → a lista abre
o diálogo de reset).

**Reset de senha por admin** (`PUT /{id}/senha`, Fase 18): a ação "Resetar senha" da ficha abre o `UsuarioResetSenhaDialogComponent` (nova senha +
confirmação; o diálogo devolve o dado e a lista chama `usuarioResetarSenha` — mesmo padrão do
`AdocaoStatusDialogComponent`). Não exige a senha atual — é o caminho para funcionário que esqueceu
a senha e não consegue logar; o backend audita como `SenhaResetada`. Desabilitado na própria conta
(o caminho é "Meu perfil", que exige a senha atual).

**Meu perfil** (`/admin/perfil`, `PerfilComponent`, design do Figma "Meu perfil"): etiqueta
`.ficha-id` com avatar quadrado (`app-avatar-iniciais [quadrado]`), nome, email, selos de
perfil/situação e "No painel desde"; dois cartões `.formulario__cartao` independentes (lado a
lado no desktop), cada um com o próprio botão, confirmação verde `.formulario__sucesso` ("Dados
salvos." / "Senha alterada." — some ao editar de novo) e campos travados enquanto salva. "Senha
atual incorreta." (mensagem do backend) vira erro **no próprio campo**; a "Senha atual" fica
`readonly` até o primeiro toque/foco (`senhaAtualLiberada`) — senão o navegador a preenchia
sozinho com uma senha salva antiga ou de outra conta; a confirmação usa o
validador compartilhado `igualAoCampo` (`core/forms/validadores.ts`). Autoatendimento do
funcionário logado — editar
nome/email (`usuarioObterMe`/`usuarioAtualizarMe`, endpoints `/me` que funcionam para qualquer
perfil — **não** use o `GET`/`PUT` por id, que é Admin-only) e trocar a própria senha
(`usuarioAlterarMinhaSenha`). Acessível tanto pelo sidenav do admin (item "Meu
perfil", junto dos demais módulos) quanto pelo menu do usuário no `app-header` (desktop e mobile).
⚠️ Editar nome/email aqui **não** atualiza o nome
exibido no cabeçalho até o próximo login (o nome vem do JWT decodificado, e não há refresh token) —
o snackbar de sucesso avisa disso. Se um form usa `.reset()` após um submit bem-sucedido e o form
tem `Validators.required`, use a referência da `FormGroupDirective` (`#xDirective="ngForm"` +
`@ViewChild`) e chame `.resetForm()` nela — `formGroup.reset()` sozinho não limpa a flag `submitted`
da diretiva, e os campos vazios reaparecem com erro de obrigatório (ver `PerfilComponent`).

### Animal — `/api/animal`
| Verbo | Rota | Auth | Body | Retorno |
|---|---|---|---|---|
| GET | `/disponiveis` | 🔓 | — | `Animal[]` (**não** paginado — vitrine pública) |
| POST | `` | 🔒 | `AnimalCreate` | `Animal` (201) |
| GET | `` | 🔒 | query (ver abaixo) | `ResultadoPaginado<Animal>` |
| GET | `/{id}` | 🔓 | — | `Animal` / 404 — página pública de detalhe |
| GET | `/{id}/vinculos` | 🔒 | — | `AnimalVinculos` (`adocoes`/`vacinas`/`fotos` + `possuiVinculos`) / 404 |
| PUT | `/{id}` | 🔒 | `AnimalUpdate` | `Animal` |
| DELETE | `/{id}?excluirVinculos=` | 🔒 | — | `true` / 400 se há vínculos e `excluirVinculos` não é `true` |

Filtros: `nome`, `especie`, `sexo`, `porte`, `status`, `castrado`, `ativo`. Ordenar por: `nome`, `especie`, `status`, `dataCadastro`.

`Animal` tem os booleanos de saúde `castrado`/`vermifugado` (Fase 14) — checkboxes no form do
admin e selos (pílula kraft com ✓, só quando positivos) na página pública de detalhe.

`AnimalRespostaDto.fotoPrincipalUrl` (opcional) já vem populado em todo `GET` de leitura — é a foto
principal do animal (ou a mais recente, se nenhuma marcada como principal), `undefined` se não
tiver foto. Use com a diretiva `appFoto` junto de `fotoPrincipalLarguras` (ver "Imagens
responsivas"), nunca direto num `[src]`. `null` em respostas de `POST`/`PUT` (não fazem o JOIN com
`fotos`). A lista do admin usa isso para a **miniatura** de cada animal.

`AnimalRespostaDto.candidaturasPendentes` só vem populado no `GET /api/animal` (listagem
administrativa) — `0` nas demais respostas. A lista do admin mostra um badge ao lado do nome
quando > 0, linkando para a ficha na aba Candidaturas.

**Exclusão de animal com vínculos (Fase 19):** o botão Excluir da ficha primeiro chama
`animalObterVinculos`. Sem vínculos → confirmação simples. Com vínculos → o mesmo
`ConfirmDialogComponent` (agora com `itens` + `rodape`, catalogado no `/styleguide`) lista só o que
o animal tem (adoções, vacinas, fotos) e avisa que tudo será apagado junto; ao confirmar, chama
`animalExcluir({ id, excluirVinculos: true })`. Sem essa flag o backend recusa (400) — o front nunca
deve mandá-la sem passar pela modal.

### Adoção — `/api/adocao`
| Verbo | Rota | Auth | Body | Retorno |
|---|---|---|---|---|
| POST | `` | 🔓 | `{ animalId, nomeAdotante, emailAdotante, telefoneAdotante, enderecoAdotante, observacoes? }` | `Adocao` (201) |
| GET | `` | 🔒 | query: `status`, `animalId`, `adotanteId` | `ResultadoPaginado<Adocao>` |
| GET | `/{id}` | 🔒 | — | `Adocao` / 404 |
| PUT | `/{id}` | 🔒 | `{ status, observacoes? }` | `Adocao` |

**Não existe DELETE** (removido na Fase 14 — histórico permanente; a fila é gerida só por status).
Única exceção: excluir um **animal** com vínculos (Fase 19) apaga também as adoções dele — ver
"Exclusão de animal com vínculos" abaixo.

**POST é público** — quem envia é o adotante, que não tem conta. Cria (ou **reutiliza por email** —
dedup da Fase 14, atualizando nome/telefone) o registro em `adotantes` e a `adocao` na mesma
chamada; o mesmo email não abre duas candidaturas pendentes para o mesmo animal (400).
`AdocaoRespostaDto` traz `adotanteId`, `nomeAdotante`, `emailAdotante`, `telefoneAdotante`.

**Semântica da Fase 14 — múltiplas candidaturas:** abrir candidatura **não** reserva o animal (ele
segue `Disponivel` na vitrine, com N pendentes). Efeitos por transição: `Aprovada` → animal
`Reservado` (400 se outra candidatura foi aprovada antes); `Concluida` → animal `Adotado` **+
auto-recusa** das demais pendentes; `Recusada`/`Cancelada` vindas de `Aprovada` → animal
`Disponivel`; `Cancelada` vinda de `Concluida` (**devolução** — Fase 17) → animal **`EmTratamento`**
(triagem; a equipe libera manualmente para `Disponivel` na ficha). **Transições válidas** (fora
disso o backend responde 400): `Pendente → Aprovada/Recusada/Cancelada`; `Aprovada →
Concluida/Recusada/Cancelada`; `Concluida → Cancelada`; `Recusada`/`Cancelada` são finais.
O `AdocaoStatusDialogComponent` espelha essa whitelist (`TRANSICOES_PERMITIDAS`) e só oferece as
transições válidas, em cartões de escolha com o efeito no animal ("Reserva Amora para Mariana.") e
**nenhuma pré-selecionada** — **mantenha os dois lados em sincronia** se a máquina mudar. As
observações vêm preenchidas com as atuais: o `PUT` grava o campo inteiro (começar vazio apagaria a
mensagem do adotante).
Ordenar por: `dataSolicitacao`, `status`.

**Histórico do adotante (Fase 17):** `AdocaoRespostaDto.foiDevolvida` marca candidaturas que
chegaram a `Concluida` e depois foram canceladas (derivado da auditoria do backend — devoluções
anteriores à Fase 16 vêm `false`). A aba **Adotante** da ficha da candidatura lista todas as
candidaturas de um adotante (`adocaoListar({ adotanteId })`) com tag "Devolução" e o aviso "Já
devolveu N animais" (o antigo `AdotanteHistoricoDialogComponent` foi substituído por ela); o nome
do adotante na lista de adoções abre essa aba (na aba Candidaturas da ficha do animal, o nome e
"Ver candidatura" abrem a aba Candidatura).

### Adotante × Usuário — não confundir

- **`usuarios`**: login/senha, **só funcionários da ONG** (`/admin`). CRUD normal em `/api/usuario`.
- **`adotantes`**: nome/email/telefone de quem solicitou uma adoção pelo site público. **Sem login,
  sem senha.** Só existe embutido no fluxo de `/api/adocao` — não tem controller/service próprio.
  Criado implicitamente a cada `POST /api/adocao` (sem dedup por email, por enquanto).
- Ao mexer em telas de adoção, use os campos `nomeAdotante`/`emailAdotante`/`telefoneAdotante` do
  `AdocaoRespostaDto` — **não** existe mais um `UsuarioService` picker no form de adoção do admin.
- **Registrar candidatura** (`/admin/adocoes/nova`, `AdocaoFormComponent`): o funcionário registra
  quem pediu por telefone/WhatsApp/pessoalmente — modelo `.formulario__*` (seções Animal / Quem
  quer adotar — nome, email, telefone e endereço, todos obrigatórios / Mensagem; o select só lista animais `Disponivel`, "Nome · Espécie"; sem nenhum,
  um aviso no lugar do formulário). Vindo da ficha (`?animalId=X&origem=ficha`) o animal já vem
  escolhido e o link de volta é "Ficha de {animal}". Erro do servidor (ex.: mesmo email já
  pendente para o animal) aparece na faixa do topo, com os campos liberados de novo.

### Vacina — `/api/vacina` (🔒 todas)
| Verbo | Rota | Body | Retorno |
|---|---|---|---|
| POST | `` | `VacinaCreate` | `Vacina` (201) |
| GET | `` | query: `animalId`, `nome`, `proximaDoseDe`, `proximaDoseAte` | `ResultadoPaginado<Vacina>` |
| GET | `/animal/{animalId}` | — | `Vacina[]` (**não** paginado — histórico do animal) |
| GET | `/{id}` | — | `Vacina` / 404 |
| PUT | `/{id}` | `VacinaUpdate` | `Vacina` |
| DELETE | `/{id}` | — | `true` |

Ordenar por: `dataAplicacao`, `nome`, `proximaDose`. `proximaDoseDe`/`proximaDoseAte` são datas
`"yyyy-MM-dd"` (inclusive; `DateOnly` no backend — nunca `Date.toISOString()`): só `ate` = ontem →
doses atrasadas; `de` = hoje + `ate` = hoje+30 → janela dos próximos 30 dias (é assim que o
dashboard monta os dois KPIs de vacina).

### Foto — `/api/foto` (🔒 todas)
| Verbo | Rota | Body | Retorno |
|---|---|---|---|
| POST | `` | **multipart/form-data**: `animalId`, `arquivo` (File), `descricao?`, `principal?` | `Foto` (201) |
| GET | `` | query: `animalId`, `principal` | `ResultadoPaginado<Foto>` |
| GET | `/animal/{animalId}` | — | `Foto[]` (**não** paginado — galeria, principal primeiro) |
| GET | `/{id}` | — | `Foto` / 404 |
| PUT | `/{id}` | `{ descricao?, principal }` | `Foto` |
| DELETE | `/{id}` | — | `true` |

Obs: marcar uma foto como `principal` desmarca as outras do mesmo animal. Criação é **upload real de
arquivo** (não uma URL de texto) — o backend salva em disco e devolve a `url` relativa gerada
(ex.: `/uploads/animais/{guid}-2048.webp` — a maior largura; as demais em `FotoRespostaDto.larguras`,
ver "Imagens responsivas" abaixo) já em `FotoRespostaDto.url` — exiba com a diretiva `appFoto`.
`PUT` continua só editando `descricao`/`principal` (não troca o arquivo).

### Pergunta da adoção — `/api/pergunta` (🔑 Admin)
| Verbo | Rota | Body | Retorno |
|---|---|---|---|
| GET | `` | — | `PerguntaAdocao[]` (**não** paginado — na ordem) |
| GET | `/{id}` | — | `PerguntaAdocao` / 404 |
| POST | `` | `{ enunciado, ajuda?, tipo, opcoes?, obrigatoria }` | `PerguntaAdocao` (201) |
| PUT | `/{id}` | `{ enunciado, ajuda?, tipo, opcoes?, obrigatoria, ativa }` | `PerguntaAdocao` |
| PUT | `/ordem` | `{ ids }` (todas, na nova ordem) | `PerguntaAdocao[]` |
| DELETE | `/{id}` | — | `true` |

`tipo`: `TextoLongo`/`SimNao`/`EscolhaUnica`/`MultiplaEscolha`/`Numero` (rótulos em
`ROTULO_TIPO_PERGUNTA`). `opcoes` só nos de escolha (2–20, ≤150, o backend tira espaços e repetidas).

### Questionário — `/api/adocao/{id}/questionario` (🔒) e `/api/questionario` (🔓)
| Verbo | Rota | Auth | Body | Retorno |
|---|---|---|---|---|
| POST | `/api/adocao/{id}/questionario` | 🔒 | — | `{ questionarioId, token, expiraEm }` (201) — **único** lugar onde o token aparece |
| GET | `/api/adocao/{id}/questionario` | 🔒 | — | último questionário (`situacao`, datas, `itens` com respostas) ou `dados: null` |
| PUT | `/api/adocao/{id}/questionario/cancelar` | 🔒 | — | `true` / 400 sem link aberto |
| POST | `/api/questionario/abrir` | 🔓 | `{ token }` | `QuestionarioPublico` (primeiro nome, animal, foto, prazo, perguntas) / 400 / 404 |
| POST | `/api/questionario/responder` | 🔓 | `{ token, respostas: [{ itemId, valor?, valores? }] }` | `true` / 400 |

`AdocaoRespostaDto.situacaoQuestionario` (`NaoEnviado`/`Enviado`/`Respondido`/`Expirado`/`Cancelado`
— rótulos em `ROTULO_SITUACAO_QUESTIONARIO`) + filtro `questionario` em `GET /api/adocao`.
Sim/Não é gravado `Sim`/`Nao`; número com ponto (exiba com vírgula).

### Auditoria — `/api/auditoria` (🔑 Admin)
| Verbo | Rota | Body | Retorno |
|---|---|---|---|
| GET | `` | query: `categoria`, `usuarioId`, `busca`, `dataDe`, `dataAte` | `ResultadoPaginado<Auditoria>` |

**Somente leitura** — registros são imutáveis, gravados pelo backend nos fluxos de adoção, contas
e login; não existe POST/PUT/DELETE. Ordenar por: `data` (padrão, desc), `categoria`, `acao`,
`usuario`. `dataDe`/`dataAte` são `"yyyy-MM-dd"` (`DateOnly` — nunca `Date.toISOString()`).
`usuarioNome` nulo = ação pública (ex.: candidatura do site) — a tela exibe "Público". Tela:
`/admin/auditoria` (`AuditoriaListaComponent`, `adminGuard`, item "Auditoria" no sidenav só para
Admin); rótulos de categoria em `rotulos.ts` (`CATEGORIAS_AUDITORIA`/`ROTULO_CATEGORIA_AUDITORIA`),
rótulos das ações no próprio componente (mapa `ROTULO_ACAO` — a `acao` é string livre no contrato).

#### Upload de fotos — como o front consome

- `AnimalFotosComponent` (`features/admin/animais/animal-fotos/`) chama `fotoService.fotoCriar({
  animalId, arquivo, principal })` **uma vez por arquivo** (upload múltiplo = várias chamadas em
  sequência via `concatMap`, não uma única requisição com N arquivos). `arquivo` é o `File` nativo do
  input/drag&drop — o client gerado monta o `FormData` sozinho (detecta `multipart/form-data` pelo
  swagger e usa `Blob`/`File` como está).
- ⚠️ **`foto.url` nunca deve ir direto num `[src]`.** Ela vem relativa (`/uploads/...`) — em produção,
  se o front e a API estiverem em origens diferentes (`environment.apiUrl` configurado), um `<img
  src="/uploads/...">` tentaria carregar da origem do **front**, não da API, e quebraria. Use o
  helper `urlMidia(url)` de `core/http/media-url.util.ts`: retorna a URL sem alteração se já for
  absoluta (ex.: as fotos de seed em `placehold.co`) ou prefixa com `environment.apiUrl` se for
  relativa. Em dev, `apiUrl` é `''` e quem resolve é o proxy (por isso `/uploads` também precisa estar
  no `proxy.conf.json`, ver acima).
- **Imagens responsivas (Fase 23) — diretiva `appFoto`** (`shared/components/foto-responsiva/`,
  catalogada no `/styleguide`): o backend grava cada foto em várias larguras
  (`{guid}-{largura}.webp`, 480/800/1200/1600/2048, só até a largura da original) e a API devolve a
  lista (`larguras`, `fotoPrincipalLarguras`, `fotoAnimalLarguras`). **Toda foto de animal** é uma
  `<img [appFoto]="url" [larguras]="larguras" sizes="...">` — a diretiva monta `src` + `srcset` e o
  **navegador** baixa a versão certa para a tela. **Sempre informe `sizes`** (largura que a imagem
  ocupa; sem ele o navegador assume a tela inteira): carrossel da home `(min-width: 1280px) 544px,
  (min-width: 1024px) calc(50vw - 96px), (min-width: 900px) calc(50vw - 72px), 100vw`; card de `/adotar` `(min-width: 1024px) 270px,
  (min-width: 768px) 33vw, (min-width: 480px) 50vw, calc(100vw - 32px)`; listas do admin `48px`;
  ficha do animal `96px`; ficha da adoção `72px`. Errar o `sizes` para cima desperdiça banda
  (medido: com `100vw` no card, o celular baixava 1080px em vez de 720). **Animal sem foto**: `fotoPadrao` = `FOTO_SEM_IMAGEM`
  (`public/sem-foto.svg`, exportada pela diretiva) — **nunca** uma imagem de outro domínio: a CSP da
  produção (`img-src 'self'`) bloqueia (aconteceu com o antigo placeholder do `placehold.co`). Foto sem escada (seed
  externa) usa só o `src`. `urlMidia()` continua só para o `og:image` (precisa da URL absoluta da
  maior). Não existe mais `urlMiniatura`/`-mini`.
- **Prioridade de carregamento:** a maior imagem visível na abertura (LCP) leva
  `fetchpriority="high"` e **não** leva `loading="lazy"` (1º slide do carrossel; 1º card de
  `/adotar` via `[prioridade]="'alta'"`); o resto da primeira dobra carrega na hora sem prioridade
  (`'normal'`); o resto, `lazy` (`'adiada'`). Prioridade alta em vários ao mesmo tempo piora o LCP
  no celular (disputam a banda) — medido.
- **Carrossel monta só o slide atual e os vizinhos** (`CarrosselComponent.deveRenderizar`): antes
  ele baixava todas as fotos na abertura (o `lazy` não ajuda — os slides fora da tela estão na
  mesma faixa vertical). Uma vez montado, o slide fica (voltar não baixa de novo).
- **Rodapé estável:** `<main class="conteudo">` tem `min-height: 100vh` no `AppComponent` — sem isso,
  enquanto a rota lazy carregava, o rodapé aparecia no meio da tela e era empurrado para baixo
  (90% do CLS medido).
- Validação de arquivo (extensão `.jpg/.jpeg/.png/.webp/.gif`, `image/*`, até **15MB** — limite da
  foto original; o backend reduz ao salvar) acontece **no cliente** em `UploadImagensComponent` antes
  de emitir os arquivos aceitos — mesmas regras do backend, só para dar feedback imediato; o backend
  valida tudo de novo.

---

## Modelos TypeScript — GERADOS

Os models/DTOs/enums **são gerados** pelo openapi-generator (não escrever à mão). Importe de
`@app/core/api` (ou do barrel `@app/core/models`, que re-exporta os gerados + helpers de UI).

- DTOs de resposta: `AnimalRespostaDto`, `UsuarioRespostaDto`, `AdocaoRespostaDto`, `VacinaRespostaDto`,
  `FotoRespostaDto`. De entrada: `AnimalCreateDto`/`AnimalUpdateDto`, etc.
- ⚠️ `Foto` é uma exceção: como a criação é `multipart/form-data`, o generator **não** cria um
  `FotoCreateDto` — os campos (`animalId`, `arquivo: Blob`, `descricao?`, `principal?`) viram
  parâmetros soltos em `FotoCriarRequestParams` (`foto.serviceInterface.ts`). `FotoUpdateDto`
  continua normal (JSON).
- Enums são **TS enums string** (`EspecieAnimal.Cachorro === 'Cachorro'`):
  `EspecieAnimal`, `SexoAnimal`, `PorteAnimal`, `StatusAnimal`, `StatusAdocao`.
  Em literais/objetos use o membro do enum (`StatusAnimal.Disponivel`), não a string crua.
- Envelopes: `ApiResponseOf<X>` e `ResultadoPaginadoOf<X>` (nomes gerados como
  `ApiResponseOfAnimalRespostaDto`, `ResultadoPaginadoOfAnimalRespostaDto`, ...).
- ⚠️ Nos DTOs gerados os campos vêm **opcionais** (`id?`, `nome?`, ...) — trate `undefined` ao exibir.

**Helpers de UI** (não gerados) ficam em `core/models/rotulos.ts`, baseados nos enums gerados:
arrays para selects (`ESPECIES`, `STATUS_ANIMAL`, ...) e mapas de rótulos com acento
(`ROTULO_ESPECIE`, `ROTULO_STATUS_ANIMAL`).

---

## Arquitetura do app

```
src/app/
  core/
    api/         GERADO (openapi-generator): services, models, enums, Configuration. NÃO editar.
    auth/        auth.service.ts, auth.interceptor.ts, auth.guard.ts
    http/        error.interceptor.ts, http-params.util.ts
    models/      rotulos.ts (helpers de UI) + index.ts (barrel: re-exporta os models gerados)
  layout/        header/ (marca + atalhos das seções da home + mat-menu), footer/
  features/
    home/        homepage (hero com o carrossel de fichas + CTA, faixa de fatos, mural,
                 formas de ajudar e contato)
    animais/     animais-disponiveis/ (página PÚBLICA `/adotar`: grade de todos os animais
                 disponíveis + filtros por espécie/porte/sexo, sem guard);
                 animal-detalhe/ (página PÚBLICA, sem guard): detalhe + form "Quero adotar";
                 animal-detalhe-conteudo/ (conteúdo compartilhado, galeria em `app-carrossel` — uma
                 slide por foto, principal primeiro); animal-detalhe-dialog/ (modal aberto pelo card
                 da home/`/adotar` — ver `AnimalCardComponent`)
    styleguide/  catálogo de componentes
    auth/        login (única tela de auth — não há mais auto-cadastro público)
    admin/       admin-layout/ (menu lateral/gaveta + barra com o caminho), dashboard/,
                 animais/ (lista paginada + animal-ficha/ — ficha completa com abas
                 Resumo/Fotos/Vacinas/Candidaturas E o form de criar/editar inline +
                 animal-fotos/ — galeria embutida na ficha, upload múltiplo via
                 UploadImagensComponent),
                 adocoes/ (lista paginada + form "Registrar candidatura" no modelo
                 `.formulario__*` p/ funcionário registrar manualmente +
                 diálogo de alterar status — ver "Adotante × Usuário"),
                 vacinas/ (lista paginada + form de registrar/editar — animal fixo na edição),
                 usuarios/ (lista paginada com linha clicável → usuario-ficha-dialog/ (modal com
                 edição in-place/Resetar senha/Excluir) + form só de cadastro),
                 perfil/ (autoatendimento do funcionário logado — dados pessoais + troca de senha,
                 no sidenav junto dos demais módulos e também no menu do usuário no header),
                 configuracoes/ (Admin: identidade/contato e conteúdo da home — ver
                 "Configurações da ONG" em "O que já existe"),
                 perguntas/ (Admin: perguntas-lista/ + pergunta-dialog/ — questionário de adoção),
                 adocoes/adocao-questionario/ (aba Questionário da ficha da candidatura)
    questionario/ página PÚBLICA `/questionario/:token` (adotante responde, sem login)
  shared/
    components/  carrossel/, animal-card/, status-animal-badge/, status-adocao-badge/,
                 confirm-dialog/, upload-imagens/, stat-tile/, loading/, selo/, avatar-iniciais/,
                 foto-responsiva/ (diretiva `appFoto`),
                 mascara-telefone/ (diretiva `appTelefone` + `telefoneValidator` + `formatarTelefone`
                 — máscara enquanto digita; **todo campo de telefone usa**),
                 logo-ong/ (`app-logo-ong` — selo da ONG com a pata),
                 animal-card/ (`app-animal-card` + `app-animal-card-esqueleto` — formato do
                 cartão enquanto a lista carrega),
                 paginacao/ (`app-paginacao` — rodapé "Itens por página" + "1–10 de 24" + ‹ ›,
                 substitui o `mat-paginator` nas listas redesenhadas),
                 filtro-pilulas/ (`app-filtro-pilulas` — grupo de filtro em pílulas, `[(valor)]`;
                 faixa que rola no celular),
                 pergunta-campo/ (`app-pergunta-campo` + `controlePergunta`/`respostaDaPergunta`
                 — uma pergunta do questionário de adoção, desenhada pelo tipo)
                 (componentes próprios,
                 catalogados no /styleguide)
  styles/        _tokens.scss, _base.scss, _padroes.scss   (design system + classes globais de
                 tela, mobile-first)
  environments/
```

### Como consumir um service gerado

Os services gerados ficam em `@app/core/api`, recebem um **objeto de params** e retornam o
**envelope** — desembrulhe inline no componente/effect:

```ts
import { AnimalService, AnimalRespostaDto } from '@app/core/api';

private animalService = inject(AnimalService);

// lista pública (não paginada)
this.animalService.animalListarDisponiveis()
  .pipe(map(r => r.dados ?? []))
  .subscribe(lista => this.animais.set(lista));

// lista paginada com filtros (params como objeto)
this.animalService.animalListar({ pagina: 1, tamanhoPagina: 20, especie: EspecieAnimal.Gato })
  .pipe(map(r => r.dados))         // ResultadoPaginadoOfAnimalRespostaDto
  .subscribe(pag => { /* pag.itens, pag.totalPaginas, ... */ });
```

---

## Convenções

- **Não escrever services à mão** — usar os gerados (`@app/core/api`) e **regenerar** (`npm run api`)
  quando o backend mudar.
- Os services gerados retornam o **envelope** (`ApiResponseOf*`); **desembrulhe inline** no consumidor
  com `.pipe(map(r => r.dados))`. Use `?? []` / trate `undefined` (campos do DTO são opcionais).
- Mensagens de erro ao usuário: ler `err.error?.mensagem` (helper `mensagemErro` em `error.interceptor.ts`).
- Listagens: componente mantém estado `{ pagina, tamanhoPagina, ordenarPor, descendente, ...filtros }`
  e re-busca ao mudar página/filtro. Use os metadados (`totalItens`, `totalPaginas`) no paginador.
- Enums: use os **membros do enum gerado** (`EspecieAnimal.Cachorro`); em selects, use os arrays de
  `core/models/rotulos.ts` (`ESPECIES`, ...) e os mapas `ROTULO_*` para exibir rótulos com acento.
- Não envie campos extras nos DTOs de create/update — use exatamente os `*CreateDto`/`*UpdateDto` gerados.
- Datas vêm como string ISO; converta para `Date` só na exibição.
- UI com **Angular Material**; só criar componente próprio quando o Material não cobrir (ex.: carrossel).
  Mobile-first, usando os tokens SCSS de `src/styles/`.
- **Sempre use o que está no `/styleguide`** antes de escrever UI nova: componentes de
  `shared/components/` (badges, `app-selo`, `app-avatar-iniciais`, `app-stat-tile`, `app-loading`,
  `app-confirm-dialog`, ...), classes utilitárias (`.etiqueta`, `.hover-elevar`, `.botao-perigo`),
  as classes de padrão de tela de `_padroes.scss` (`.pagina`, `.pagina-cabecalho`, `.filtros`,
  `.tabela-clicavel`, `.mensagem-erro`, `.form-acoes`... — ver "Padrões de tela") e os padrões
  documentados (ex.: tabela com linha clicável).
  **Não** recrie em CSS local algo que o catálogo já tem. Se faltar uma peça reutilizável, crie-a
  em `shared/components/`, exporte no barrel e catalogue no `/styleguide` na mesma tarefa — não
  deixe como CSS solto num componente de feature.
- **Styleguide é catálogo vivo**: ao **adicionar ou alterar** um componente/padrão de UI reutilizável
  (em `shared/components/` ou um novo componente Material do design system — ex.: snackbar, textarea)
  ou um token de cor/tipografia, **atualize a página `/styleguide` na mesma tarefa**. Componentes de
  página/feature específicos (login, dashboard, formulários de entidade) não entram na styleguide.

---

## Checklist para nova tela/feature

1. Garantir que o client está atualizado (`npm run api` com a API rodando) e usar os models/services
   **gerados** de `@app/core/api`. Helpers de UI/rótulos em `core/models/rotulos.ts`.
2. Componente standalone em `features/{entidade}/`, consumindo o service gerado e desembrulhando
   `ApiResponse` inline (`.pipe(map(r => r.dados))`).
3. Rota lazy (`loadComponent`) + `authGuard` (se privada).
4. Tela de lista: filtros + paginação + ordenação (passe os params como objeto para `*Listar({...})`
   e use `ResultadoPaginadoOf*`).
5. Tela de formulário: Reactive Form com validações equivalentes às do backend
   (ex: nome ≤ 150, email válido, senha ≥ 6, campos obrigatórios) para feedback imediato.
6. UI com Angular Material; erros via `errorInterceptor` + `err.error?.mensagem`.
7. Após login, redirecionar para a área autenticada; em 401, voltar ao login.

---

## Validações do backend (espelhar no front para UX)

- Usuário: `nome` obrigatório ≤150; `email` obrigatório/válido ≤255; `senha` 6–100.
- Animal: `nome` obrigatório ≤150; `especie`/`sexo`/`porte`/`status` obrigatórios; `idadeAproximada` ≤50;
  `castrado`/`vermifugado` booleanos (default false).
- Usuário (extra da Fase 14): `perfil` obrigatório no registrar/atualizar administrativo.
- Adoção: `animalId` ≥1; `nomeAdotante` obrigatório ≤150; `emailAdotante` obrigatório/válido ≤255;
  `telefoneAdotante` obrigatório ≤20; `enderecoAdotante` obrigatório ≤255 (só espaços é recusado —
  no front, `Validators.pattern(/\S/)`); `status` obrigatório no update. No front o telefone usa a
  máscara `appTelefone` e o `telefoneValidator` (10–15 dígitos — mais rígido que o backend, que só
  limita a 20 caracteres) e vai **formatado** para a API (ex.: `(11) 98765-4321`).
- Vacina: `animalId` ≥1; `nome` obrigatório ≤150; `dataAplicacao` obrigatória; `veterinario` ≤150.
- Foto: `animalId` ≥1; `arquivo` obrigatório (imagem `.jpg/.jpeg/.png/.webp/.gif`, até 15MB — mesmas
  regras validadas no `UploadImagensComponent` antes de enviar); `descricao` ≤255.

> O backend valida tudo de novo e devolve `400` com `mensagem` — espelhar no front é só para UX.
```

