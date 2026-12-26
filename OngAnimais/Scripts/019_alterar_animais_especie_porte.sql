-- =============================================================
-- 019 — Animais: espécie padrão Gato e porte opcional
-- Banco: PostgreSQL
-- =============================================================
--
-- Decisão de produto (dez/2026): a ONG atende só gatos. O painel não mostra
-- mais espécie nem porte — a espécie é gravada sempre como 'Gato' (padrão da
-- coluna e do AnimalModulo) e o porte passa a aceitar NULL. Os valores já
-- gravados continuam como estão; o CHECK de porte segue valendo (NULL passa).
--
-- Só para banco EXISTENTE: o 002 já cria as colunas assim.
-- Idempotente: pode rodar mais de uma vez.
-- =============================================================

ALTER TABLE animais ALTER COLUMN especie SET DEFAULT 'Gato';
ALTER TABLE animais ALTER COLUMN porte DROP NOT NULL;

-- =============================================================
-- Como executar (banco existente):
--      psql -U postgres -d onganimais_dev -f 019_alterar_animais_especie_porte.sql
-- =============================================================
