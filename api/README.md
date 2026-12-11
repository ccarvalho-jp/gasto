# Gastô — API

API REST do Gastô (Laravel 12 · PHP 8.2 · Sanctum · MySQL 8).

## Requisitos

PHP 8.2 (`pdo_mysql`), Composer, MySQL 8 (via Docker Compose em `../infra`).

## Instalação

```bash
docker compose -f ../infra/docker-compose.yml up -d db
composer install
cp ../.env.example .env
php artisan key:generate
php artisan migrate --force
```

## Seed

```bash
php artisan db:seed                      # categorias + regras padrão
php artisan db:seed --class=DemoSeeder   # usuário demo + 3 bancos + ~3 meses
```

Usuário da demo: `demo@gasto.app` / `password123`.

## Executar

```bash
php artisan serve        # http://localhost:8000/api
curl http://localhost:8000/api/health
```

## Testes

```bash
php artisan test         # MySQL real, base gasto_test
./vendor/bin/pint --test # estilo
```

A suíte roda em **MySQL real** (`gasto_test`), nunca SQLite: índices únicos,
`CHECK` e colunas geradas fazem parte do comportamento das regras de negócio.

## Arquitetura

```
app/Contracts/Bank      contrato BankProvider + DTOs neutros
app/Providers/Bank      MockProvider (determinístico; PluggyProvider no futuro)
app/Domain              regras puras e testáveis (categorização, pareamento, alerta, competência)
app/Actions             casos de uso (importar, corrigir categoria, relatórios)
app/Http                controllers, resources, tratamento de erro
```

Trocar o provedor bancário é só alterar `BANK_PROVIDER` e registrar a nova
implementação — o domínio, os endpoints e os testes de regra não mudam.

## Regras de negócio

RN1–RN7 detalhadas em [`../.specs/features/mvp/spec.md`](../.specs/features/mvp/spec.md).
