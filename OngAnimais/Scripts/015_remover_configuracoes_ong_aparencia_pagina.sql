-- =============================================================
-- 015 — Remove das configurações da ONG a aparência e a página inicial
-- Banco: PostgreSQL
-- =============================================================
--
-- A tela de configurações deixou de editar a aparência (logo e paleta de
-- cores) e o conteúdo da página inicial (título, subtítulo, animais em
-- destaque, passos de "Como adotar", "Formas de ajudar" e doação/PIX).
-- Esses textos e as cores agora são fixos no frontend; as colunas saem da
-- tabela.
--
-- Só para banco EXISTENTE: o 011 já não cria essas colunas.
-- Idempotente: pode rodar mais de uma vez.
--
-- ⚠️ Apaga os valores gravados nessas colunas (não há volta).
-- =============================================================

ALTER TABLE configuracoes_ong DROP CONSTRAINT IF EXISTS chk_configuracoes_ong_paleta;
ALTER TABLE configuracoes_ong DROP CONSTRAINT IF EXISTS chk_configuracoes_ong_destaque;
ALTER TABLE configuracoes_ong DROP CONSTRAINT IF EXISTS chk_configuracoes_ong_passos;
ALTER TABLE configuracoes_ong DROP CONSTRAINT IF EXISTS chk_configuracoes_ong_formas;

ALTER TABLE configuracoes_ong
    DROP COLUMN IF EXISTS logo_url,
    DROP COLUMN IF EXISTS logo_larguras,
    DROP COLUMN IF EXISTS favicon_url,
    DROP COLUMN IF EXISTS icone_app_url,
    DROP COLUMN IF EXISTS paleta,
    DROP COLUMN IF EXISTS hero_titulo,
    DROP COLUMN IF EXISTS hero_subtitulo,
    DROP COLUMN IF EXISTS quantidade_destaque,
    DROP COLUMN IF EXISTS passos_adocao,
    DROP COLUMN IF EXISTS formas_ajudar,
    DROP COLUMN IF EXISTS doacao_pix_chave,
    DROP COLUMN IF EXISTS doacao_texto;

-- =============================================================
-- Como executar (banco existente):
--      psql -U postgres -d onganimais_dev -f 015_remover_configuracoes_ong_aparencia_pagina.sql
-- =============================================================
