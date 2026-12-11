#!/usr/bin/env bash
# Prepara a API: dependências, .env e migração/seed do banco de dev.
set -euo pipefail
cd "$(dirname "$0")/../../api"
[ -f .env ] || cp ../.env.example .env
[ -f vendor/autoload.php ] || composer install
php artisan key:generate --force
php artisan migrate --force
php artisan db:seed --force
echo "API pronta. Rode: php artisan serve"
