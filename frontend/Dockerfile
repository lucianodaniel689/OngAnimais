# =============================================================
# Dockerfile do site (Angular) servido pelo Caddy
# Estágio 1 compila o Angular em modo produção (sem a rota /styleguide — ver
# rotas-desenvolvimento.production.ts); estágio 2 é só o Caddy com os arquivos prontos.
# Contexto de build: a pasta frontend/.
# =============================================================

# --- Estágio 1: build ---
FROM node:22-alpine AS build
WORKDIR /app

# Dependências primeiro (melhor uso do cache de camadas).
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
# "npm run build" roda antes a checagem de ícones (prebuild) e depois "ng build" (produção).
# Precisa de internet: o build embute o CSS das fontes do Google (optimization.fonts).
RUN npm run build

# --- Estágio 2: Caddy ---
FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist/onganimais/browser /srv
