# Publicação do OngAnimais

Como colocar o site no ar, do protótipo à hospedagem definitiva. Os comandos são para o
**PowerShell** (Windows), rodados na **raiz do repositório** (a pasta que tem o
`docker-compose.prod.yml`). Num servidor Linux os comandos do `docker compose` são os mesmos.

## Como fica no ar

```
visitante ──https──► túnel da Cloudflare ──► site (Caddy) ──┬─► Angular (arquivos prontos)
                     (ou o próprio Caddy,                   ├─► /api/*     ─► API (.NET)  ─► PostgreSQL
                      com domínio próprio)                  └─► /uploads/* ─► API (fotos)
```

- Tudo sai de **um endereço só**: o Caddy serve o site e repassa `/api` e `/uploads` para a API.
- O banco e a API **não** ficam expostos: só o Caddy tem porta na máquina.
- O mesmo `docker-compose.prod.yml` serve para as três etapas; só muda o `.env`.

O que o modo de produção já garante:
- a documentação da API (Swagger) não existe;
- o seed com dados de exemplo não roda;
- a página `/styleguide` não existe;
- a chave de exemplo do login é recusada.

## Antes de tudo

1. Instale o **Docker Desktop** e deixe-o aberto.
2. Clone o repositório e entre na pasta dele.
3. Crie o `.env` a partir do modelo:
   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```
4. Preencha no `.env`:
   - **`POSTGRES_PASSWORD`** e **`JWT_CHAVE`**: valores longos e aleatórios. Para gerar um (rode
     duas vezes, um para cada):
     ```powershell
     -join ((48..57)+(65..90)+(97..122) | Get-Random -Count 62 | % {[char]$_})
     ```
   - **`ADMIN_INICIAL_EMAIL`** e **`ADMIN_INICIAL_SENHA`**: o primeiro administrador, com senha de
     10 caracteres ou mais. Ele só é criado se o banco não tiver nenhum usuário.

> ⚠️ O `.env` **nunca** vai para o git (já está no `.gitignore`). Guarde uma cópia dele num lugar
> seguro (ex.: gerenciador de senhas). Sem a `POSTGRES_PASSWORD` você perde o acesso ao banco.
> Trocar a `JWT_CHAVE` só desconecta quem estiver logado.

## Etapa 1 — protótipo grátis (túnel rápido da Cloudflare)

Para mostrar o site a algumas pessoas e validar o produto. Roda num computador da equipe, sem
conta, sem domínio e sem abrir porta no roteador.

1. **Suba o sistema** (a primeira vez demora alguns minutos — compila o site e a API):
   ```powershell
   docker compose -f docker-compose.prod.yml up -d --build
   ```
2. **Confira localmente:** abra `http://localhost:8088`.
3. **Abra o túnel:**
   ```powershell
   docker compose -f docker-compose.prod.yml --profile tunel up -d
   ```
4. **Pegue o endereço público** (algo como `https://palavras-aleatorias.trycloudflare.com`):
   ```powershell
   docker compose -f docker-compose.prod.yml logs tunel | Select-String trycloudflare.com
   ```
   Se ainda não aparecer, espere alguns segundos e rode de novo.
5. **Primeiro acesso:**
   1. Entre em `/login` com o administrador do `.env`.
   2. Em **Meu perfil**, troque a senha.
   3. Apague o valor de `ADMIN_INICIAL_SENHA` do `.env`.
   4. Em **Configurações**, preencha o nome e o contato da ONG.
   5. Cadastre os funcionários e os animais.
6. **Fechar o túnel** (o site sai do ar para fora; continua em `localhost:8088`):
   ```powershell
   docker compose -f docker-compose.prod.yml stop tunel
   ```

Limitações desta etapa:
- **O endereço muda** sempre que o túnel reinicia. Pegue o novo no passo 4.
- O site só fica no ar **enquanto o computador estiver ligado** e com o Docker aberto.
- É um serviço de teste da Cloudflare, sem garantia e com limite de uso: serve para validar,
  não para divulgar.

## Etapa 2 — endereço fixo com domínio próprio (túnel nomeado)

Quando o protótipo for aprovado e a ONG tiver um domínio (ex.: `.org.br`), administrado na
Cloudflare (plano gratuito):

1. No painel da Cloudflare, abra **Zero Trust → Networks → Tunnels → Create a tunnel**
   (tipo *Cloudflared*). Copie o **token** que aparece no comando de instalação.
2. No túnel, adicione um **Public hostname**:
   - o domínio (ex.: `adote.ong.org.br`);
   - em *Service*: `HTTP` e `site:80`.
3. No `.env`, preencha `TUNNEL_TOKEN=<token>`.
4. Troque de túnel:
   ```powershell
   docker compose -f docker-compose.prod.yml stop tunel
   docker compose -f docker-compose.prod.yml --profile tunel-fixo up -d
   ```

