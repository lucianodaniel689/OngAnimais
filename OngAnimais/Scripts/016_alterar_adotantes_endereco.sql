-- =============================================================
-- Script incremental: endereço do adotante
-- Banco: PostgreSQL
-- Projeto: OngAnimais API
-- =============================================================
--
-- O formulário "Quero adotar" passa a pedir o endereço de quem se candidata (obrigatório no
-- POST /api/adocao — AdocaoCreateDto). A coluna aceita NULL porque os adotantes cadastrados
-- antes desta mudança não têm endereço; a obrigatoriedade fica na API.
--
-- Idempotente: pode rodar em banco novo ou existente quantas vezes quiser.
--   psql -U postgres -d onganimais_dev -f 016_alterar_adotantes_endereco.sql
-- =============================================================

ALTER TABLE adotantes ADD COLUMN IF NOT EXISTS endereco VARCHAR(255);
