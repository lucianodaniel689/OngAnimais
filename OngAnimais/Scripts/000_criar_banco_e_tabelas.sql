-- =============================================================
-- Script MESTRE de criação do banco + todas as tabelas
-- Banco: PostgreSQL
-- Projeto: OngAnimais API
-- =============================================================
--
-- Este script cria o banco de desenvolvimento (caso não exista),
-- conecta-se a ele e cria todas as tabelas na ordem correta
-- (respeitando as chaves estrangeiras).
--
-- Como executar (a partir da pasta Scripts/):
--      psql -U postgres -f 000_criar_banco_e_tabelas.sql
--
-- Observação: os comandos \gexec, \c e \i abaixo são meta-comandos
-- do psql — execute este arquivo pelo psql, não por outra ferramenta
-- que não os interprete.
-- =============================================================

-- 1) Cria o banco somente se ainda não existir.
--    (PostgreSQL não suporta CREATE DATABASE IF NOT EXISTS; usamos \gexec.)
SELECT 'CREATE DATABASE onganimais_dev'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'onganimais_dev')\gexec

-- 2) Conecta ao banco recém-criado.
\c onganimais_dev

-- 3) Cria as tabelas na ordem de dependência (FKs).
--    Cada script usa IF NOT EXISTS, então é seguro reexecutar.
\i 001_criar_tabela_usuarios.sql
\i 002_criar_tabela_animais.sql
\i 003_criar_tabela_adotantes.sql
\i 004_criar_tabela_adocoes.sql
\i 005_criar_tabela_vacinas.sql
\i 006_criar_tabela_fotos.sql

-- 4) Alterações incrementais (idempotentes — seguras em banco novo ou existente).
\i 007_alterar_usuarios_perfil.sql
\i 008_alterar_animais_saude.sql

-- 5) Tabelas adicionadas em fases posteriores.
\i 009_criar_tabela_auditoria.sql

-- 6) Imagens responsivas: larguras geradas de cada foto (idempotente).
\i 010_alterar_fotos_larguras.sql

-- 7) Configurações da ONG (painel de customização — linha única, idempotente).
\i 011_criar_tabela_configuracoes_ong.sql

-- 8) Email de funcionário sem diferenciar maiúsculas (idempotente).
\i 013_alterar_usuarios_email_minusculo.sql

-- 9) Configurações sem aparência e sem página inicial (idempotente).
\i 015_remover_configuracoes_ong_aparencia_pagina.sql

-- 10) Endereço do adotante (idempotente).
\i 016_alterar_adotantes_endereco.sql

-- 11) Configurações sem pausa de candidaturas e sem espécies atendidas (idempotente).
\i 017_remover_configuracoes_ong_pausa_especies.sql

-- 12) Questionário de adoção: perguntas, envios e respostas (idempotente).
\i 018_criar_tabelas_questionario.sql

-- 13) Animais: espécie padrão Gato e porte opcional (idempotente).
\i 019_alterar_animais_especie_porte.sql

-- 14) Sessões dos funcionários ("continuar conectado").
\i 020_criar_tabela_sessoes_usuario.sql

-- 15) FeLV+ do animal (banco existente; o 002 já cria a coluna).
\i 021_alterar_animais_felv.sql

\echo '============================================================='
\echo 'Banco onganimais_dev e tabelas criados/atualizados com sucesso.'
\echo '============================================================='