O endereço passa a ser o do domínio e não muda mais. O computador continua precisando ficar
ligado. Para sair dessa dependência, siga para a etapa 3.

## Etapa 3 — servidor na nuvem (Azure, VPS)

Numa máquina Linux com Docker (ex.: VM gratuita de 12 meses da Azure, ou uma VPS):

1. Instale o Docker, clone o repositório e crie o `.env` como em "Antes de tudo".
2. Escolha **uma** das duas formas:
   - **Com túnel** (mais simples — não abre porta): igual à etapa 2, rodando no servidor.
   - **Sem túnel**: o Caddy emite o certificado HTTPS sozinho.
     1. Aponte o domínio para o IP do servidor (registro **A** no DNS; na Cloudflare, nuvem
        **cinza** — "DNS only").
     2. No `.env`, preencha:
        ```
        SITE_ADDRESS=adote.ong.org.br
        SITE_PUBLICAR_EM=0.0.0.0
        SITE_PORTA_HTTP=80
        SITE_PORTA_HTTPS=443
        ```
     3. No firewall, libere só as portas 80, 443 e 22 (SSH).
3. Suba o sistema:
   ```powershell
   docker compose -f docker-compose.prod.yml up -d --build
   ```

Levando os dados do computador da etapa 1/2: faça o **backup** (abaixo) lá e a **restauração** no
servidor.

> ⚠️ **Nuvem laranja da Cloudflare** (proxy) na frente do Caddy, sem túnel: o Caddy enxerga o IP
> da Cloudflare em vez do IP do visitante. O limite de tentativas de login passaria a valer para
> todos juntos. Nesse caso, ponha as faixas de IP da Cloudflare (cloudflare.com/ips) em
> `PROXIES_CONFIAVEIS`, separadas por espaço. Com túnel isso não é necessário.

## Atualizar para uma versão nova

```powershell
git pull
docker compose -f docker-compose.prod.yml up -d --build
```

Os dados (banco e fotos) ficam em volumes do Docker e sobrevivem à atualização.

⚠️ **Scripts SQL novos não rodam sozinhos** num banco que já existe. Se a versão trouxer um
script novo em `OngAnimais/Scripts/` (eles são idempotentes), rode-o à mão **antes** do
`up --build`. Exemplo com o `016` (endereço do adotante):

```powershell
docker compose -f docker-compose.prod.yml cp OngAnimais/Scripts/016_alterar_adotantes_endereco.sql db:/tmp/script.sql
docker compose -f docker-compose.prod.yml exec db sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f /tmp/script.sql'
```

Scripts que precisam rodar assim num banco criado antes deles: `016` (endereço do adotante) e
`018_criar_tabelas_questionario.sql` (questionário de adoção) — troque o nome do arquivo no
primeiro comando.

## Backup e restauração

Faça backup **antes de cada atualização** e com frequência (ex.: toda semana). Guarde os
arquivos **fora** do computador/servidor.

**Backup**: gera `backup.sql` (banco) e `uploads.tar.gz` (fotos) na pasta atual.

```powershell
docker compose -f docker-compose.prod.yml exec db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists -f /tmp/backup.sql'
docker compose -f docker-compose.prod.yml cp db:/tmp/backup.sql ./backup.sql
docker run --rm -v onganimais-prod_uploads:/dados:ro -v "${PWD}:/destino" alpine tar czf /destino/uploads.tar.gz -C /dados .
```

Use o `cp` como acima. Não redirecione a saída com `>` no PowerShell: o arquivo sairia em outra
codificação e não restauraria.

**Restauração**: com o sistema no ar, na pasta onde estão os dois arquivos.

```powershell
docker compose -f docker-compose.prod.yml cp ./backup.sql db:/tmp/restaurar.sql
docker compose -f docker-compose.prod.yml exec db sh -c 'psql -q -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f /tmp/restaurar.sql'
docker run --rm -v onganimais-prod_uploads:/dados -v "${PWD}:/origem" alpine tar xzf /origem/uploads.tar.gz -C /dados
```

## Mudar a produção para outro computador

A produção inteira (banco, fotos, site e túnel) pode ir para outro computador com Docker. O
endereço não muda: o túnel fixo da Cloudflare segue o `TUNNEL_TOKEN`, não o computador. Não é
preciso mexer no painel da Cloudflare.

O site fica fora do ar desde o passo 1 até o passo 3 (uns 30 minutos, mais o tempo de copiar os
arquivos). Assim nenhuma candidatura nova se perde entre o backup e a troca.

⚠️ Nunca deixe a produção rodando nos dois computadores ao mesmo tempo. Com o mesmo token, a
Cloudflare dividiria os visitantes entre dois bancos diferentes.

**Antes, no computador novo:** instale os programas e clone o repositório (seções 1 e 2 do
`INSTALACAO.md`). Use a **mesma versão do código** que está no ar: `git checkout` da branch
publicada, ou da `master` se ela já tiver tudo. Se o código for outro, a imagem nova pode
esperar um banco diferente.

