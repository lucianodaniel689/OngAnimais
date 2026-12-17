-- =============================================================
-- 017 — Remove das configurações da ONG a pausa de candidaturas e as espécies atendidas
-- Banco: PostgreSQL
-- =============================================================
--
-- Decisão de produto (dez/2026): o site sempre aceita candidaturas (não há
-- "pausar adoções") e todas as espécies do enum ficam disponíveis (não há
-- "esconder espécie"). Saem as colunas aceitar_candidaturas,
-- aviso_candidaturas_pausadas e especies_habilitadas (com o CHECK dela).
--
-- Só para banco EXISTENTE: o 011 já não cria essas colunas.
-- Idempotente: pode rodar mais de uma vez.
--
-- ⚠️ Apaga os valores gravados nessas colunas (não há volta).
-- =============================================================

ALTER TABLE configuracoes_ong DROP CONSTRAINT IF EXISTS chk_configuracoes_ong_especies;

ALTER TABLE configuracoes_ong
    DROP COLUMN IF EXISTS especies_habilitadas,
    DROP COLUMN IF EXISTS aceitar_candidaturas,
    DROP COLUMN IF EXISTS aviso_candidaturas_pausadas;

-- =============================================================
-- Como executar (banco existente):
--      psql -U postgres -d onganimais_dev -f 017_remover_configuracoes_ong_pausa_especies.sql
-- =============================================================
