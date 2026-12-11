#!/usr/bin/env bash
# Sobe o banco MySQL local do Gastô (dev + test).
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up -d db
echo "Aguardando o MySQL ficar saudável..."
until [ "$(docker inspect -f '{{.State.Health.Status}}' gasto-db 2>/dev/null)" = "healthy" ]; do
  sleep 2
done
echo "MySQL pronto em 127.0.0.1:${DB_PORT:-3312} (bases: gasto, gasto_test)"