**1. No computador antigo — tirar do ar e fazer o backup.** Na raiz do repositório:

```powershell
docker compose -f docker-compose.prod.yml --profile tunel-fixo stop tunel-fixo site api
```

O banco continua ligado. Em seguida rode os três comandos de **Backup** da seção "Backup e
restauração" acima. Eles geram `backup.sql` e `uploads.tar.gz`.

Leve para o computador novo, por um meio **particular** (pen drive ou nuvem só sua, nunca
email ou chat):
- `backup.sql`;
- `uploads.tar.gz`;
- o arquivo `.env`, que tem as senhas da produção e o token do túnel.

**2. No computador novo — subir sem o túnel e restaurar.** Coloque os três arquivos na raiz do
repositório e rode:

```powershell
docker compose -f docker-compose.prod.yml up -d --build db api site
```

Depois rode os três comandos de **Restauração** da seção "Backup e restauração" acima. Por fim,
reinicie a API para ela reler o banco restaurado:

```powershell
docker compose -f docker-compose.prod.yml restart api
```

Confira em http://localhost:8088 (ou na porta de `SITE_PORTA_HTTP` do `.env`):
- os animais e as fotos aparecem;
- o login do painel funciona com a conta de sempre.

**3. No computador novo — ligar o túnel.** O site volta a ficar no ar no endereço de sempre:

```powershell
docker compose -f docker-compose.prod.yml --profile tunel-fixo up -d tunel-fixo
```

**4. No computador antigo — desligar o resto.**

```powershell
docker compose -f docker-compose.prod.yml stop db
```

Os containers parados não voltam sozinhos quando o computador reinicia. Os volumes ficam lá como
cópia de segurança: **não** rode `down -v`. Para trazer a produção de volta depois, repita estes
passos no sentido contrário.

Depois de apagar `backup.sql`, `uploads.tar.gz` e a cópia do `.env` do pen drive ou da nuvem, os
dados ficam só nos volumes do Docker.

**Para o site continuar no ar, o computador novo precisa:**
- ficar **ligado, sem suspender** e com internet. No Windows, em Energia, ponha "Suspender" em
  "Nunca" quando estiver na tomada;
- abrir o Docker Desktop ao entrar no Windows (Settings → General → "Start Docker Desktop when
  you sign in"). Os containers têm `restart: unless-stopped`: voltam sozinhos quando o Docker
  liga;
- ter alguém **entrando no Windows** depois de reiniciar, porque o Docker Desktop só liga com
  login.

## Comandos do dia a dia

| Para | Comando |
|---|---|
| Ver o que está rodando | `docker compose -f docker-compose.prod.yml ps` |
| Ver os logs da API | `docker compose -f docker-compose.prod.yml logs -f api` |
| Parar tudo (sem perder dados) | `docker compose -f docker-compose.prod.yml --profile tunel --profile tunel-fixo stop` |
| Ligar de novo | `docker compose -f docker-compose.prod.yml up -d` (+ o túnel, se usar) |

⚠️ **Nunca** rode `down -v`: o `-v` apaga os volumes, ou seja, o banco e as fotos.

## Problemas comuns

| Sintoma | Causa provável |
|---|---|
| `required variable POSTGRES_PASSWORD is missing a value` | Falta o `.env` na pasta (ou o valor dentro dele). |
| Ninguém consegue entrar no painel numa instalação nova | Administrador inicial não criado. O log da API (`logs api`, procure `AdminInicial`) diz o motivo, ex.: senha curta. |
| "Muitas requisições" no login | 5 tentativas erradas em 1 minuto bloqueiam aquele visitante por 1 minuto. |
| Site no ar, mas fotos quebradas | Verifique `logs site` e `logs api`. As fotos ficam no volume `onganimais-prod_uploads`. |
| O endereço do túnel parou de funcionar | O túnel rápido reiniciou e ganhou outro endereço (etapa 1, passo 4). |

## O que já vem protegido

- **Segredos:** senhas e chave do login só no `.env`. A API recusa subir com a chave de exemplo.
- **HTTPS:**
  - na frente, pelo túnel ou pelo Caddy;
  - HSTS ligado.
- **Cabeçalhos de segurança no Caddy** (`frontend/Caddyfile`):
  - CSP: o site só executa os próprios scripts;
  - proteção contra o site aparecer dentro de outro (*clickjacking*);
  - `nosniff`;
  - política de *referrer*.
- **CORS fechado:** nenhum outro site chama a API pelo navegador.
- **IP real do visitante:** é ele que vale no limite de tentativas de login e na auditoria.
  O IP só é aceito quando vem do túnel ou da rede interna; um cabeçalho forjado de fora é
  ignorado.
- **Superfície exposta mínima:**
  - banco e API sem porta exposta;
  - sem Swagger;
  - sem a página `/styleguide`.
