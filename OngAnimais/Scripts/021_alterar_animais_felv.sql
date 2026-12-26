-- =============================================================
-- Script de alteração da tabela de animais: FeLV
-- Banco: PostgreSQL
-- Projeto: OngAnimais API — Fase 33 (FeLV+)
-- =============================================================
--
-- Adiciona a coluna 'felv_positivo' (o gato tem o vírus da leucemia felina).
-- Animais já cadastrados ficam como "Não" (FALSE). Idempotente:
-- seguro reexecutar em bancos novos (002 já cria a coluna) ou existentes.
-- =============================================================

ALTER TABLE animais ADD COLUMN IF NOT EXISTS felv_positivo BOOLEAN NOT NULL DEFAULT FALSE;

-- =============================================================
-- Como executar:
--      psql -U postgres -d onganimais_dev -f Scripts/021_alterar_animais_felv.sql
-- =============================================================
