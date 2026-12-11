-- Base de dados dedicada aos testes (nunca usar a base de dev).
-- Mantém a suíte isolada e permite rodar testes em MySQL real.
CREATE DATABASE IF NOT EXISTS gasto_test
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON gasto_test.* TO 'gasto'@'%';
FLUSH PRIVILEGES;
