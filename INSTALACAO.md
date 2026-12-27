# Instalação em um computador novo (desenvolvimento)

Passo a passo para instalar tudo o que o projeto precisa e rodá-lo localmente no Windows: banco,
API e site. Para publicar o site na internet, ou mudar a produção de computador, veja
`PUBLICACAO.md`.

## 1. Programas

| Programa | Versão | Para quê |
|---|---|---|
| Git | qualquer recente | baixar e enviar o código |
| Docker Desktop | qualquer recente (usa o WSL 2) | banco PostgreSQL e painel de telemetria |
| .NET SDK | **10** | API (backend) |
| Node.js | **22 LTS** (o Angular 19 não suporta o 24) | site (frontend) |
| Java (JDK) | 17 ou mais novo | só para regenerar o client da API (`npm run api`) |
| VS Code | opcional | editor |

No PowerShell, os que têm pacote no `winget`:

```powershell
winget install Git.Git
winget install Docker.DockerDesktop
winget install Microsoft.DotNet.SDK.10
winget install EclipseAdoptium.Temurin.21.JDK
winget install Microsoft.VisualStudioCode
```

Node.js 22: baixe o instalador da versão **22** em https://nodejs.org/en/download (a página
sugere a mais nova; escolha a 22 na lista de versões).

Depois de instalar:
1. Abra o Docker Desktop uma vez e espere ele terminar de iniciar (na primeira vez pode pedir
   para reiniciar o Windows por causa do WSL 2).
2. Feche e abra o terminal de novo, para ele enxergar os programas novos.
3. Confira:

```powershell
git --version
docker --version
dotnet --version   # 10.x
node -v            # v22.x
java -version      # 17 ou mais
```

## 2. Baixar o projeto

```powershell
cd $HOME\source\repos
git clone https://github.com/lucianodaniel689/OngAnimais.git
cd OngAnimais
```

## 3. Arquivos que não vêm pelo git

Alguns arquivos ficam fora do repositório de propósito (segredos e anotações locais).

**Obrigatório — configuração da API em desenvolvimento.** Copie o modelo:

```powershell
Copy-Item OngAnimais\appsettings.Development.json.example OngAnimais\appsettings.Development.json
```

e, no arquivo novo, troque:
- em `ConnectionStrings:DefaultConnection`, o `Password=SuaSenhaLocalAqui` pela senha do banco
  local (a do serviço `db` no `docker-compose.yml`, `POSTGRES_PASSWORD`);
- se quiser a telemetria, acrescente `"OTEL_EXPORTER_OTLP_ENDPOINT": "http://localhost:4317"`.

**Opcional — copie à parte (pen drive ou nuvem particular), se quiser no computador novo:**
- `CLAUDE.md` (raiz) e `frontend/CLAUDE.md` — guias do Claude Code; ficam só locais;
- `SEGURANCA.md` e a pasta `docs/`;
- as memórias do Claude Code, em `%USERPROFILE%\.claude\projects\` (a pasta do projeto tem o
  caminho do clone no nome; clone no mesmo caminho para elas valerem).

⚠️ **Produção:** não basta copiar o `.env` e subir. Para levar a produção (banco, fotos e
túnel) para este computador, siga "Mudar a produção para outro computador" no `PUBLICACAO.md`.
Ela nunca pode rodar nos dois computadores ao mesmo tempo.

## 4. Primeira execução

Use três terminais, todos a partir da pasta `OngAnimais` (raiz do repositório).

**Uma vez só — certificado HTTPS de desenvolvimento** (o site em dev fala com a API pela porta
HTTPS 7120):

```powershell
dotnet dev-certs https --trust
```

**Terminal 1 — banco (e painel de telemetria):**

```powershell
docker compose up -d db aspire-dashboard
```

Na primeira vez o Docker baixa as imagens e o banco é criado com todas as tabelas pelos scripts
de `OngAnimais/Scripts`.

**Terminal 2 — API:**

```powershell
dotnet run --project OngAnimais/OngAnimais.csproj --launch-profile https
```

Na primeira subida a API cadastra os dados de exemplo (usuários, animais, adoções). Swagger em
https://localhost:7120/swagger.

**Terminal 3 — site:**

```powershell
cd frontend
npm ci
npm start
```

Abra http://localhost:4200. Para entrar no painel, vá em http://localhost:4200/login com o
usuário de exemplo do banco de desenvolvimento (email e senha em
`OngAnimais/Data/Seed/UsuarioSeeder.cs`; ele não existe na produção).

Painel de telemetria (opcional): http://localhost:18888.

## 5. No dia a dia

```powershell
docker compose up -d db aspire-dashboard                                  # banco
dotnet run --project OngAnimais/OngAnimais.csproj --launch-profile https  # API
cd frontend; npm start                                                    # site
```

Outros comandos úteis:
- `dotnet build OngAnimais/OngAnimais.csproj -nologo` — compila a API;
- `npm run build` (em `frontend/`) — build de produção do site;
- `npm run api` (em `frontend/`, com a API rodando) — regenera o client da API depois de mudar
  o backend (precisa do Java);
- `git pull` antes de começar e depois de cada merge no GitHub.

## 6. Levar os dados do desenvolvimento (opcional)

O banco novo começa só com os dados de exemplo. Para levar os animais e fotos do computador
antigo:

No computador antigo:

```powershell
docker exec onganimais-db pg_dump -U postgres -d onganimais_dev -Fc -f /tmp/onganimais_dev.dump
docker cp onganimais-db:/tmp/onganimais_dev.dump onganimais_dev.dump
```

(o arquivo é gerado dentro do container e copiado para fora: redirecionar com `>` no PowerShell
corromperia o arquivo.)

e copie, junto com o arquivo, a pasta `OngAnimais\wwwroot\uploads` (fotos enviadas).

No computador novo, com o banco rodando e **antes** de subir a API:

```powershell
docker cp onganimais_dev.dump onganimais-db:/tmp/onganimais_dev.dump
docker exec onganimais-db pg_restore -U postgres -d onganimais_dev --clean --if-exists /tmp/onganimais_dev.dump
```

e coloque a pasta `uploads` em `OngAnimais\wwwroot\`.

## 7. Problemas comuns

- **`port is already allocated` ao subir o banco:** outro PostgreSQL está usando a porta 5432.
  Pare-o ou suba com outra porta (`$env:DB_PORT=5433`) e ajuste a porta na connection string.
- **O site abre, mas tudo dá erro 401 ou as chamadas falham:** a API não está rodando na porta
  HTTPS 7120 (use `--launch-profile https`) ou o certificado não foi confiado
  (`dotnet dev-certs https --trust`).
- **`npm ci` falha:** confira se o Node é a versão 22 (`node -v`).
- **Fotos não aparecem em dev:** a API precisa estar rodando — as fotos vêm dela, pelo proxy
  `/uploads` do `ng serve`.
- **Ícone aparece como texto (ex.: "pets") ou o `npm run build` reclama de ícone:** o nome do
  ícone precisa estar na lista `icon_names=` do link de fontes em `frontend/src/index.html`, em
  ordem alfabética (`npm run icones` confere).
