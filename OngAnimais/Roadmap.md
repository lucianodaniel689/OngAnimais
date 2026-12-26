# ROADMAP INICIAL - API ASP.NET Core + PostgreSQL + Dapper + JWT

## 1. Objetivo do Projeto

Construir uma API backend em **ASP.NET Core** com arquitetura simples para uma ONG de animais, organizada e escalável, preparada para futura integração com **Angular** no frontend. Para esta partre, iremos focar em estruturar o projeto, e depois iremos estruturar a regra de negocio de tabelas do BD. Por agora iremos usar apenas a tabela de usuarios para Atutenticacao.

A aplicação seguirá o padrão:

- **Model**: representa uma tabela do banco de dados
- **Modulo**: contém toda a regra de negócio e consultas SQL
- **Controller**: responsável apenas por expor endpoints e chamar o módulo
- **Documentação**: código bem documentado e Swagger ativo em ambiente de desenvolvimento
- **Autenticação**: baseada em **JWT Token**
- **Banco de Dados**: **PostgreSQL**
- **Acesso a Dados**: **Dapper**

---

## 2. Diretrizes Arquiteturais

### 2.1. Responsabilidades por camada

#### Model
Responsável por representar a estrutura de uma tabela do banco de dados.

**Regras:**
- Uma model por tabela
- Propriedades compatíveis com os campos da tabela
- Pode conter atributos de validação quando necessário
- Deve ser bem documentada com comentários XML

#### Modulo
Responsável por:
- Regras de negócio
- Validações de negócio
- Execução de SQLs com Dapper
- CRUD completo por tabela

**Regras:**
- Um módulo por entidade/tabela
- Deve concentrar toda lógica de negócio
- Não deve haver SQL em controllers
- Deve ser bem documentado

#### Controller
Responsável por:
- Receber requisições HTTP
- Validar entrada básica
- Chamar o módulo correspondente
- Retornar respostas HTTP apropriadas

**Regras:**
- Não conter regra de negócio
- Não conter SQL
- Apenas orquestrar entrada/saída
- Deve possuir documentação para Swagger

---

## 3. Stack Tecnológica

- **.NET / ASP.NET Core Web API**
- **PostgreSQL**
- **Dapper**
- **JWT Bearer Authentication**
- **Swagger / OpenAPI**
- **Angular** (integração futura no frontend)

---

## 4. Estrutura Inicial do Projeto

Sugestão de organização:

```text
OngAnimais/
  Controllers/
  Modulos/
  Models/
  Data/
  DTOs/
  Auth/
  Middleware/
  Configurations/
  Common/
  Program.cs
  appsettings.json
  appsettings.Development.json
```

### 4.1. Descrição das pastas

