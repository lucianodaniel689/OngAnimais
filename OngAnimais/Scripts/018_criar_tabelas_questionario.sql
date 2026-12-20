-- =============================================================
-- Script de criação das tabelas do questionário de adoção
-- Banco: PostgreSQL
-- Projeto: OngAnimais API — Fase 27 (perguntas ao adotante)
-- =============================================================
--
-- Fluxo: o Admin cadastra as perguntas (perguntas_adocao); um funcionário
-- envia o questionário de uma candidatura (questionarios_adocao), que gera
-- um link com token para o adotante — que não tem login — responder pelo
-- site. As respostas ficam em questionario_itens.
--
-- CÓPIA NO ENVIO: ao enviar, as perguntas ativas são copiadas para
-- questionario_itens (enunciado, tipo, opções...). O adotante responde a
-- versão que recebeu, e editar/excluir uma pergunta depois não altera o
-- que foi perguntado antes (pergunta_id vira NULL com ON DELETE SET NULL).
--
-- TOKEN: o banco guarda só o SHA-256 (hex) do token do link — quem lê o
-- banco não consegue montar um link válido.
--
-- ON DELETE CASCADE em adocao_id: a exclusão de animal com vínculos
-- (Fase 19) apaga as adoções, e o questionário vai junto.
--
-- Idempotente: pode rodar em banco novo ou existente.
-- =============================================================

-- ---------- Perguntas cadastradas pelo Admin ----------
CREATE TABLE IF NOT EXISTS perguntas_adocao (
    id              SERIAL PRIMARY KEY,
    enunciado       VARCHAR(300)    NOT NULL,
    ajuda           VARCHAR(500),                               -- texto de apoio abaixo da pergunta
    tipo            VARCHAR(20)     NOT NULL,
    opcoes          VARCHAR(150)[]  NOT NULL DEFAULT '{}',      -- só nos tipos de escolha
    obrigatoria     BOOLEAN         NOT NULL DEFAULT TRUE,
    ordem           INT             NOT NULL DEFAULT 0,
    ativa           BOOLEAN         NOT NULL DEFAULT TRUE,      -- inativa = não vai nos próximos envios
    created_at      TIMESTAMP       NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP       NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_perguntas_adocao_tipo CHECK (
        tipo IN ('TextoCurto', 'TextoLongo', 'SimNao', 'EscolhaUnica', 'MultiplaEscolha', 'Numero')
    ),
    -- Tipos de escolha: de 2 a 20 opções. Demais tipos: nenhuma.
    CONSTRAINT chk_perguntas_adocao_opcoes CHECK (
        CASE WHEN tipo IN ('EscolhaUnica', 'MultiplaEscolha')
             THEN cardinality(opcoes) BETWEEN 2 AND 20
             ELSE cardinality(opcoes) = 0
        END
    )
);

CREATE INDEX IF NOT EXISTS idx_perguntas_adocao_ordem ON perguntas_adocao (ordem);

-- ---------- Questionário enviado para uma candidatura ----------
CREATE TABLE IF NOT EXISTS questionarios_adocao (
    id                      SERIAL PRIMARY KEY,
    adocao_id               INT             NOT NULL,
    token_hash              CHAR(64)        NOT NULL,           -- SHA-256 (hex) do token do link
    status                  VARCHAR(20)     NOT NULL DEFAULT 'Enviado',
    enviado_por_usuario_id  INT,
    enviado_por_nome        VARCHAR(150),                       -- snapshot (sobrevive à exclusão da conta)
    enviado_em              TIMESTAMP       NOT NULL DEFAULT NOW(),
    expira_em               TIMESTAMP       NOT NULL,
    respondido_em           TIMESTAMP,
    cancelado_em            TIMESTAMP,
    created_at              TIMESTAMP       NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMP       NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_questionarios_adocao_adocao FOREIGN KEY (adocao_id)
        REFERENCES adocoes(id) ON DELETE CASCADE,
    CONSTRAINT fk_questionarios_adocao_usuario FOREIGN KEY (enviado_por_usuario_id)
        REFERENCES usuarios(id) ON DELETE SET NULL,
    CONSTRAINT uq_questionarios_adocao_token UNIQUE (token_hash),
    CONSTRAINT chk_questionarios_adocao_status CHECK (status IN ('Enviado', 'Respondido', 'Cancelado'))
);

CREATE INDEX IF NOT EXISTS idx_questionarios_adocao_adocao_id ON questionarios_adocao (adocao_id);

-- No máximo um questionário aguardando resposta por candidatura (reenviar cancela o anterior).
CREATE UNIQUE INDEX IF NOT EXISTS uq_questionarios_adocao_aberto
    ON questionarios_adocao (adocao_id) WHERE status = 'Enviado';

-- ---------- Perguntas como foram enviadas + respostas ----------
CREATE TABLE IF NOT EXISTS questionario_itens (
    id                  SERIAL PRIMARY KEY,
    questionario_id     INT             NOT NULL,
    pergunta_id         INT,                                    -- NULL se a pergunta foi excluída depois
    ordem               INT             NOT NULL,
    enunciado           VARCHAR(300)    NOT NULL,
    ajuda               VARCHAR(500),
    tipo                VARCHAR(20)     NOT NULL,
    opcoes              VARCHAR(150)[]  NOT NULL DEFAULT '{}',
    obrigatoria         BOOLEAN         NOT NULL,
    resposta            TEXT,                                   -- texto, número, Sim/Nao ou a opção escolhida
    resposta_opcoes     VARCHAR(150)[],                         -- só em MultiplaEscolha
    created_at          TIMESTAMP       NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP       NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_questionario_itens_questionario FOREIGN KEY (questionario_id)
        REFERENCES questionarios_adocao(id) ON DELETE CASCADE,
    CONSTRAINT fk_questionario_itens_pergunta FOREIGN KEY (pergunta_id)
        REFERENCES perguntas_adocao(id) ON DELETE SET NULL,
    CONSTRAINT chk_questionario_itens_tipo CHECK (
        tipo IN ('TextoCurto', 'TextoLongo', 'SimNao', 'EscolhaUnica', 'MultiplaEscolha', 'Numero')
    )
);

CREATE INDEX IF NOT EXISTS idx_questionario_itens_questionario_id ON questionario_itens (questionario_id);

-- =============================================================
-- Como executar em banco existente (a partir da pasta Scripts/):
--      psql -U postgres -d onganimais_dev -f 018_criar_tabelas_questionario.sql
-- Produção (Docker): ver "Atualizar para uma versão nova" no PUBLICACAO.md.
-- =============================================================
