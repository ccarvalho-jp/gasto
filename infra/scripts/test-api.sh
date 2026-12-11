#!/usr/bin/env bash
# Roda a suíte da API contra o MySQL de teste (gasto_test).
set -euo pipefail
cd "$(dirname "$0")/../../api"
php artisan test "$@"
