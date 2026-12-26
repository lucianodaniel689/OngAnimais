-- =============================================================
-- 020 — Sessões dos funcionários ("continuar conectado")
-- Banco: PostgreSQL
-- =============================================================
--
-- O token de acesso (JWT) dura poucos minutos. Ao entrar, o funcionário
-- recebe também um token de sessão num cookie HttpOnly; com ele o painel
-- pede um JWT novo sem pedir a senha de novo. A sessão vale por N dias
-- desde o último uso (JwtSettings:DiasSessao) — quem usa o painel com
-- frequência não precisa entrar de novo.
--
-- TOKEN: o banco guarda só o SHA-256 (hex) do token de sessão — quem lê o
-- banco não consegue se passar pelo funcionário.
--
-- Encerrar uma sessão (Sair, troca/reset de senha, conta desativada) é
-- apagar a linha. ON DELETE CASCADE: excluir a conta apaga as sessões.
--
-- Idempotente: pode rodar em banco novo ou existente.
-- =============================================================

CREATE TABLE IF NOT EXISTS sessoes_usuario (
    id              SERIAL PRIMARY KEY,
    usuario_id      INT         NOT NULL,
    token_hash      CHAR(64)    NOT NULL,           -- SHA-256 (hex) do token do cookie
    expira_em       TIMESTAMP   NOT NULL,           -- renovado a cada uso
    ultimo_uso_em   TIMESTAMP   NOT NULL DEFAULT NOW(),
    created_at      TIMESTAMP   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP   NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_sessoes_usuario_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE,
    CONSTRAINT uq_sessoes_usuario_token_hash UNIQUE (token_hash)
);

CREATE INDEX IF NOT EXISTS idx_sessoes_usuario_usuario ON sessoes_usuario (usuario_id);