- **Controllers/**: endpoints HTTP da API
- **Modulos/**: regras de negócio e consultas SQL
- **Models/**: representação das tabelas do banco
- **Data/**: fábrica de conexão, contexto de acesso ao banco e configurações do Dapper
- **DTOs/**: objetos de entrada e saída da API
- **Auth/**: geração, validação e configuração de JWT
- **Middleware/**: middlewares customizados
- **Configurations/**: classes de extensão e configurações
- **Common/**: constantes, helpers, respostas padrão, utilitários

---

## 5. Padrão por Entidade/Tabela

Para cada tabela do banco de dados, deverão existir no mínimo os seguintes componentes:

### Exemplo: tabela `usuarios`

- `Models/UsuarioModel.cs`
- `Modulos/UsuarioModulo.cs`
- `Controllers/UsuarioController.cs`

### CRUD esperado por entidade

Cada módulo/controller deverá possuir operações básicas:

- **Criar**
- **Listar todos**
- **Buscar por id**
- **Atualizar**
- **Excluir**

### Convenção recomendada de endpoints

Exemplo para `usuarios`:

- `POST /api/usuario`
- `GET /api/usuario`
- `GET /api/usuario/{id}`
- `PUT /api/usuario/{id}`
- `DELETE /api/usuario/{id}`

---

## 6. Padrão de Implementação

## 6.1. Model

A model deve refletir a tabela do banco.

Exemplo de responsabilidade:
- `Id`
- `Nome`
- `Email`
- `DataCriacao`
- `Ativo`

**Observações:**
- Utilizar nomes claros e consistentes
- Tipos compatíveis com PostgreSQL
- Comentar todas as propriedades relevantes
- SEMPRE MANTER CONSISTENTE COM O BD
---

## 6.2. Modulo

O módulo tera toda a regra de negocio, com as funcoes de crud por exemplo, e sqls.

### Responsabilidades
- Validar regras de negócio
- Executar SQL via Dapper
- Retornar objetos de domínio/DTOs
- Lançar exceções controladas quando necessário

### Regras obrigatórias
- Todo acesso a banco deve passar pelo módulo
- Todo CRUD de tabela deve ser implementado no módulo
- SQLs devem ser centralizados e organizados
- Métodos devem possuir nomes objetivos

### Exemplo de métodos esperados
- `CriarAsync`
- `ListarAsync`
- `ObterPorIdAsync`
- `AtualizarAsync`
- `ExcluirAsync`

---

## 6.3. Controller

### Responsabilidades
- Receber requisição
- Encaminhar ao módulo
- Retornar `Ok`, `Created`, `BadRequest`, `NotFound`, `Unauthorized`, etc.

### Regras obrigatórias
- Não implementar regra de negócio
- Não escrever SQL
- Não acessar banco diretamente
- Manter ações enxutas

---

## 7. Banco de Dados

## 7.1. Banco escolhido
- **PostgreSQL**

## 7.2. Acesso a dados
- **Dapper**

## 7.3. Estratégia
- Connection string no `appsettings`
- Fábrica de conexão para abrir `IDbConnection`
- Queries parametrizadas
- Evitar SQL concatenado para prevenir SQL Injection

## 7.4. Convenções recomendadas
- Tabelas em `snake_case`
- Chaves primárias com `id`
- Datas com `created_at`, `updated_at`
- Soft delete apenas se realmente necessário

---

## 8. Autenticação e Autorização

## 8.1. Padrão
Autenticação via **JWT Bearer Token**.

## 8.2. Requisitos iniciais
- Endpoint de login
- Geração de token JWT
- Configuração de expiração
- Chave segura em configuração
- Claims básicas do usuário
- Proteção de endpoints com `[Authorize]`
- Permitir `[AllowAnonymous]` apenas quando necessário

## 8.3. Itens recomendados
- Refresh token em fase futura
- Perfis e permissões em fase futura
- Senhas armazenadas com hash seguro
- Auditoria básica de autenticação

---

## 9. Swagger e Documentação

## 9.1. Swagger
Deverá estar habilitado apenas em **Development** para documentação interna e testes dos endpoints.

### Requisitos
- Configurar Swagger/OpenAPI
- Exibir descrição dos endpoints
- Configurar autenticação JWT no Swagger
- Permitir testar endpoints autenticados

## 9.2. Documentação no código
Todo código relevante deve conter documentação XML:

- **Models**
- **Modulos**
- **Controllers**
- Métodos públicos
- Propriedades importantes

### Objetivo
- Facilitar manutenção
- Melhorar entendimento da equipe
- Gerar documentação mais clara no Swagger

---

## 10. Roadmap por Fases

## Fase 1 - Estruturação Inicial ✅ CONCLUÍDA
### Objetivos
- ✅ Criar solução e projeto API
- ✅ Definir estrutura de pastas
- ✅ Configurar PostgreSQL
- ✅ Configurar Dapper
- ✅ Configurar Swagger
- ✅ Configurar autenticação JWT
- ✅ Criar base para documentação XML

### Entregáveis
- ✅ Solução criada
- ✅ Projeto compilando
- ✅ Swagger funcionando em Development
- ✅ Conexão com banco configurada
- ✅ JWT configurado

---

## Fase 2 - Base Técnica Reutilizável ✅ CONCLUÍDA
### Objetivos
- ✅ Criar fábrica de conexão com banco (`Data/DbConnectionFactory.cs`)
- ✅ Criar padrões de resposta (`Common/ApiResponse.cs`)
- ✅ Criar tratamento global de exceções (`Middleware/ExceptionHandlingMiddleware.cs`)
- ✅ Criar DTOs base (`DTOs/UsuarioRegistroDto.cs`, `UsuarioLoginDto.cs`, `UsuarioRespostaDto.cs`, `UsuarioUpdateDto.cs`)
- ✅ Criar estrutura padrão para módulo/controller/model (padrão aplicado com `usuarios`)
- ✅ Definir convenções de nomenclatura (via `copilot-instructions.md`, depois consolidado na documentação interna)

### Entregáveis
- ✅ Infraestrutura base pronta
- ✅ Estrutura reutilizável para novas entidades
- ✅ Tratamento de erros padronizado

---

## Fase 3 - Implementação da Primeira Entidade ✅ CONCLUÍDA
### Objetivos
Entidade `usuarios` implementada:

- ✅ Model (`Models/UsuarioModel.cs`)
- ✅ Modulo (`Modulos/UsuarioModulo.cs`) — CRUD + Login + Registro
- ✅ Controller (`Controllers/UsuarioController.cs`)
- ✅ DTOs (`DTOs/UsuarioRegistroDto.cs`, `UsuarioLoginDto.cs`, `UsuarioRespostaDto.cs`, `UsuarioUpdateDto.cs`)
- ✅ Documentação XML em todas as classes e métodos
- ✅ Script SQL (`Scripts/001_criar_tabela_usuarios.sql`)

### Entregáveis
- ✅ Primeiro CRUD completo (Registrar, Login, Listar, ObterPorId, Atualizar, Excluir)
- ✅ Endpoints documentados no Swagger
- ✅ Senhas com hash seguro (BCrypt)

---

## Fase 4 - Padronização para Demais Tabelas ✅ CONCLUÍDA
### Objetivos
- Replicar o padrão para novas tabelas
- Garantir que cada tabela tenha:
  - model
  - modulo
  - controller
  - documentação

### Entidades implementadas
- ✅ `animais` — Model, Enums (EspecieAnimal, SexoAnimal, PorteAnimal, StatusAnimal), DTOs, Modulo, Controller, Script SQL
  - Endpoints: `POST`, `GET`, `GET/{id}`, `PUT/{id}`, `DELETE/{id}` + `GET/disponiveis` — `[Authorize]` (exceto `disponiveis`, público)
  - CHECK constraints no BD para especie, sexo, porte, status
  - Serialização de enums como string via `JsonStringEnumConverter`
- ✅ `adocoes` — solicitações de adoção vinculando `usuarios` e `animais`
  - Enum `StatusAdocao` (Pendente, Aprovada, Recusada, Concluida, Cancelada)
  - Regra de negócio: ao abrir solicitação o animal vira `Reservado`; ao concluir vira `Adotado`; ao recusar/cancelar volta a `Disponivel` (tudo em transação)
  - FK para `animais` e `usuarios`, CHECK constraint no status, índices
- ✅ `vacinas` — histórico de vacinas por animal
  - Campos: nome, data_aplicacao, proxima_dose, veterinario, observacoes
  - Valida existência/atividade do animal; FK + índice por `animal_id`
  - Endpoint extra: `GET /api/vacina/animal/{animalId}` (histórico do animal)
- ✅ `fotos` — galeria de fotos por animal
  - Campos: url, descricao, principal (foto de capa)
  - Regra de negócio: ao marcar uma foto como `principal`, as demais do animal deixam de ser (transação)
  - Valida existência/atividade do animal; FK + índice por `animal_id`
  - Endpoint extra: `GET /api/foto/animal/{animalId}` (galeria do animal, principal primeiro)

### Próximas entidades sugeridas
- ⬚ (nenhuma pendente no momento — Fase 4 concluída para o escopo planejado)

---

## Fase 5 - Segurança e Qualidade ✅ CONCLUÍDA
### Objetivos
- ✅ Revisar autenticação JWT — validação de tamanho mínimo da `SecretKey` no startup (`AuthConfig`) e `ClockSkew = TimeSpan.Zero` + `RequireExpirationTime` (token expira na hora exata)
- ✅ Melhorar validações — erros de DataAnnotations (`ModelState`) agora retornam no formato `ApiResponse` via `InvalidModelStateResponseFactory` (`Program.cs`)
- ✅ Padronizar logs — níveis corretos no middleware (`Warning` para erros de negócio/401, `Error` para inesperados, com `Path` da requisição)
- ✅ Melhorar tratamento de erros — exceção de domínio `RegraDeNegocioException` + mapeamento centralizado de exceção → status HTTP no `ExceptionHandlingMiddleware`; `try/catch` removidos dos controllers (mais finos)
- ✅ Revisar documentação — documentação XML mantida em todas as classes/métodos

### Entregáveis
- ✅ API mais segura (chave JWT validada, sem tolerância de expiração)
- ✅ Melhor rastreabilidade (logs com nível e contexto apropriados)
- ✅ Melhor manutenção (tratamento de erros centralizado, controllers enxutos)

---

## Fase 6 - Preparação para Integração com Angular ✅ CONCLUÍDA
### Objetivos
- ✅ Garantir contratos estáveis de API — todas as respostas usam `ApiResponse<T>`
- ✅ Padronizar DTOs de request/response — padrão Create/Update/Resposta aplicado em todas as entidades
- ✅ Definir paginação, filtros e ordenação — infra reutilizável em `Common/Paginacao/` (`ParametrosPaginacao`, `ResultadoPaginado<T>`, `OrdenacaoHelper`) aplicada a todos os `GET` de listagem
- ✅ Configurar CORS — política `OngAnimaisCors` configurável via `Cors:AllowedOrigins` no appsettings (`CorsConfig`)
- ✅ Padronizar mensagens de erro para frontend — erros de validação e de negócio sempre no formato `ApiResponse`

### Entregáveis
- ✅ Backend pronto para consumo pelo Angular
- ✅ Endpoints consistentes e paginados
- ✅ Melhor experiência de integração

### Detalhes da paginação/filtros/ordenação
- Query string padrão: `?pagina=1&tamanhoPagina=20&ordenarPor=nome&descendente=false`
- `TamanhoPagina` limitado a no máximo 100 (proteção contra cargas excessivas)
- Ordenação **segura**: o campo é validado contra uma lista permitida por entidade (`OrdenacaoHelper`), evitando SQL Injection no `ORDER BY`
- Resposta inclui metadados: `totalItens`, `totalPaginas`, `temPaginaAnterior`, `temProximaPagina`
- Filtros por entidade:
  - `animais`: `nome` (busca), `especie`, `sexo`, `porte`, `status`, `ativo`
  - `usuarios`: `busca` (nome/email), `ativo`
  - `adocoes`: `status`, `animalId`, `usuarioId`
  - `vacinas`: `animalId`, `nome` (busca)
  - `fotos`: `animalId`, `principal`

---

## Fase 7 - Dados de Desenvolvimento (Seed) ✅ CONCLUÍDA
### Objetivos
- ✅ Criar script mestre para provisionar banco + tabelas de uma vez
- ✅ Criar um seeder por tabela para popular o ambiente de desenvolvimento
- ✅ Garantir que o seed seja idempotente e seguro (nunca roda em produção)

### Entregáveis
- ✅ **Script mestre** `Scripts/000_criar_banco_e_tabelas.sql` — cria o banco
  `onganimais_dev` (se não existir, via `\gexec`), conecta nele e executa os 5 scripts
  de DDL na ordem das FKs. Uso: `psql -U postgres -f 000_criar_banco_e_tabelas.sql`
  (a partir da pasta `Scripts/`).
- ✅ **Seeders** em `Data/Seed/` (um por tabela), seguindo o padrão do projeto
  (Dapper, SQL parametrizado, `.ToString()` nos enums, documentação XML):
  - `UsuarioSeeder` — 4 usuários com hash BCrypt; senha padrão `Senha@123`
  - `AnimalSeeder` — 6 animais com espécies/portes/status variados
  - `AdocaoSeeder` — adoções coerentes com o status de cada animal
  - `VacinaSeeder` — vacinas para os primeiros animais
  - `FotoSeeder` — foto principal + secundária por animal
  - `DatabaseSeeder` — orquestra todos na ordem correta de dependência
- ✅ **Integração** — `Configurations/SeedConfig.cs` (`AddSeedConfiguration` +
  `UseDatabaseSeedAsync`), registro dos seeders e chamada em `Program.cs`,
  flag `SeedDatabase` em `appsettings.Development.json`.

### Detalhes e proteções
- Cada seeder é **idempotente**: verifica `SELECT COUNT(*)` e só insere se a tabela estiver vazia.
- O seed **só executa em ambiente Development E com a flag `SeedDatabase: true`** (dupla proteção).
- Se o seed falhar, o erro é apenas logado — não derruba a aplicação.

---

## Fase 8 - Separação Adotante × Usuário ✅ CONCLUÍDA
### Objetivos
- ✅ Deixar claro que login (`usuarios`) é exclusivo dos **funcionários da ONG** — quem quer adotar
  não tem conta no sistema.
- ✅ Permitir que o público solicite adoção pelo site **sem login**, direto na página do animal.

### Motivação
O fluxo de adoção original exigia um `usuarioId` (conta autenticada) como solicitante. Isso não
reflete o produto real: o site é público, e o visitante que quer adotar não deveria precisar criar
conta — só deixar nome/email/telefone para contato. Login/JWT continuam existindo só para a área
administrativa (funcionários).

### Entregáveis
- ✅ **Nova tabela `adotantes`** (`Scripts/003_criar_tabela_adotantes.sql`) — nome/email/telefone,
  **sem senha/login**. Scripts renumerados (`004_adocoes`, `005_vacinas`, `006_fotos`) para manter a
  ordem de dependência das FKs.
- ✅ `adocoes.usuario_id` → `adocoes.adotante_id`, FK agora aponta para `adotantes`. `usuarios` não
  tem mais nenhuma FK apontando para ela.
- ✅ `AdocaoCreateDto` recebe `nomeAdotante`/`emailAdotante`/`telefoneAdotante` em vez de `usuarioId`;
  `AdocaoRespostaDto` expõe `adotanteId`/`nomeAdotante`/`emailAdotante`/`telefoneAdotante`.
  `AdocaoModulo.CriarAsync` cria o `adotante` e a `adocao` na mesma transação — sem dedup por email
  por enquanto (cada solicitação gera um registro novo).
- ✅ `POST /api/adocao` agora é **`[AllowAnonymous]`** (site público envia sem token). Os demais
  endpoints de adoção continuam `[Authorize]` (só funcionário vê/gerencia a fila).
- ✅ `GET /api/animal/{id}` e `GET /api/foto/animal/{animalId}` também viraram **`[AllowAnonymous]`**
  — necessários para a página pública de detalhe do animal (`/animais/:id` no frontend) exibir dados
  e fotos sem exigir login.
- ✅ Revertido o guard de FK em `UsuarioModulo.ExcluirAsync` (verificava `adocoes.usuario_id`, que não
  existe mais) — `usuarios` não tem mais dependentes, então excluir é uma operação simples de novo.

### Pendências conscientes (não resolvidas nesta fase)
- Sem dedup de adotante por email: a mesma pessoa solicitando duas vezes gera dois registros em
  `adotantes`. Aceitável por ora (é só um contato), mas vale revisar se virar um problema real.

---

## Fase 9 - Tela de Gestão de Funcionários ✅ CONCLUÍDA
### Objetivos
- ✅ Dar ao funcionário uma forma de cadastrar/editar/desativar/excluir outras contas pela UI
  (hoje só dava pra ver, via Swagger ou banco direto).
- ✅ Fechar a pendência da Fase 8: como agora existe essa tela, o auto-cadastro público deixou de
  fazer sentido.

### Entregáveis
- ✅ `UsuarioUpdateDto` ganhou o campo `Ativo` (igual ao padrão já usado em `AnimalUpdateDto`) —
  antes só dava pra editar nome/email, nunca desativar alguém sem excluir. `ativo = false` bloqueia
  o login (`UsuarioModulo.LoginAsync` já checava isso, só nunca tinha como setar depois da criação).
- ✅ `POST /api/usuario/registrar` deixou de ser `[AllowAnonymous]` — agora exige `[Authorize]`
  (só funcionário logado cadastra outro funcionário). Não há mais auto-cadastro público.
- ✅ Frontend: `UsuarioListaComponent` (lista paginada, filtro por busca/situação) e
  `UsuarioFormComponent` (cria via `usuarioRegistrar` com senha; edita via `usuarioAtualizar` sem
  senha, com checkbox de ativo). Removida a tela pública `features/auth/registro/` e a rota
  `/registro` (código morto depois do fechamento do endpoint).
- ✅ Proteção de auto-exclusão/auto-desativação: o funcionário logado não consegue excluir nem
  desativar a própria conta pela UI (ficaria sem acesso).

### Bug encontrado e corrigido no processo
`authInterceptor` excluía `/usuario/registrar` da lista de rotas que recebem o header
`Authorization` — fazia sentido quando o endpoint era público, mas quebrou completamente o cadastro
de funcionário assim que o endpoint passou a exigir `[Authorize]` (o front mandava a requisição sem
token, backend respondia 401). Corrigido removendo `/registrar` da lista de exclusão — hoje só
`/login` fica de fora.

### Pendências conscientes (não resolvidas nesta fase)
- ~~Sem reset de senha~~ — resolvido na Fase 12 (`PUT /api/usuario/me/senha`, autoatendimento).
  ~~Segue sem um fluxo de **admin resetar a senha de outro funcionário**~~ — resolvido na Fase 18
  (`PUT /api/usuario/{id}/senha`, Admin-only, sem exigir a senha atual).

---

## Fase 10 - Upload real de fotos ✅ CONCLUÍDA
### Objetivos
- ✅ Substituir o cadastro de foto por **URL de texto** por um **upload de arquivo de verdade**
  (o funcionário escolhe uma imagem do computador em vez de colar um link externo).

### Motivação
`POST /api/foto` só aceitava uma URL validada com `[Url]` — não existia upload real, e o frontend
ainda não tinha nenhuma tela para gerenciar fotos. Como o produto real é o funcionário da ONG
fotografando o animal e cadastrando na hora, faz mais sentido subir o arquivo direto do que exigir
que ele hospede a imagem em outro lugar primeiro.

### Entregáveis
- ✅ **`Common/Armazenamento/`** — `IArmazenamentoArquivos` + `ArmazenamentoArquivosLocal`: valida
  extensão (`.jpg .jpeg .png .webp .gif`), content-type (`image/*`) e tamanho máximo
  (`Armazenamento:TamanhoMaximoMb`, default 5MB, novo em `appsettings.json`); salva em
  `wwwroot/uploads/{subpasta}` com nome gerado (`Guid`, nunca o nome original do arquivo); expõe
  `Excluir` para apagar o arquivo físico.
- ✅ `DTOs/FotoCreateDto.cs` (URL) removido; `DTOs/FotoUploadDto.cs` (novo) recebe `AnimalId`,
  `Arquivo` (`IFormFile`), `Descricao`, `Principal`.
- ✅ `FotoModulo.CriarAsync` agora recebe `FotoUploadDto`, salva o arquivo via
  `IArmazenamentoArquivos` e grava a URL relativa gerada (`/uploads/animais/{guid}.jpg`) em
  `fotos.url` — a coluna e o schema não mudaram, só quem gera o valor. `ExcluirAsync` agora também
  apaga o arquivo físico correspondente.
- ✅ `FotoController.Criar` passa a ser `[Consumes("multipart/form-data")]` com `[FromForm]`.
- ✅ `Program.cs` ganhou `app.UseStaticFiles()` (serve `wwwroot/uploads` publicamente — fotos já são
  públicas via `GET /api/foto/animal/{id}`) e o registro de `IArmazenamentoArquivos`.
- ✅ `docker-compose.yml`: volume nomeado `onganimais_uploads` no serviço `api`, para persistir os
  arquivos enviados entre rebuilds do container (mesmo padrão do volume do Postgres).
- ✅ `FotoSeeder` não precisou mudar — sempre inseriu direto via SQL com URLs `placehold.co`, nunca
  passou pelo DTO/módulo.
- ✅ Frontend: `AnimalFotosComponent` (embutido no formulário de edição de animal) + componente
  reutilizável `UploadImagensComponent` (dropzone com upload múltiplo), catalogado no `/styleguide`.
- ✅ Cadastrar animal (`/admin/animais/novo`) redireciona para a tela de edição do animal recém-criado
  após salvar — é lá que a seção de fotos aparece (precisa de um `id` existente).
- ✅ **Bug corrigido**: excluir a foto principal deixava a galeria sem nenhuma principal (encontrado em
  teste manual). `FotoModulo.ExcluirAsync` agora promove automaticamente a foto mais recente restante
  do animal a principal, numa transação junto com o `DELETE`.

### Pendências conscientes (não resolvidas nesta fase)
- Sem redimensionamento/otimização de imagem no upload (o arquivo é salvo como enviado). Se o
  tamanho de página virar um problema real, considerar gerar thumbnails no backend.
- Armazenamento é em disco local (`wwwroot/uploads`) — não há suporte a um provedor de objeto
  (S3/Azure Blob) ainda; a interface `IArmazenamentoArquivos` foi desenhada para permitir trocar a
  implementação sem mexer no módulo, se isso virar necessidade.

---

## Fase 11 - Tela de Vacinas (frontend) ✅ CONCLUÍDA
### Objetivos
- ✅ Fechar a última entidade sem UI no admin: `vacinas` já tinha CRUD completo no backend, faltava
  só a tela (lista + form), seguindo o padrão de `animais`/`adocoes`.

### Entregáveis
- ✅ `VacinaListaComponent` (`/admin/vacinas`) — lista paginada com filtro por animal/nome;
  `VacinaFormComponent` (`/admin/vacinas/nova` e `/admin/vacinas/:id/editar`) — o campo `animal` só é
  editável na criação (`VacinaUpdateDto` não tem `animalId`, então fica desabilitado na edição).
- ✅ Primeiro uso de `MatDatepickerModule` no app (`dataAplicacao`/`proximaDose`) — exigiu
  `provideNativeDateAdapter()` em `app.config.ts` e um exemplo novo no `/styleguide`.
- ✅ Item "Vacinas" no menu do `admin-layout`.

### Bug encontrado e corrigido no processo
`GET /api/vacina` (e qualquer leitura de vacina) quebrava com `500` — `data_aplicacao`/`proxima_dose`
são colunas `DATE` no Postgres, mas `VacinaModel`/DTOs usavam `DateTime`. O Npgsql moderno lê `DATE`
como `DateOnly` nativamente, e o Dapper não conseguia converter esse `DateOnly` para `DateTime`
(`Object must implement IConvertible`) — um bug **pré-existente**, nunca exercitado porque não havia
tela nenhuma consumindo esses endpoints antes desta fase. Corrigido em duas partes:
- `VacinaModel`, `VacinaCreateDto`, `VacinaUpdateDto`, `VacinaRespostaDto`: `DateTime`/`DateTime?` →
  `DateOnly`/`DateOnly?` (tipo correto para uma data sem hora, alinhado com a coluna).
- Dapper também não sabia mapear `DateOnly` como **parâmetro** de saída (`INSERT`/`UPDATE`) —
  `DateOnlyTypeHandler`/`DateOnlyNulavelTypeHandler` novos em `Data/DateOnlyTypeHandler.cs`,
  registrados via `SqlMapper.AddTypeHandler` em `DatabaseConfig.AddDatabaseConfiguration`.
- Frontend: `VacinaFormComponent` envia/recebe as datas como `"yyyy-MM-dd"` (não
  `Date.toISOString()`, que inclui hora/fuso e o `DateOnly` do backend rejeita) — helpers privados
  `paraDataIso`/`deDataIso` no componente.

---

## Fase 12 - Autoatendimento de perfil (Meu Perfil) ✅ CONCLUÍDA
### Objetivos
- ✅ Dar ao funcionário uma forma de editar os próprios dados e trocar a própria senha, sem depender
  de outro funcionário/admin — fecha a pendência de "sem reset de senha" da Fase 9.

### Entregáveis
- ✅ `DTOs/UsuarioSenhaDto.cs` (`SenhaAtual`, `NovaSenha`) + `UsuarioModulo.AlterarSenhaAsync` —
  valida a senha atual via `BCrypt.Verify` antes de trocar (lança `RegraDeNegocioException` → 400
  se estiver errada).
- ✅ `PUT /api/usuario/me/senha` (`[Authorize]`) — opera sobre o **próprio** usuário autenticado,
  nunca sobre um `{id}` de terceiro. O id vem das claims do JWT (`ClaimTypes.NameIdentifier`/`sub`),
  não de um parâmetro de rota — primeiro endpoint do projeto a precisar ler "quem está logado" a
  partir do token em vez de um `id` explícito.
- ✅ Frontend: `PerfilComponent` (`/admin/perfil`) — card de dados pessoais (reaproveita
  `PUT /api/usuario/{id}` já existente) + card de troca de senha (senha atual/nova/confirmar,
  validação de senhas iguais no cliente). Item "Meu perfil" no sidenav do admin (junto dos demais
  módulos) e também no menu do usuário do `app-header` (desktop e mobile).

### Pendências conscientes (não resolvidas nesta fase)
- Atualizar nome/email aqui não atualiza o nome exibido no cabeçalho até o próximo login (não há
  refresh token — o nome vem decodificado do JWT antigo). O usuário é avisado disso no snackbar de
  sucesso.
- ~~Sem fluxo de admin resetar a senha de outro funcionário~~ — resolvido na Fase 18.

---

## Fase 13 - Rate limiting e higiene de repositório ✅ CONCLUÍDA

### Objetivos
- ✅ Rate limiting nativo do ASP.NET Core (`RateLimitConfig`, registrado em `Program.cs` com
  `app.UseRateLimiter()` depois do `UseStaticFiles` — fotos em `/uploads` não consomem cota)
  - Limite global por IP: 100 req/min (janela fixa)
  - `POST /api/usuario/login`: 5 req/min por IP (mitiga força bruta de senha)
  - `POST /api/adocao` (público): 10 req/min por IP (mitiga spam de solicitações)
  - Excedente recebe `429` no formato `ApiResponse` + header `Retry-After`
  - Limites configuráveis na seção `RateLimit` do appsettings
- ✅ `.gitignore` na raiz (build, `.vs/`, `*.user`, segredos, `wwwroot/uploads/`) e ajuste no do
  frontend (`.env`)

### Pendências conscientes
- Atrás de proxy reverso/load balancer, configurar Forwarded Headers (X-Forwarded-For) — sem isso
  o limite por IP enxerga o IP do proxy e todos os clientes dividem a mesma cota.
- O limitador é em memória (por instância) — se um dia houver múltiplas réplicas da API, cada uma
  tem a própria cota; para cota compartilhada seria preciso um store distribuído (ex.: Redis).

---

## Fase 14 - Endurecimento dos fluxos existentes ✅ CONCLUÍDA

### Objetivos
Auditoria dos fluxos implementados (jul/2026) apontou bugs e lacunas de produto. Nada de módulo
novo — esta fase melhora o que já existe: adoções, perfis de acesso, saúde do animal e alerta de
vacinas.

### 14.1 Adoções: múltiplas candidaturas + máquina de status
- ✅ **Nova semântica**: `POST /api/adocao` (público) **não reserva mais o animal** — ele continua
  `Disponivel` na vitrine e aceita várias candidaturas `Pendente` ao mesmo tempo. A reserva só
  acontece quando a ONG **aprova** uma candidatura. Motivação: no modelo antigo a 1ª solicitação
  (inclusive spam) escondia o animal do site e bloqueava outros interessados.
- ✅ **Whitelist de transições** (`AdocaoModulo.TransicoesPermitidas`): `Pendente → Aprovada/
  Recusada/Cancelada`; `Aprovada → Concluida/Recusada/Cancelada`; `Concluida → Cancelada`
  (devolução); `Recusada`/`Cancelada` são finais. Fora disso → `RegraDeNegocioException` (400).
  Repetir o status atual é permitido (atualiza só as observações).
- ✅ **Efeitos no animal** (em transação, protegidos contra corrida com `UPDATE ... WHERE status = ...`
  + checagem de linhas afetadas — rígido ao adquirir, tolerante ao liberar):
  - Aprovar → animal `Reservado` (400 se já não estiver `Disponivel` — outra aprovação ganhou).
  - Concluir → animal `Adotado` + **auto-recusa** das demais candidaturas pendentes do animal
    (mensagem `[Automático]` anexada às observações, sem apagar o texto do candidato).
  - Recusar/cancelar uma `Aprovada` → animal volta a `Disponivel`. Cancelar uma `Concluida`
    (devolução) → idem.
- ✅ **Dedup de adotantes por email** (pendência da Fase 8): reutiliza o registro existente
  (case-insensitive) atualizando nome/telefone. Anti-spam: mesmo email não abre duas candidaturas
  pendentes para o mesmo animal (400).
- ✅ **`DELETE /api/adocao/{id}` removido** — histórico de adoções é permanente; a fila é gerida só
  por mudança de status. Front: botão de excluir removido; o diálogo de status só oferece as
  transições válidas a partir do status atual (espelho da whitelist do backend).

### 14.2 Perfis de acesso Admin × Comum
- ✅ Coluna `usuarios.perfil` (`Admin`/`Comum`, CHECK) — script novo `007_alterar_usuarios_perfil.sql`
  (idempotente; promove o usuário ativo mais antigo a Admin se nenhum existir — anti-lockout),
  `001` e `000` atualizados. Enum `PerfilUsuario`.
- ✅ JWT carrega o perfil em duas claims: `ClaimTypes.Role` (alimenta `[Authorize(Roles)]`) e
  `"perfil"` (nome estável para o frontend decodificar). **Tokens antigos não têm a claim — todos
  precisam relogar após o deploy** (tratados como Comum pelo front).
- ✅ Endpoints de gestão de funcionários agora exigem Admin (`POST /registrar`, `GET` lista,
  `GET/{id}`, `PUT/{id}`, `DELETE/{id}`). `UsuarioRegistroDto`/`UpdateDto` ganharam `Perfil`
  (obrigatório); `RespostaDto` o expõe.
- ✅ **Novos endpoints de autoatendimento** (qualquer perfil, id via claims): `GET /api/usuario/me`
  e `PUT /api/usuario/me` (`UsuarioMeUpdateDto` só tem nome/email — de propósito, para um Comum
  não se promover/reativar). "Meu perfil" no front migrou para eles (antes usava o `GET`/`PUT` por
  id, que virou Admin-only).
- ✅ Front: `AuthService.ehAdmin()`, `adminGuard` em `/admin/usuarios/**`, item "Funcionários" e
  KPI de funcionários visíveis só para Admin, select de perfil no form (bloqueado ao editar a
  própria conta), coluna "Perfil" na lista.

### 14.3 Saúde do animal
- ✅ Colunas `animais.castrado`/`vermifugado` (`BOOLEAN NOT NULL DEFAULT FALSE`) — script
  `008_alterar_animais_saude.sql`, `002`/`000` atualizados. Propagado por Model → DTOs → SQLs do
  módulo; filtro `castrado` no `GET /api/animal`.
- ✅ Front: checkboxes no form do admin; selos "Castrado"/"Vermifugado" (tom musgo) na página
  pública do animal — só exibidos quando positivos.

### 14.4 Alerta de vacinas
- ✅ `VacinaFiltroDto` ganhou `proximaDoseDe`/`proximaDoseAte` (`DateOnly`, `yyyy-MM-dd`) e a
  ordenação aceita `proximaDose`.
- ✅ Dashboard: tile "Vacinas registradas" substituído por **"Doses de vacina atrasadas"**
  (`proximaDoseAte` = ontem) e **"Doses nos próximos 30 dias"** — ambos via `totalItens` dos GETs
  paginados (sem endpoint de estatísticas, conforme a regra do frontend).

### Migração de banco (necessária em bancos existentes)
```bash
psql -U postgres -d onganimais_dev -f Scripts/007_alterar_usuarios_perfil.sql
psql -U postgres -d onganimais_dev -f Scripts/008_alterar_animais_saude.sql
# ou reexecute o mestre (idempotente): psql -U postgres -f Scripts/000_criar_banco_e_tabelas.sql
```

### Pendências conscientes
- O backend não impede um Admin de se auto-excluir/rebaixar (a proteção é só no front, como antes).
- 403 de role sai com corpo vazio (padrão do ASP.NET), não no formato `ApiResponse` — o front
  esconde a UI, então não aparece no uso normal.
- ~~Devolução (`Concluida → Cancelada`) volta o animal direto para `Disponivel`~~ — resolvido na
  Fase 17: devolução agora manda o animal para `EmTratamento` (triagem manual).

---

## Fase 15 - Ficha do animal (frontend) ✅ CONCLUÍDA

### Objetivos
- ✅ Cumprir de verdade o Objetivo 3 da proposta extensionista ("histórico de cada animal em um
  único lugar"): antes, ver "tudo do Rex" exigia abrir `/admin/vacinas` e `/admin/adocoes` e
  filtrar por animal em cada uma. Nada de backend novo — a ficha só consome endpoints existentes.

### Entregáveis
- ✅ **`AnimalFichaComponent`** (`/admin/animais/:id`, rota nova — precisa vir depois de
  `animais/novo`, pois `:id` também casaria com "novo"): cabeçalho de identidade sempre visível
  (foto principal, nome, status, espécie·sexo·porte, idade, selos castrado/vermifugado/inativo,
  botões Editar e Página pública; classe `.etiqueta` do design system) + abas (`MatTabsModule`,
  primeiro uso no app):
  - **Resumo** — descrição completa + metadados (cadastro, situação, saúde).
  - **Fotos** — reutiliza `AnimalFotosComponent` (o mesmo do form de edição).
  - **Vacinas** — carteira de vacinação via `GET /api/vacina/animal/{id}`; dose vencida destacada
    em vermelho e dose nos próximos 30 dias em alerta (comparação de strings `"yyyy-MM-dd"`);
    botão "Registrar vacina" abre `/admin/vacinas/nova?animalId=X` com o animal pré-selecionado
    (`VacinaFormComponent` ganhou o input de query param `animalId`, só válido na criação).
  - **Candidaturas** — `GET /api/adocao?animalId=X` com contato do adotante e contador de
    pendentes; alterar status reutiliza o `AdocaoStatusDialogComponent` e recarrega a ficha
    inteira (aprovar/concluir também muda o status do animal).
- ✅ Aba ativa persistida no query param `?aba=` (F5/deep-link preservam a aba).
- ✅ Pontos de entrada: nome do animal linka para a ficha na lista de animais, na lista de adoções
  e na prévia de pendentes do dashboard (adoções apontam para `?aba=candidaturas`); a lista de
  animais ganhou ação "Ficha completa". Cadastrar animal agora redireciona para a ficha em
  `?aba=fotos` (antes ia para a tela de edição); salvar edição volta para a ficha.

### Descoberta técnica no processo
- O alias `@if (expr; as x)` **não funciona em `@else if`** no Angular 19 (NG9 "Property does not
  exist") — o padrão é aninhar um `@if` dentro do `@else`. Documentado na documentação interna do frontend.

### 15.2 Cadastro e edição unificados na ficha
Follow-up da mesma fase: a ficha virou **o lugar único do animal** — `AnimalFormComponent` e a
rota `animais/:id/editar` foram removidos.
- ✅ **Edição in-place**: botão "Editar" na ficha (ou `?editar=1`, usado pelo lápis da lista)
  habilita os campos no próprio layout — nome/status/espécie/sexo/porte/idade viram inputs no
  cabeçalho e descrição/saúde/situação na aba Resumo (a ficha pula para essa aba ao editar); as
  ações do cabeçalho viram Salvar/Cancelar/Excluir. Nada de tela de formulário separada na edição.
- ✅ **Criação na ficha**: `/admin/animais/novo` carrega o mesmo componente em modo criação (só o
  formulário — as abas precisam de um id). Fluxo pensado para o funcionário: só 4 campos
  obrigatórios (nome/espécie/sexo/porte), status já em "Disponível", dica visível de que as fotos
  vêm na sequência e botão **"Cadastrar e adicionar fotos"** que cai direto na aba Fotos da ficha
  do animal recém-criado.
- ✅ Menos um fluxo para manter: um componente a menos, uma rota a menos, e o funcionário nunca sai
  da ficha para nenhuma operação do animal (exceto registrar vacina, que já abre pré-preenchida).

### 15.3 KPIs do dashboard abrem as listas já filtradas
- ✅ `StatTileComponent` ganhou o input opcional `queryParams`; cada KPI do dashboard agora leva
  para a lista de destino **com o mesmo filtro que gerou o número**: "Animais disponíveis" →
  `?status=Disponivel&ativo=true`; "Adoções pendentes" → `?status=Pendente`; "Doses atrasadas" →
  `?proximaDoseAte=ontem`; "Próximos 30 dias" → `?proximaDoseDe=hoje&proximaDoseAte=hoje+30`;
  "Funcionários ativos" → `?ativo=true`.
- ✅ As listas leem os query params via `ActivatedRoute.snapshot` ao iniciar (patch no form de
  filtros com `emitEvent: false`, antes da primeira busca). A lista de vacinas ganhou **filtros de
  próxima dose (de/até)** na UI (datepickers — antes esses filtros só existiam no backend); quando
  chegam pela URL, a ordenação padrão vira `proximaDose` ascendente (mais urgente primeiro).
- ✅ Styleguide atualizado (seção do stat tile documenta o novo input).

### 15.4 Fluxo do animal: miniaturas, alertas e reaplicação de vacina
- ✅ **Miniatura na lista de animais** — coluna de foto (mobile e desktop) usando o
  `fotoPrincipalUrl` que a listagem já trazia; placeholder com ícone quando não há foto.
- ✅ **Badge de candidaturas pendentes na lista de animais** — `AnimalRespostaDto` ganhou
  `candidaturasPendentes` (subquery de `COUNT` em `adocoes`, populada **só** na listagem
  administrativa `ListarPaginadoAsync` — as respostas públicas seguem com `0`). O badge ao lado
  do nome abre a ficha na aba Candidaturas; mostra à equipe em qual animal há interessados
  esperando. Client TS regenerado.
- ✅ **Alerta de dose atrasada na ficha** — selo vermelho no cabeçalho ("N doses de vacina
  atrasadas") e pontinho de alerta na label da aba Vacinas, computados das vacinas já carregadas
  (nenhuma chamada extra).
- ✅ **Ação "Reaplicar" vacina** — nas linhas de vacina da ficha e da lista, abre
  `/admin/vacinas/nova?animalId=X&nome=...&veterinario=...` com o form pré-preenchido e a data de
  aplicação sugerida como hoje; sobra digitar só a próxima dose.
- ✅ **Retorno por origem (`?origem=ficha`)** — registrar/reaplicar/editar vacina e registrar
  candidatura a partir da ficha voltam para a **ficha do animal** (aba certa) ao
  salvar/excluir/cancelar, em vez de cair na lista geral; sem o param, os forms voltam para a
  lista como antes. A aba Candidaturas ganhou o botão **"Registrar candidatura"** (adoção por
  telefone/presencial; só para animal `Disponivel`), com o animal pré-selecionado.

---

## Fase 16 - Auditoria e monitoramento de segurança ✅ CONCLUÍDA

### Objetivos
- ✅ Registrar **quem fez o quê e quando** nas operações administrativas (o sistema não guardava
  qual funcionário aprovou/recusou uma adoção ou desativou uma conta) e nos eventos de segurança
  (tentativas de login) — trilha consultável pelo Admin, não só log técnico no console.

### Entregáveis
- ✅ **Tabela `auditoria`** (`Scripts/009_criar_tabela_auditoria.sql`, incluído no `000`) —
  **imutável**: a aplicação só INSERE (sem UPDATE/DELETE; sem endpoints de escrita). Colunas:
  operador (`usuario_id` FK `ON DELETE SET NULL` + `usuario_nome` **snapshot**, para o histórico
  sobreviver à exclusão da conta), `categoria` (CHECK: Seguranca/Adocao/Animal/Usuario), `acao`,
  `entidade_id`, `detalhes`, `ip`.
- ✅ **`Common/Auditoria/`** — `ContextoOperador` (id/nome do funcionário via claims do JWT + IP,
  usando `IHttpContextAccessor`, novo no projeto) e `AcoesAuditoria` (constantes dos nomes de ação).
  Os módulos de negócio **não mudaram de assinatura**: só o `AuditoriaModulo` conhece o contexto.
- ✅ **`AuditoriaModulo`** — `RegistrarAsync` (conexão própria), sobrecarga com
  `IDbConnection`/`IDbTransaction` (grava **na transação do chamador** — commit/rollback juntos) e
  `RegistrarSeguroAsync` (tolerante: falha vira `LogWarning`, nunca quebra o fluxo — usado nos
  eventos de segurança e nos módulos sem transação). `ListarPaginadoAsync` com filtros
  categoria/usuário/busca/período (`DataDe`/`DataAte`, `DateOnly`).
- ✅ **Eventos de negócio**: transições de adoção (`AdocaoAprovada`/`Recusada`/`Concluida`/
  `Cancelada` + `CandidaturasAutoRecusadas` com contagem, na mesma transação dos efeitos no animal),
  `CandidaturaCriada` (público, operador nulo), `AnimalCriado`/`AnimalExcluido`,
  `FuncionarioCriado`/`Atualizado` (com diff: perfil X → Y, conta desativada...)/`Excluido`,
  `SenhaAlterada`.
- ✅ **Eventos de segurança**: `LoginSucesso`, `LoginFalhou` (email inexistente ou senha errada),
  `LoginContaInativa` — com IP e email tentado; `RateLimitLoginExcedido` no `OnRejected` do rate
  limiter (**só** para o path do login, para um flood não inflar a tabela).
- ✅ **`GET /api/auditoria`** (`[Authorize(Roles = Admin)]`) — único endpoint da entidade
  (somente leitura). Ordenação whitelist: `data` (default, desc), `categoria`, `acao`, `usuario`.
- ✅ **Frontend**: tela `/admin/auditoria` (`AuditoriaListaComponent`, atrás do `adminGuard`, item
  "Auditoria" no sidenav só para Admin) — lista paginada com filtros de busca/categoria/período
  (datepickers, datas `"yyyy-MM-dd"`), ordenada da mais recente para a mais antiga; ações com
  rótulos amigáveis, candidaturas públicas exibidas como "Público". Client regenerado (`npm run api`).

### Decisões de projeto
- Auditoria **explícita nos módulos** (não filtro genérico nem trigger de banco): registros com
  semântica ("status: Pendente → Aprovada") e na mesma transação do efeito, seguindo a regra de
  que toda regra de negócio vive no módulo.
- Vacinas e fotos **não** são auditadas por ora (baixo valor × ruído); acrescentar exige só uma
  chamada a `RegistrarSeguroAsync` + novo valor no CHECK de categoria.

### Migração de banco (necessária em bancos existentes)
```bash
psql -U postgres -d onganimais_dev -f Scripts/009_criar_tabela_auditoria.sql
# ou reexecute o mestre (idempotente): psql -U postgres -f Scripts/000_criar_banco_e_tabelas.sql
```

### Pendências conscientes
- Sem expurgo/retenção: a tabela cresce indefinidamente (ok no volume de uma ONG; revisar se
  `LoginSucesso` virar ruído).
- O IP registrado tem a mesma ressalva do rate limiting: atrás de proxy, configurar Forwarded Headers.

---

## Fase 17 - Devolução com triagem + histórico do adotante ✅ CONCLUÍDA

### Objetivos
- ✅ **Devolução não volta mais direto para a vitrine** (pendência da Fase 14): um animal devolvido
  precisa de avaliação antes de ser anunciado de novo.
- ✅ **Histórico do adotante no admin**: com o dedup por email (Fase 14), a mesma pessoa acumula
  candidaturas — mas a equipe não tinha como ver esse histórico ao decidir uma aprovação
  (devoluções anteriores são o principal red flag).

### Entregáveis
- ✅ `Concluida → Cancelada` (devolução) agora deixa o animal em **`EmTratamento`** (status que já
  existia no enum/CHECK — sem script novo); a equipe o libera manualmente para `Disponivel` na
  ficha quando estiver pronto. Recusar/cancelar uma `Aprovada` segue voltando direto para
  `Disponivel` (o animal só estava reservado). Mudança em `AdocaoModulo.AplicarEfeitosNoAnimalAsync`.
- ✅ `GET /api/adocao` ganhou o filtro **`adotanteId`** (`AdocaoFiltroDto`).
- ✅ `AdocaoRespostaDto.foiDevolvida` — derivado da **trilha de auditoria** da Fase 16 (evento
  `AdocaoCancelada` cuja transição partiu de `Concluida`): não foi preciso nova coluna nem tabela
  de histórico de status. Limitação consciente: devoluções anteriores à Fase 16 (sem auditoria)
  aparecem como `false`.
- ✅ Frontend: **`AdotanteHistoricoDialogComponent`** — diálogo somente leitura com todas as
  candidaturas do adotante (animal com link para a ficha, status, data, tag vermelha "Devolução")
  e alerta "já devolveu N animais" quando aplicável. Aberto pelo **nome do adotante** na lista de
  adoções e na aba Candidaturas da ficha do animal. Client regenerado.

---

## Fase 18 - Reset de senha por admin ✅ CONCLUÍDA

### Objetivos
- ✅ Fechar a pendência das Fases 9/12: um funcionário que esquecesse a própria senha ficava
  trancado para sempre (o autoatendimento `PUT /me/senha` exige a senha atual, e não havia
  alternativa administrativa).

### Entregáveis
- ✅ **`PUT /api/usuario/{id}/senha`** (`[Authorize(Roles = Admin)]`) — Admin define uma nova senha
  para outro funcionário **sem exigir a senha atual** (a confirmação de identidade é o perfil Admin
  de quem opera). `UsuarioResetSenhaDto` (só `NovaSenha`, 6–100) + `UsuarioModulo.ResetarSenhaAsync`
  (`UPDATE ... RETURNING nome, email` — o RETURNING identifica o alvo para a auditoria).
- ✅ **Auditoria**: nova ação `SenhaResetada` (categoria `Usuario`) — registra quem resetou a senha
  de quem (operador vem do `ContextoOperador`, alvo vai nos detalhes). Distinta de `SenhaAlterada`
  (autoatendimento).
- ✅ **Frontend**: botão "Resetar senha" (`lock_reset`) na coluna de ações da lista de funcionários
  (`/admin/usuarios`, Admin-only por rota) abre o `UsuarioResetSenhaDialogComponent` — nova senha +
  confirmação (validador de grupo `senhasIguais`), toggle de visibilidade, aviso para comunicar a
  senha por canal seguro. Desabilitado na própria conta (o caminho é "Meu perfil", que exige a
  senha atual). Rótulo "Senha resetada por admin" na tela de auditoria. Client regenerado
  (`npm run api`).

### Decisões de projeto
- Sem senha temporária gerada nem troca obrigatória no primeiro login — o Admin digita a nova senha
  e informa ao funcionário, que pode trocá-la em "Meu perfil". Simples e suficiente para o porte da
  equipe; se virar necessidade, um flag `senha_temporaria` seria o próximo passo.

### Endurecimento posterior
- ✅ **Admin não reseta a própria senha pela API**: `ResetarSenhaAsync` recebe o id do operador
  (claims do JWT) e recusa (400) `id == operador` — senão um token de admin roubado trocaria a
  senha sem conhecer a atual, contornando o `PUT /me/senha`. A própria senha só muda por esse fluxo.
- ✅ **Admin não rebaixa, desativa nem exclui a própria conta pela API** (dez/2026, achado da
  bateria de testes): antes só a tela impedia. `AtualizarAsync`/`ExcluirAsync` recebem o id do
  operador e recusam (400) a própria conta; também recusam tirar o acesso do **último
  administrador ativo** (cobre o Admin rebaixado que ainda tem token válido).
- ✅ **Email de funcionário sem diferenciar maiúsculas** (dez/2026, achado da bateria de testes):
  `Ana@ong.org` e `ana@ong.org` viravam duas contas, e o login com a 1ª letra maiúscula (teclado
  do celular) falhava. O módulo grava em minúsculas e compara por `LOWER(email)`; script `013`
  normaliza os emails existentes e cria o índice único em `LOWER(email)`.
- ✅ **Chave JWT de exemplo barrada fora de Development**: `AddJwtAuthentication` recebe o ambiente
  e não sobe com `JwtSettings:SecretKey` começando em `SuaChave` (o placeholder do
  `appsettings.json`, que é público no repositório). Em produção, definir `JwtSettings__SecretKey`.
- ✅ **`Microsoft.OpenApi` fixado em 2.9.0** (corrige `GHSA-v5pm-xwqc-g5wc`, patch a partir da 2.7.5).
  ⚠️ Não subir para 2.10+ sem conferir o spec: versões mais novas emitem `"enum": [null]` em campos
  `object` anuláveis e o client gerado ganha um enum vazio em `api-response-of-object.ts`.

---

## Fase 19 - Exclusão de animal com vínculos ✅ CONCLUÍDA

### Objetivos
- ✅ Antes, excluir um animal com adoções, vacinas ou fotos vinculadas só dava erro (as FKs não
  têm `CASCADE`) e não havia como concluir a exclusão. Agora o painel avisa o que existe vinculado
  e, com confirmação, exclui tudo.

### Entregáveis
- ✅ **`GET /api/animal/{id}/vinculos`** — contagens de adoções/vacinas/fotos (`AnimalVinculosDto`,
  `PossuiVinculos` calculado); 404 se o animal não existe.
- ✅ **`DELETE /api/animal/{id}?excluirVinculos=true`** — sem a flag e com vínculos continua 400
  (mensagem de negócio). Com a flag: transação apagando adoções → vacinas → fotos → animal;
  arquivos das fotos removidos do disco **só após o commit** (`IArmazenamentoArquivos.Excluir`).
- ✅ **Auditoria**: `AnimalExcluido` passa a registrar as contagens apagadas nos detalhes.
- ✅ **Frontend**: `ConfirmDialogComponent` ganhou `itens` (ícone + texto) e `rodape`; a ficha do
  animal consulta os vínculos antes de abrir a modal e lista só o que existe. Variante catalogada
  no `/styleguide`. Client regenerado (`npm run api`).

### Decisões de projeto
- ⚠️ **Exceção ao "histórico de adoções é permanente" (Fase 14)**: excluir o animal apaga as
  adoções dele. É deliberado (pedido do produto) e protegido pela modal de confirmação, que avisa
  "o histórico será perdido". O adotante (tabela `adotantes`) permanece. Se o histórico voltar a
  ser sensível, o caminho é bloquear a exclusão quando houver adoção `Aprovada`/`Concluida` e
  oferecer só "desativar" (`ativo = false`) o animal.
- Validado em banco descartável: sem flag → 400 e nada apagado; com flag num animal com 2 adoções,
  2 vacinas e 2 fotos → 0 registros órfãos e auditoria com as contagens.

---

## Fase 20 - Revisão do tratamento de erros + ocultar áreas restritas ✅ CONCLUÍDA

### Entregáveis
- ✅ **Login com exceção própria** (`CredenciaisInvalidasException` → 401). `UnauthorizedAccessException`
  (que o .NET também lança em falha de permissão de arquivo) deixa de virar 401 — cai no 500
  genérico, sem expor caminho do disco nem derrubar a sessão do usuário no front.
- ✅ **401/403 do JWT no formato `ApiResponse`** (`JwtBearerEvents` em `AuthConfig`); o **403 vira
  404** "Recurso não encontrado." — quem não tem o perfil não descobre que o endpoint existe.
- ✅ **`UNIQUE` violado por corrida** (`PostgresException 23505`) → 400 em vez de 500.
- ✅ **Frontend**: página 404 (`NaoEncontradoComponent`) para URL desconhecida **e** para `/admin/**`
  sem acesso (guards com `skipLocationChange`; token expirado ainda vai ao login); 401 de senha
  errada não aciona mais o fluxo de sessão expirada (aninhava o `returnUrl`); KPIs do dashboard
  mostram "—" em erro (antes 0); fichas distinguem "não encontrado" de erro do servidor.

---

## Fase 21 - Telemetria com OpenTelemetry ✅ CONCLUÍDA

### Entregáveis
- ✅ **`TelemetriaConfig`** (`Configurations/`): traces (requisições HTTP + queries do PostgreSQL via
  `Npgsql.OpenTelemetry`), métricas (ASP.NET Core/Kestrel/rate limiter, pool do Npgsql, runtime) e
  logs correlacionados ao trace, exportados por **OTLP**. Liga só se `OTEL_EXPORTER_OTLP_ENDPOINT`
  estiver configurado. `/uploads`, `/swagger` e favicon não geram trace (continuam nas métricas).
- ✅ Erros 500 registram a exceção na span da requisição (`ExceptionHandlingMiddleware`).
- ✅ **Aspire Dashboard** no `docker-compose.yml` (`http://localhost:18888`, OTLP gRPC no host em
  `4317`) para desenvolvimento; `appsettings.Development.json` já aponta para ele.
- ✅ Validado: traces por template de rota, SQL com placeholders (sem valores), métricas e logs
  chegando ao painel.

### Decisões de projeto
- Variáveis padrão `OTEL_*` em vez de seção própria no appsettings: trocar de destino (Grafana
  Cloud, Azure Monitor, SigNoz) é só configurar endpoint/protocolo/headers, sem mudar código.
- O Aspire Dashboard guarda tudo em memória e roda sem login — **só para dev**. Produção precisa de
  um backend persistente (sugestão: Grafana Cloud, plano grátis).
- LGPD: nada de email/telefone na telemetria — mantenha logs e tags novas sem dado pessoal.

---

## Fase 22 - Otimização das fotos ✅ CONCLUÍDA

### Entregáveis
- ✅ **`OtimizadorImagens`** (SixLabors.ImageSharp 3.1.x): todo upload vira WebP principal
  (≤ 1600px) + miniatura `-mini` (≤ 480px); original nunca é guardado. Corrige rotação do EXIF,
  remove EXIF/XMP/IPTC (GPS), mantém o perfil ICC, recusa não-imagem e resolução > 50 MP.
- ✅ Limite de envio 5MB → **15MB** (foto de celular era recusada; o que fica salvo é bem menor).
- ✅ **Fotos antigas** convertidas ao iniciar a API (`OtimizacaoFotosAntigasService`, idempotente).
- ✅ **Cache longo** em `/uploads` (`max-age=31536000, immutable`).
- ✅ Correção: `wwwroot` criado na subida (sem ele, fotos enviadas davam 404 até reiniciar).
- ✅ **Frontend**: `urlMiniatura()` em cards, listas, cabeçalhos de ficha e grade do admin; upload
  aceita 15MB.

### Ganho medido (benchmark com o código de produção)
- 14 fotos reais já enviadas: **3,03 MB → 558 KB** nas principais (−82%) e **237 KB** nas
  miniaturas (−92%) — é o peso das fotos da página `/adotar` com esse acervo.
- Fotos de câmera de celular (12 MP, JPEG q95 + EXIF): **11,3 MB → 935 KB** (−92%) nas
  principais e **113 KB** nas miniaturas (−99%). ~0,6 s de processamento por foto de 12 MP.
- Ponta a ponta via API: upload de 4 MB salvo como 222 KB + 26 KB, servido como `image/webp` com o
  cache longo; GPS removido e rotação aplicada conferidos; conversão de fotos antigas testada em
  banco descartável (14 convertidas, externa ignorada, 2ª execução sem alterações).

### Decisões de projeto
- ImageSharp **3.1.x, não 4.x**: a 4.x exige chave de licença validada no build (Release falha sem
  ela). A 3.1.x é Apache 2.0 para organização sem fins lucrativos.
- Miniatura por **convenção de nome**, sem coluna nova: banco e contrato da API intactos.
- WebP já pequeno pode crescer um pouco ao ser reprocessado (visto: 42 → 49 KB numa foto de
  601×510) — aceito, porque a remoção de metadados exige regravar o arquivo.

### Ajuste pós-entrega (carrossel grande da home)
- Fotos ficavam borradas no carrossel do desktop: o acervo atual é 800×600 (originais já
  pequenos) e o carrossel pede ~1600px reais em tela com escala de 150%. Principal das fotos novas
  passou para **2048px / WebP q85** (~290 KB médio numa foto de 12 MP, ainda −84% do original). Fotos
  antigas não recuperam detalhe: no desktop, a home detecta a falta de resolução e mostra a foto
  inteira sobre um fundo desfocado dela mesma, em vez de esticar. Recomendado: reenviar as fotos
  originais do celular.
- ⚠️ **Segurança:** a ImageSharp 3.1.12 tem 5 vulnerabilidades conhecidas (3 altas, 2 médias),
  corrigidas só na 4.1.2. Exposição real: HistogramEqualization e codificadores TIFF não são usados;
  BigTIFF bloqueado restringindo a decodificação a JPEG/PNG/WebP/GIF; **resta** ICC malicioso (média,
  DoS por memória), só por funcionário logado. Pendente decidir: ImageSharp 4.x com chave de
  licença da Six Labors, ou trocar de biblioteca (ex.: SkiaSharp, MIT).

### Troca para NetVips (libvips) ✅
- ✅ `OtimizadorImagens` reescrito com **NetVips 3.2 / libvips 8.18** (MIT + LGPL, open source);
  ImageSharp removida — `dotnet list package --vulnerable` sem nenhum pacote vulnerável.
- ✅ Mesmo comportamento: 2 versões WebP, rotação, sem metadados (GPS), cor convertida para sRGB
  (antes só preservava o ICC), GIF estático, limite de megapixels, só JPEG/PNG/WebP/GIF (agora
  bloqueado na própria libvips — o TIFF nem chega a ser interpretado).
- ✅ **Novo:** JPEG truncado (upload interrompido) é recusado — a ImageSharp e a libvips padrão
  aceitavam e completavam com cinza.
- **Medido** (mesmas fotos e código): **2,3–2,8× mais rápida** (fotos reais 237 → 86 ms; 12 MP em
  2048px 975 → 427 ms); tamanhos equivalentes (principal de 12 MP +8% em 2048/q85, miniaturas iguais).
- ✅ Testado no **Docker** (imagem real, Release, Ubuntu 24.04): upload de 4 MB → 631 KB + 27 KB,
  truncado e TIFF disfarçado recusados. Imagem da API: 346 → 404 MB (libvips nativa; ~19 MB são a
  versão Windows, removível publicando com `-r linux-x64`).

---

## Fase 23 - Imagens responsivas (escada de larguras + srcset) ✅ CONCLUÍDA

### Entregáveis
- ✅ **Backend:** cada foto vira `{guid}-{largura}.webp` em **480/800/1200/1600/2048** (por largura,
  só até a largura da original); coluna `fotos.larguras INTEGER[]` (script `010`, também no `000` e
  no compose); DTOs com `Larguras`/`FotoPrincipalLarguras`/`FotoAnimalLarguras`; foto principal por
  `LEFT JOIN LATERAL`; geração com **1 decodificação** (−24% de tempo em 12 MP); conversão
  automática das fotos antigas (formatos das Fases 10 e 22) ao iniciar a API.
- ✅ **Front:** diretiva `appFoto` (src + srcset; o navegador escolhe pela tela) em todas as fotos,
  com `sizes` medido por tela; prioridade de carregamento só na imagem LCP; carrossel monta só o
  slide atual e os vizinhos; rodapé estável (`min-height` no `<main>`). Catalogado no `/styleguide`.
- ✅ **Infra:** Dockerfile publica `-r linux-x64` (só a libvips de Linux) e `.dockerignore` deixa
  de embutir `wwwroot/uploads/` do desenvolvimento — imagem 404 → 374 MB. Compose monta 001–010
  (antes faltavam 007–009).

### Como foi medido
Ambiente isolado (cópia do banco de dev em Postgres descartável + cópia das fotos + 6 fotos de
câmera de 12 MP como foto principal), build de **produção** do front, **Lighthouse 12** (celular:
Moto G simulado em 4G lento; computador: preset desktop), home e `/adotar`, média de 2 execuções.

| Página / perfil | Nota antes → depois (→ c/ gzip) | LCP antes → depois (→ c/ gzip) | Fotos antes → depois | CLS antes → depois |
|---|---|---|---|---|
| Home / celular | 55 → 63 (→ 79) | 13,5 → 9,0 s (→ 4,8 s) | 1.632 → 251 KB | 0,20 → 0,01 |
| Home / computador | 78 → 89 (→ 98) | 2,5 → 2,0 s (→ 1,2 s) | 1.195 → 523 KB | 0,15 → 0,00 |
| /adotar / celular | 52 → 63 (→ 79) | 8,1 → 8,5 s (→ 4,5 s) | 134 → 203 KB* | 0,21 → 0,02 |
| /adotar / computador | 88 → 92 (→ 98) | 1,5 → 1,7 s (→ 1,0 s) | 134 → 203 KB* | 0,15 → 0,00 |

\* Mais KB que a miniatura antiga porque a foto agora é a certa para a tela (antes, 360px de largura
em foto em pé, borrada no celular e no desktop). "c/ gzip" = mesmo build servido com compressão,
como um servidor de produção faz — o JS cai de ~1 MB para ~350 KB e é o que mais pesa no celular.

### Decisões de projeto
- A 1ª versão da escada era por **lado maior** (480/960/1440/2048): numa foto em pé as larguras
  viravam 360/720/1080 e o celular do teste (precisa de 721px) pulava para 1080 — o `/adotar` no
  celular ficou **mais pesado** que antes (972 KB × 134 KB). Corrigido com a escada por largura e
  mais degraus, `sizes` real do card e prioridade alta só no 1º card.
- Mudar `TamanhosPx` não reprocessa fotos já convertidas (só `larguras` vazio).
- Card de `/adotar` declara `sizes` 50vw na coluna única do celular (densidade efetiva ~1,5×):
  com 100vw os 7 cards (todos dentro da distância de pré-carregamento) baixavam a de 800px cada
  (~700 KB) e atrasavam o LCP no 4G. O carrossel da home mantém a densidade total.
- **Pendente (deploy):** servir o front com compressão (gzip/brotli) — é o maior ganho restante no
  celular (nota 63 → 79), configuração do servidor/CDN que hospedar o front.

---

## Fase 24 - Configurações da ONG (painel de customização) 🚧 EM ANDAMENTO

Objetivo: cada ONG customiza o sistema sem mexer em código — ex.: ONG só de gatos (espécies
atendidas, sem porte), dados reais de contato/identidade, textos da home, regras de adoção.

### Entregáveis
- ✅ **Banco:** script `011_criar_tabela_configuracoes_ong.sql` — tabela de **linha única**
  (`id` fixo em 1 + `CHECK`), colunas tipadas com `CHECK` (espécies restritas ao enum, WhatsApp só
  dígitos, status do devolvido `EmTratamento`/`Disponivel`), listas de conteúdo em `JSONB`; linha
  inicial = comportamento atual. Categoria de auditoria `Configuracao` (CHECK recriado no `011`;
  `009` atualizado para banco novo). No `000` e no compose.
- ✅ **Backend:** `ConfiguracaoOngModel`, DTOs (`Publica`, `Resposta` (Admin), `Update`,
  `PassoAdocaoDto`, `FormaAjudarDto`), `ConfiguracaoModulo`, `ConfiguracaoController`
  (`GET /publica` público; `GET`/`PUT` Admin). Permissão em **duas camadas**: `[Authorize(Roles =
  Admin)]` + revalidação do perfil **no banco** (`AcessoNegadoException` → 404, auditado como
  `AcessoAdminNegado`). Alterações auditadas campo a campo (`ConfiguracaoAtualizada`).
- ✅ **Removidas (dez/2026, script `017`):** pausa de candidaturas (`aceitar_candidaturas` +
  `aviso_candidaturas_pausadas`) e espécies atendidas (`especies_habilitadas`) — o site sempre
  aceita candidaturas e oferece todas as espécies.
- ⏳ **Aplicar nas regras:** `animais.porte` aceitar
  `NULL` para espécies sem porte; `AdocaoModulo` respeitar
  `multiplas_candidaturas`, `recusar_pendentes_ao_concluir`, `status_animal_devolvido` e
  `telefone_obrigatorio`.
- ✅ **Frontend (1ª etapa — Identidade/contato + Página inicial — a parte da página inicial foi
  removida em dez/2026, ver o fim desta fase):** client regenerado;
  `ConfiguracaoOngService` carregado no `provideAppInitializer` (substitui o `ong.config.ts`,
  removido) + `TituloOngStrategy` (nome da ONG no título das abas); home, cabeçalho, rodapé,
  sidenav e página do animal leem a configuração (contato vazio some; bloco **"Doe"** com PIX e
  botão copiar). Tela `/admin/configuracoes` (`adminGuard`, só Admin no menu) com abas,
  listas editáveis de passos/cards e barra de Salvar fixa. Rótulos de auditoria novos.
  Testado em ambiente isolado com Chrome headless (22 verificações: carregar, editar, salvar,
  validação levando à aba com erro, desfazer, reflexo na home desktop/celular, sem erro de JS).
- ✅ **Máscara de telefone** (`appTelefone` + `telefoneValidator`) nos 3 campos de telefone.
- ✅ **Aparência (2ª etapa — removida em dez/2026, ver o fim desta fase):** script `012` (`paleta`, `logo_larguras`, `favicon_url`,
  `icone_app_url`); enum `PaletaCores`; logo por upload (`POST`/`DELETE /api/configuracao/logo`,
  Admin + revalidação no banco antes de gravar arquivo) — escada WebP + favicon PNG 64 + ícone de
  atalho PNG 180 gerados pela libvips (`GerarIconesAsync`: quadrado, fundo transparente, sem
  cortar); arquivo antigo apagado só depois do commit. Front: aba "Aparência" com upload do logo
  e 5 paletas prontas (`core/config/paletas.ts` — tokens `--cor-*` + variáveis `--mat-sys-*`,
  contraste WCAG conferido) com **prévia ao vivo**; `app-logo-ong` no cabeçalho/painel/rodapé;
  favicon e `theme-color` trocados em tempo real. Catalogado no `/styleguide`. Testado: 30
  verificações na API (permissões, PNG 64×64 RGBA, troca/remoção limpam arquivos, inválidos sem
  órfão, Admin rebaixado não grava arquivo) + 23 no navegador (upload, favicon, prévia e
  descarte ao sair, salvar, recarregar, remover). Decisão: **paletas prontas** em vez de cor livre
  (garante contraste e identidade); título do site = nome da ONG.
- ✅ **Novo estilo do Figma (branch `novo-estilo`, out/2026)** — importado pelo MCP do Figma
  (frames "Home desktop"/"Home mobile"), em 3 etapas:
  1. **Tokens:** paleta framboesa (destaque único) + marfim/kraft, Nunito Sans, tema do Material
     reapontado para os tokens (acompanha as 5 paletas), contraste WCAG conferido em todas.
  2. **Componentes compartilhados:** `.etiqueta` redesenhada (cantos cortados, furo com aro,
     variantes `--lateral`/`--pendurada`/`--destaque`/`--tom-N`), `app-carimbo` (passos),
     `.link-acao`, botões com cantos de 12px, ícones **Material Symbols** finos baixando só os
     usados (`icon_names`, ~9 KB) com checagem no build (`scripts/verificar-icones.mjs`).
  3. **Layout:** cabeçalho (atalhos das seções da home + menu; offset da rolagem por âncora),
     rodapé e home (hero em duas colunas com a etiqueta pendurada por um barbante, carimbos em
     "Como adotar", cards-etiqueta + "Doe", contato com rótulos). Testado em ambiente isolado com
     Chrome headless (1280, 1000, 820, 390 e 320px): 35 verificações — medidas do Figma, nenhum
     ícone como texto, sem rolagem horizontal, atalhos, copiar PIX, modal do animal, sem erro de JS.
  4. **Modal do animal** (frames "Amora · Desktop/Celular", 4 estados): tela inteira no celular,
     900px no desktop; galeria + etiqueta com os dados; formulário, confirmação e aviso de
     indisponível (com link "Conhecer outros animais"); selo de status com ponto (texto escuro —
     resolve o contraste baixo do selo colorido no site público). A página `/animais/:id` herda
     o mesmo conteúdo. Testado: 35 verificações (4 estados × desktop/celular, X e link fecham a
     modal, sem erro de JS). Implementado só com 3 das 8 capturas (limite do MCP do Figma no
     plano Starter) + a estrutura do arquivo.
     Revisada depois com as 5 capturas que faltavam (plano do Figma subiu para Pro): linha
     acima do formulário, rótulos acima dos campos, confirmação com check fino em verde.
  5. **Quero adotar** (`/adotar`, frames "Quero adotar · Desktop/Celular", 3 estados): contagem,
     filtros em pílulas (`app-filtro-pilulas`, novo componente compartilhado) com resumo dos
     filtros ativos, card de animal redesenhado (idade/sexo, porte com acento — antes saía o
     valor cru do enum), estados "filtro sem resultado" (Limpar filtros) e "lista vazia" (Outras
     formas de ajudar). Corrigido junto: o contorno da `.etiqueta` sumia em `mat-card` (o
     `::after` do Material sobrescrevia). Testado: 42 verificações na página + regressão.
  6. **Painel — layout + Dashboard** (frames "Dashboard · Desktop/Celular" + gaveta, 3 estados:
     Admin, Comum, sem pendências): menu lateral novo (conta conectada, Ver site, Sair), barra
     com o caminho da página, gaveta no celular — herdado por todas as telas do admin; KPIs
     `app-stat-tile` redesenhados (etiqueta, alerta em pêssego, horizontal no celular) e lista de
     pendências com a foto do animal. Testado: 31 verificações (perfis, gaveta, navegação, estado
     vazio) + regressão das telas do admin.
  7. **Animais cadastrados** (frames "Animais cadastrados · Desktop/Celular", padrão + filtro sem
     resultado): a lista modelo do painel — filtros com rótulo acima, resumo dos filtros, tabela
     com ordenação pelos cabeçalhos (padrão: mais recentes primeiro), cartões no celular com
     "Filtros (N)", inativo esmaecido. Peças novas reutilizáveis: padrões globais `.campo` e
     `.lista*` (`_padroes.scss`) e o componente `app-paginacao`. Testado: 30 verificações +
     regressão.
  8. **Adoções, Funcionários e Auditoria** no modelo de "Animais cadastrados" (sem design próprio):
     os padrões da página de lista viraram globais (`.lista-cabecalho`, `.lista-filtros`,
     `.lista-cartao`…) e a ordenação virou `OrdenacaoLista`; as quatro listas usam os mesmos.
     Selo de status de adoção ganhou a variante com ponto.
  9. **Ficha do animal** (frames "Ficha do animal · Desktop/Celular": leitura, edição, fotos,
     vacinas e candidaturas): etiqueta de identidade em grade (leitura e edição in-place nas
     mesmas áreas), abas próprias com contagem (2 por linha no celular), carteira de vacinas com
     selo de prazo, candidaturas em linhas com "Alterar status", galeria 2 → 3 colunas com a
     dropzone redesenhada. Peças novas reutilizáveis: padrões `.ficha-*`, `.dado`,
     `.selos-cuidado` e `app-selo [ponto]`.
  10. **Ficha da candidatura** (frames "Ficha da candidatura · Desktop/Celular": padrão, aba
      Adotante, Aprovada, Concluída, Recusada): mesma etiqueta da ficha do animal (`.ficha-id`
      virou global), aviso de próximo passo por status (`.ficha-aviso`, token novo
      `--cor-sucesso-escura`), abas Candidatura/Adotante, atalhos de email e WhatsApp, histórico
      do adotante com miniaturas. "Alterar status" some nos status finais.
      Testado junto com a ficha do animal (9) e as listas do item 8: 138 verificações em
      desktop e celular (medidas, abas por teclado, edição in-place, 5 estados da candidatura,
      links de email/WhatsApp, sem ícone como texto nem rolagem horizontal, sem erro de JS) +
      regressão (lista de animais, dashboard, modal, home, /adotar, aparência).
  11. **Diálogos** (frames "Alterar status da adoção", "Ficha do funcionário · Leitura/Edição",
      "Resetar senha · Erro", "Excluir animal e vínculos"/"Sem vínculos", desktop e celular): padrão
      global `.dialogo` (440px; quase tela cheia no celular com as ações empilhadas), cartões de
      escolha `.opcoes-cartao` no status (só transições válidas, com o efeito no animal, nenhuma
      pré-selecionada), botões `.botao-neutro`/`.botao-perigo-contorno`. A checagem de ícones passou
      a ler templates inline — achou o ícone da página 404 (`travel_explore`) aparecendo como texto.
      Testado: 95 verificações + regressão das fichas e da modal pública.
  12. **Login e Página 404** (frames "Login · Padrão/Erro/Carregando" e "Página 404", desktop e
      celular): login numa etiqueta de canil com a marca da ONG, erro em faixa e estado
      "Entrando..." com os campos desabilitados; 404 com a etiqueta rosa pendurada por um barbante
      ondulado (continua sem mencionar o painel). Token novo `--cor-perigo-escura`. Testado: 47
      verificações (inclui login errado/certo e `/admin` sem sessão → a mesma 404).
  13. **Cadastrar animal** (frames "Cadastrar animal · Desktop/Celular": padrão, erros de
      validação, salvando) — **o modelo dos formulários do painel**: padrão global `.formulario__*`
      (seções numeradas, obrigatórios com `*`, resumo "Confira os N campos destacados", aviso,
      ações), Sim/Não em caixas (`.opcoes-caixa`) e o `.campo` com erro/dica no estilo do design
      (vale também para os campos das fichas). Testado: 41 verificações (inclui cadastro de
      verdade até a ficha) + regressão das fichas.
  14. **Cadastrar funcionário** (frames "Cadastrar funcionário": padrão, erros de validação, erro
      do servidor): modelo `.formulario__*`, perfil em cartões lado a lado e "Confirmar senha" na
      tela. Testado: 41 verificações (inclui email repetido recusado pelo servidor e cadastro de
      verdade como Administrador) + regressão.
  15. **Meu perfil** (frames "Meu perfil": padrão, sucesso, erro, salvando): etiqueta da conta
      com avatar quadrado (variante nova do `app-avatar-iniciais`), cartões "Dados pessoais" e
      "Trocar senha" independentes com confirmação verde (`.formulario__sucesso`), "Senha atual
      incorreta." no próprio campo; validador compartilhado `igualAoCampo`. Testado: 41
      verificações (troca de senha de verdade + login com a nova).
  16. **Configurações** (frames "Configurações · Identidade/Página inicial/Aparência", desktop e
      celular, + Identidade salvando/sucesso/erro): abas próprias (`.ficha-abas`, no lugar do
      `mat-tab-group`) com pontinho na aba com erro, um cartão `.formulario__cartao` por aba,
      campos `.campo` (Instagram com prefixo "@" fixo), passos com carimbo numerado e cards com
      chave "Mostrar no site" (`mat-slide-toggle`, novo no styleguide) e selo "Oculto", prévia do
      logo como aba do navegador + cabeçalho, paletas em cartões com 4 amostras (fundo, texto,
      destaque, apoio) e a barra fixa com o estado ("Alterações não salvas" / "Salvando..." /
      "Todas as alterações salvas"). O "Desfazer alterações" e a data da última alteração saíram
      (não estão no design). Testado: 105 verificações (inclui gravação real, logo e paleta).
  17. **Registrar candidatura e Registrar/editar vacina** (sem design próprio — modelo
      `.formulario__*`): link de volta para a origem ("Ficha de {animal}"), seções numeradas,
      resumo de validação, campos travados enquanto salva, Excluir com contorno na edição da
      vacina e validador `naoAntesDoCampo` (próxima dose não antes da aplicação). De quebra, o
      datepicker do painel passou a pt-BR (`provideDataBr`): antes exibia mm/dd e recusava data
      digitada em dd/mm/aaaa (afetava também os filtros da auditoria). Testado: 82 verificações
      (gravação real, erro do servidor, edição, exclusão, Reaplicar) + regressão das fichas.
  - ✅ Todas as telas do site e do painel estão no estilo novo.
  - ⚠️ **Contraste dos selos coloridos do painel** (variante padrão do `app-status-animal-badge`):
    texto colorido sobre o fundo claro do status fica entre 2,8:1 (Reservado) e 3,9:1 — abaixo
    de 4,5. Problema anterior; a variante `[ponto]` do site público já resolve.
- ✅ **Contraste da Kraft (anterior):** o problema do `--cor-primaria-escura` #b97d1f (3,4:1) deixou
  de existir com a paleta nova do Figma.
- ⏳ **Próximas abas:** página do animal (selos, WhatsApp, consentimento LGPD), painel (módulo de
  vacinas, dias do alerta), animais/adoção (dependem do item "Aplicar nas regras"), imagem padrão
  por upload.
- ✅ **Home lúdica (design do Figma de dez/2026):** home pública redesenhada — hero com o título
  de cartaz e o carrossel de **fichas de adoção** (`app-carrossel-fichas` — começou como selos postais
  do Figma e virou ficha, com 60% da largura do hero), faixa de campanha, mural
  com 3 cartões, "Como adotar" com trilha pontilhada, formas de ajudar em pílulas +
  cartão "Doe" que copia o PIX, contato em cartões. Cabeçalho, rodapé (com "Área da equipe" e
  "Voltar ao início") e fontes novas (Bebas Neue + Playfair Display) em todo o **site público**;
  o painel não muda. Paleta nova **Patas** (verde-floresta + amarelo, token `--cor-realce`) vira
  o padrão. Textos novos fixos no código. Desvios do design: verde escurecido para passar AA
  (`#267349`), acesso da equipe no rodapé, rótulo da ação nas pílulas de "Formas de ajudar" e
  botão de menu mantido no celular.
- ✅ **Configurações só com Identidade (dez/2026):** saíram as abas **Aparência** (logo e paleta) e
  **Página inicial** (título/subtítulo do hero, animais em destaque, passos de "Como adotar",
  "Formas de ajudar" e doação/PIX). O site fica com uma paleta só (Patas, agora os valores do
  `_tokens.scss`), o selo da patinha no lugar do logo e o `favicon.ico` fixo; a home tem título,
  subtítulo e os 4 cards de "Formas de ajudar" fixos no código, e "Como adotar" e "Doe" saíram
  (estavam vazios na instalação). Backend: colunas, DTOs (`PassoAdocaoDto`, `FormaAjudarDto`,
  `ConfiguracaoLogoUploadDto`), enum `PaletaCores`, `POST`/`DELETE /api/configuracao/logo`,
  `SalvarLogoAsync`/`GerarIconesAsync` e as ações `LogoAtualizado`/`LogoRemovido` removidos;
  scripts `012`/`014` apagados e o `011` já não cria essas colunas; **`015`** remove as colunas de
  banco existente. Front: `paletas.ts`, `app-carimbo`, a trilha pontilhada e o
  `mat-slide-toggle` do styleguide removidos; ícones que só serviam aos passos/cards saíram do
  `icon_names`.
- ⚠️ **Fuso horário (problema anterior a esta fase):** colunas `TIMESTAMP` sem fuso + Postgres do
  Docker em UTC → datas com hora aparecem 3h adiantadas no front (auditoria, "última alteração"
  das configurações).

### Como foi testado
Postgres descartável (scripts 001–011) + API apontando para ele, 35 verificações ponta a ponta:
sem token → 401; Comum → 404 no GET e no PUT (antes da validação); Admin → 200; resposta pública
sem regras internas e só com cards ativos; normalizações; 13 casos de 400 (bool ausente, status
`Adotado`, espécie vazia/inexistente, rota `//host` e `javascript:`, card com 0 ou 2 destinos,
email/WhatsApp/URL inválidos, limites); Admin **rebaixado ou desativado no banco com token ainda
válido** → 404 e configuração intacta, 3 eventos `AcessoAdminNegado` na auditoria.

### Decisões de projeto
- Linha única com colunas tipadas (não chave-valor): o banco valida cada opção com `CHECK` e o
  Dapper mapeia direto para o Model.
- Infraestrutura (JWT, CORS, rate limit, limites de upload, telemetria) **não** entra — fica no
  `appsettings.json` com quem hospeda.
- `og:*` do `index.html` são estáticas: trocar nome/imagem pelo painel não muda o preview de link
  no WhatsApp/Facebook sem SSR.

---

## Fase 25 - Publicação (protótipo → produção) ✅ CONCLUÍDA

Objetivo: colocar o sistema no ar para validar o produto (de graça, por túnel) com o mesmo
pacote que serve depois para um servidor definitivo. Passo a passo: `PUBLICACAO.md` (raiz).

### Entregáveis
- `frontend/Dockerfile` (Node → Caddy) + `frontend/Caddyfile`: o Caddy serve o Angular (fallback
  para `index.html`) e repassa `/api` e `/uploads` para a API — **um endereço só**, sem CORS.
  Cache de 1 ano para arquivos com hash, `no-cache` no resto, compressão zstd/gzip, cabeçalhos
  de segurança (HSTS, CSP, nosniff, frame DENY, Referrer/Permissions-Policy, sem `Server`).
- `docker-compose.prod.yml` (projeto `onganimais-prod`, não colide com o de dev): Production
  (sem Swagger/seed), segredos só do `.env` (obrigatórios), banco e API sem porta no host, site
  em `127.0.0.1:8088` por padrão; perfis `tunel` (túnel rápido da Cloudflare, sem conta) e
  `tunel-fixo` (túnel nomeado, `TUNNEL_TOKEN`). `.env.example` só com nomes/exemplos.
- API: CORS *fail-closed*; `ProxyReverso:Habilitado` (Forwarded Headers de rede privada, um
  salto — IP real no rate limit e na auditoria; sem `UseHttpsRedirection` atrás do proxy);
  `AdminInicial:*` cria o primeiro Admin só com a tabela de usuários vazia (auditoria
  `AdminInicialCriado`); `libgssapi-krb5-2` na imagem (o Npgsql logava erro a cada conexão).
- Front: `environment.production.ts` com `apiUrl: ''` (mesma origem); build de produção sem
  `inlineCritical` (o `onload` inline seria bloqueado pela CSP); `/styleguide` fora do pacote.
- `package-lock.json`: faltavam os binários do esbuild aninhado no vite (lock gerado no
  Windows) — `npm ci` num container Linux falhava.

### Como foi testado
Pilha isolada (outro nome de projeto e porta, `.env` de teste) com as imagens de produção:
cabeçalhos/cache/compressão; `/styleguide` → página 404; Swagger 404 na API; CORS de origem
externa sem `Access-Control-Allow-Origin`; admin inicial criado e não duplicado ao recriar;
login com email em maiúsculas; rate limit por IP real (6º erro → 429, outro IP livre) e IP na
auditoria; upload de foto (escada de larguras gerada no Linux) e persistência no volume;
Playwright em 1280/390px (home, modal, `/adotar`, página do animal, login e 8 telas do painel,
datepicker) **sem nenhuma violação de CSP** nem erro de console; backup/restauração com os
comandos do passo a passo. O túnel público **não** foi aberto no teste.

### Decisões de projeto
- Caddy (não nginx): HTTPS automático quando houver domínio, configuração curta.
- O IP real é resolvido no Caddy (`trusted_proxies` + `client_ip_headers`) e a API confia num
  salto só — evita lógica de cadeia de proxies em dois lugares.
- Cabeçalhos de segurança no proxy, não na API: valem também para o site estático.
- Primeiro admin por configuração (e não por script SQL com hash): sem BCrypt manual e
  idempotente.

---

## Fase 26 - Endereço do adotante ✅ CONCLUÍDA

- Script `016_alterar_adotantes_endereco.sql` (idempotente): `adotantes.endereco VARCHAR(255)`
  **nulo** (adotantes antigos não têm). Montado no `docker-entrypoint-initdb.d` dos dois composes
  e no `000`. ⚠️ Banco já existente (dev **e** produção publicada): rodar à mão **antes** de subir a
  API nova — ela lê/grava a coluna em toda adoção.
- `AdocaoCreateDto.EnderecoAdotante` obrigatório (≤255) — vale para o site público e para o
  "Registrar candidatura" do painel; dedup por email também atualiza o endereço;
  `AdocaoRespostaDto.EnderecoAdotante`. Não entra na auditoria (dado pessoal).
- Front: campo no "Quero adotar" (depois do telefone, `autocomplete="street-address"`, Enter leva
  às observações), no "Registrar candidatura" e na aba Adotante da ficha da candidatura (com "Ver
  no mapa").
- Achado no teste: o placeholder de animal sem foto vinha do `placehold.co` e a CSP da produção
  bloqueava — trocado por `public/sem-foto.svg` (`FOTO_SEM_IMAGEM`).
- Testado na pilha de produção isolada: 400 sem endereço e com só espaços; acentos e `trim`;
  dedup atualiza; script reexecutado sem erro; Playwright (desktop/celular) do envio pelo site,
  da ordem do Enter, da ficha e do formulário do painel, sem erros de console nem bloqueio de CSP.

---

## Fase 27 - Questionário de adoção (perguntas ao adotante) ✅ CONCLUÍDA (local — não publicada)

Objetivo: a ONG cadastra as perguntas que faz a quem quer adotar; a equipe envia um link pelo
WhatsApp e as respostas do adotante (sem login) caem direto na candidatura.

**Backend ✅** (branch `questionario-adocao`):
- Script `018_criar_tabelas_questionario.sql` (idempotente; no `000` e nos dois composes):
  `perguntas_adocao` (cadastro), `questionarios_adocao` (um envio: `token_hash` SHA-256, status
  `Enviado`/`Respondido`/`Cancelado`, `expira_em`, quem enviou — snapshot) e `questionario_itens`
  (cópia da pergunta **no envio** + resposta). Índice único parcial: no máximo um `Enviado` por
  candidatura. Cascade a partir de `adocoes` (a exclusão de animal da Fase 19 continua funcionando).
- Enums `TipoPergunta` (TextoLongo, SimNao, EscolhaUnica, MultiplaEscolha, Numero),
  `StatusQuestionario` e `SituacaoQuestionario` (+ `NaoEnviado`/`Expirado`, derivados).
- `PerguntaController` (`/api/pergunta`, Admin): listar (sem paginação — lista curta e ordenada),
  obter, criar, editar (inclui `ativa`), `PUT /ordem` (lista completa de ids) e excluir.
- `QuestionarioController`: equipe (qualquer perfil) — `POST/GET /api/adocao/{id}/questionario`
  e `PUT .../cancelar`; adotante (público) — `POST /api/questionario/abrir` e
  `POST /api/questionario/responder` (rate limit `escrita-publica`). Token de 32 bytes em
  base64url, devolvido só no envio e enviado no **corpo** (fora da URL da API). Validade em
  `Questionario:DiasValidade` (7).
- Regras: envio só para candidatura `Pendente`/`Aprovada`; reenviar cancela o link anterior;
  respostas validadas por tipo/opção/tamanho/obrigatória e travadas após o envio; ao recusar,
  cancelar ou concluir a candidatura (inclusive a auto-recusa) o link aberto é cancelado na
  mesma transação. `AdocaoRespostaDto.SituacaoQuestionario` + filtro `questionario` na listagem.
- Auditoria: `PerguntaCriada/Atualizada/Excluida/PerguntasReordenadas` (Configuracao) e
  `QuestionarioEnviado/Respondido/Cancelado` (Adocao) — **sem** as respostas (LGPD).
- Testado contra um banco descartável (todos os scripts + 018 duas vezes): 70 verificações de
  ponta a ponta (permissões, normalização das opções, reordenação, envio/reenvio, página pública
  sem dado pessoal, validações da resposta, cópia no envio, expiração, cancelamento manual e
  automático, exclusão em cascata, auditoria).
- ⚠️ Banco já existente (dev **e** produção): rodar o `018` à mão antes de subir a API nova.

**Frontend ✅:**
- `/admin/perguntas` (Admin, "Mais opções" → "Perguntas da adoção"): lista na ordem do adotante
  com setas ↑↓ (troca na hora, desfaz se a API recusar; o foco acompanha a pergunta), editar e
  excluir; diálogo de cadastro/edição (`dialogo-painel--largo`) com editor de opções e **prévia**
  de como o adotante vê a pergunta.
- Ficha da candidatura, aba **Questionário**: "Gerar link do questionário" → mensagem pronta
  (nome, ONG, animal, link, prazo) com "Abrir no WhatsApp" (`wa.me`, envio **manual** pela
  equipe), "Copiar mensagem" e "Copiar só o link". O link só aparece logo depois de gerado (o
  banco guarda o hash); perdeu → "Gerar novo link". Situação, datas, "Cancelar link" e as
  respostas formatadas; pontinho na aba quando há respostas.
- Lista de adoções: selo da situação do questionário + filtro "Questionário" (`?questionario=`).
- Página pública `/questionario/:token` (sem login, `noindex` + `X-Robots-Tag` no Caddy): foto
  do animal, prazo, perguntas numeradas (`app-pergunta-campo`, catalogado no `/styleguide`),
  "Confira as N perguntas destacadas", tela de enviado e, com link inválido/vencido/respondido,
  a mensagem do backend + WhatsApp da ONG.
- "Avisar também pelo WhatsApp" em destaque depois da candidatura pública: o adotante escrever
  primeiro reduz o risco de o número da ONG ser marcado como spam ao mandar o link.
- Testado localmente (API + `ng serve` + banco de dev, navegador automatizado, desktop e
  celular): 37 verificações — cadastro/validação das opções, reordenação, envio, página pública,
  validações, respostas na ficha, filtro, cancelar/gerar de novo, sem erros no console.

---

## Fase 28 - Prévia dos links no WhatsApp (Open Graph no servidor) 🚧 EM ANDAMENTO (local — não publicada)

**Problema:** o link de um animal aparecia no WhatsApp/Facebook com a prévia genérica do
`index.html` ("OngAnimais" + imagem do placehold.co) — esses robôs não executam JavaScript, então
não viam as meta tags que o Angular monta.

**Solução (sem Angular SSR):**
- `GET /api/compartilhar/animal/{id}` e `GET /api/compartilhar/site` (`CompartilharController`,
  `[AllowAnonymous]`, fora do Swagger) respondem **HTML** com as tags `og:*` — exceção deliberada
  ao `ApiResponse`. Montado por `CompartilhamentoModulo` (nome, descrição resumida em 200
  caracteres, foto principal) + `Common/Compartilhamento/PaginaPrevia` (escapa o HTML; sem script).
- Foto da prévia: a maior largura da escada **≤ 800px** (o WhatsApp descarta imagem de prévia
  pesada, ~300 KB; medido: 800px ≤ 240 KB, 1200px chega a 520 KB). Sem foto, animal inexistente
  ou inativo e demais páginas: `frontend/public/compartilhar.png` (1200 × 630, o selo da ONG).
- `frontend/Caddyfile`: só os robôs de prévia (User-Agent `whatsapp`, `facebookexternalhit`,
  `telegrambot`... **e** sem `Sec-Fetch-Mode: navigate`, que todo navegador manda) são
  reescritos para a API; visitantes recebem o site normal. As demais páginas vão para a prévia
  geral **sem** o caminho (no questionário ele carrega o token).
- URL absoluta (`og:url`/`og:image`) a partir do `Host` + `X-Forwarded-Proto` que o Caddy repassa.
- Testado localmente: escolha da foto (6 casos) e escape do HTML. **Falta testar** o Caddyfile
  (Docker desligado na hora) e, depois de publicar, a prévia real no WhatsApp — confirmar que o
  `og:url` sai com `https` e que a foto WebP aparece.

---

## 12. Padrões e Boas Práticas

### Código
- Métodos assíncronos com `async/await`
- Nomes claros e consistentes
- Separação de responsabilidades
- Controllers finos
- Módulos como centro da regra de negócio

### Banco
- Queries parametrizadas
- Evitar `SELECT *`
- Nomear colunas explicitamente
- Tratar paginação quando necessário

### Segurança
- Nunca expor segredos no código
- Guardar chave JWT em configuração segura
- Hash de senha
- Validar entrada do usuário

### Documentação
- Comentários XML em classes e métodos públicos
- Swagger apenas em Development
- Descrições objetivas nos endpoints

### Testes
- Testar cenários felizes e cenários de erro
- Isolar dependências quando necessário
- Garantir previsibilidade do módulo

---

## 13. Riscos e Atenções

- Acumular SQLs desorganizados dentro dos módulos
- Crescimento excessivo de módulos sem separação interna
- Falta de padronização entre entidades
- Controllers começarem a receber regra de negócio
- Falta de testes nas regras críticas
- Documentação ficar desatualizada

### Mitigação
- Definir padrão desde o início
- Criar template/base por entidade
- Revisar código com frequência
- Documentar toda nova funcionalidade

---

## 14. Próximos Passos Imediatos

1. ✅ Criar a solução ASP.NET Core Web API
2. ✅ Configurar PostgreSQL no `appsettings`
3. ✅ Configurar Dapper e fábrica de conexão
4. ✅ Configurar JWT
5. ✅ Configurar Swagger com suporte a Bearer Token
6. ✅ Criar estrutura de pastas
7. Criar primeira entidade exemplo (`usuarios`)
8. Implementar CRUD completo
9. ✅ Criar testes unitários básicos
10. Validar integração futura com Angular

---

## 15. Resultado Esperado

Ao final da fase inicial, o projeto deverá ter:

- Estrutura organizada e padronizada
- API ASP.NET Core funcional
- Integração com PostgreSQL via Dapper
- JWT configurado
- Swagger em Development
- CRUD completo por tabela
- Separação clara entre Model, Modulo e Controller
- Testes unitários básicos
- Base preparada para integração com Angular

---

## 16. Evoluções Futuras Sugeridas

- Paginação e filtros genéricos
- ~~Refresh token~~ — feito na Fase 30 (sessão "continuar conectado")
- Permissões por perfil
- Logs estruturados
- ~~Auditoria de ações~~ — feita na Fase 16 (tabela `auditoria` + tela `/admin/auditoria`)
- Versionamento de API
- Docker
- CI/CD
- Migrations/versionamento de banco
- Testes de integração
- Cache
- Observabilidade/telemetria — ✅ backend feito na Fase 21 (OpenTelemetry); falta analytics do site (Umami) e alertas de erro (Sentry)

## Fase 29 - Só gatos: sem espécie e porte no painel e no site ✅ CONCLUÍDA (dez/2026)

- [x] A ONG atende só gatos: espécie e porte saem de todas as telas (cadastro/edição, lista do
      admin, `/adotar`, cards, carrossel, modal/página do animal, registrar candidatura).
- [x] Backend: `especie` opcional (padrão `Gato`) e `porte` opcional/`NULL` nos DTOs; script
      `019_alterar_animais_especie_porte.sql` (padrão da coluna + `porte` sem `NOT NULL`).

## Fase 30 - Continuar conectado (sessão do funcionário) ✅ CONCLUÍDA (dez/2026)

- [x] O funcionário entra com email e senha uma vez e continua conectado: o JWT passa a durar
      15 minutos e o login abre uma **sessão** de 30 dias desde o último uso
      (`JwtSettings:ExpirationInMinutes` / `JwtSettings:DiasSessao`).
- [x] Tabela `sessoes_usuario` (script `020_criar_tabela_sessoes_usuario.sql`, idempotente — rode
      à mão em banco existente): só o SHA-256 do token; `ON DELETE CASCADE` na conta.
- [x] Token da sessão num cookie `onganimais_sessao` HttpOnly + Secure + `SameSite=Strict`, caminho
      `/api/usuario` — o JavaScript não lê, o corpo da resposta não traz.
- [x] `POST /api/usuario/sessao/renovar` (JWT novo com o perfil atual da conta; conta desativada
      não renova) e `POST /api/usuario/sessao/encerrar` ("Sair").
- [x] Sessões encerradas em: "Sair" (a deste navegador), conta desativada e reset de senha pelo
      admin (todas), troca da própria senha (todas menos a atual).
- [x] Front: `authInterceptor` renova antes de o token vencer e depois de um 401 (e repete a
      requisição); o início do app renova quem voltou com o token vencido; guards renovam antes de
      mandar ao login; abas sincronizadas pelo evento `storage`.

## Fase 31 - Envio de fotos no celular ✅ CONCLUÍDA (dez/2026)

- [x] No celular o envio demorava (foto de 3–8 MB numa rede de envio lenta) e não mostrava que
      estava processando.
- [x] Front reduz a foto antes de enviar (até 2048px de largura, a maior que o backend guarda;
      JPEG 0,9) — 5 MB → ~0,8 MB; o backend continua validando e gerando as larguras.
- [x] Miniatura provisória por foto na galeria com a etapa (fila, preparando, % do envio,
      processando), aviso "Enviando foto N de M", área de envio desabilitada e confirmação ao
      fechar a página no meio do envio.

## Fase 32 - Aviso de link na mensagem do adotante ✅ CONCLUÍDA (dez/2026)

- [x] O formulário público aceita texto livre nas observações — alguém pode mandar um link
      (golpe, vírus) para o funcionário abrir. Decisão: **não bloquear**, só avisar.
- [x] O painel mostra "Esta mensagem contém um link. Não abra links enviados por
      desconhecidos..." na ficha da candidatura e na aba Candidaturas da ficha do animal, e o
      selo "Contém link" na lista de adoções. O texto segue como texto puro (nunca vira link).
- [x] Detecção só no front (`contemLink`): `http(s)://`, `www.` e endereços com terminação de
      site conhecida (`.com`, `.com.br`, `bit.ly`, `wa.me`...); email no texto não conta.

## Fase 33 - Mural sem repetir o carrossel + FeLV+ ✅ CONCLUÍDA (dez/2026)

- [x] Home: o mural virou "Chegaram recentemente" (3 cadastrados por último) e o carrossel mostra
      os outros — nada se repete. Só com 6+ disponíveis; com menos, todos no carrossel e o mural
      some. Botão "Ver todos os N animais →" cheio (era de contorno e passava despercebido).
- [x] Animal: campo **FeLV+** (Sim/Não, padrão Não) — coluna `animais.felv_positivo` (script
      **`021`**, idempotente; o `002` já cria em banco novo). No cadastro, na edição e na ficha
      (dado "FeLV+" no Resumo + selo de alerta ao lado do status). No site público, selo
      "FeLV negativo"/"FeLV positivo" no card, nas fichas do carrossel e no detalhe do animal.
