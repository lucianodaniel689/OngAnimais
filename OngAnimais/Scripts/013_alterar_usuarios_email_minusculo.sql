-- =============================================================
-- 013 — Email de funcionário sem diferenciar maiúsculas
-- Banco: PostgreSQL
-- =============================================================
--
-- Antes, 'Ana@ong.org' e 'ana@ong.org' viravam duas contas, e o login com a
-- 1ª letra maiúscula (comum no teclado do celular) falhava. O módulo passou a
-- gravar o email em minúsculas e a comparar por LOWER(email).
--
-- 1) Passa para minúsculas os emails já gravados (só os que não colidem com
--    outra conta — colisão é resolvida à mão; o passo 2 avisa).
-- 2) Índice único em LOWER(email): garante a regra também numa corrida entre
--    duas requisições e acelera o login.
--
-- Idempotente: pode rodar em banco novo ou existente.
-- =============================================================

UPDATE usuarios u
SET email = LOWER(u.email), updated_at = NOW()
WHERE u.email <> LOWER(u.email)
  AND NOT EXISTS (
      SELECT 1 FROM usuarios o
      WHERE o.id <> u.id AND LOWER(o.email) = LOWER(u.email)
  );

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM usuarios GROUP BY LOWER(email) HAVING COUNT(*) > 1
    ) THEN
        RAISE WARNING 'Há contas com o mesmo email em maiúsculas diferentes. '
            'Exclua ou renomeie as duplicadas e rode este script de novo para criar o índice.';
    ELSE
        CREATE UNIQUE INDEX IF NOT EXISTS uq_usuarios_email_minusculo ON usuarios (LOWER(email));
    END IF;
END$$;

-- =============================================================
-- Como executar (banco existente):
--      psql -U postgres -d onganimais_dev -f 013_alterar_usuarios_email_minusculo.sql
-- =============================================================
