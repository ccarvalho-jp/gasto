# Gastô

Aplicativo mobile de **controle de gastos pessoais**: conecta contas bancárias
(fictícias, no MVP), importa os extratos, categoriza automaticamente cada gasto,
compara com a renda mensal e o orçamento planejado, e mostra **quanto ainda pode
gastar no mês**.

> **Estado:** Gate 1 (spec) entregue. Implementação do MVP em andamento.
> Neste MVP **nenhuma conexão bancária real é feita** — os dados vêm de um
> `MockProvider` determinístico, atrás da interface `BankProvider`, trocável por um
> agregador de Open Finance (ex.: Pluggy) sem reescrever o resto do sistema.

## Problema

Planilhas e anotações manuais são abandonadas em semanas. Os apps dos bancos mostram
só os dados de um banco. Quem tem mais de uma conta não enxerga o total nem sabe para
onde o dinheiro foi. O Gastô junta os extratos, categoriza e responde, em segundos,
"quanto ainda posso gastar este mês?".

## Stack

| Camada | Tecnologia |
|---|---|
| App | React Native + Expo (TypeScript) |
| API | Laravel 12 · PHP 8.2 · Sanctum (Bearer token) |
| Banco | MySQL 8 (Docker Compose) |
| Qualidade | PHPUnit em MySQL real · Jest · ESLint/TypeScript · GitHub Actions |

Dinheiro é sempre **inteiro em centavos** (`*_centavos`), nunca ponto flutuante.

## Estrutura

```
api/    API REST (Laravel)
app/    App mobile (Expo)
infra/  Docker Compose, scripts, CI
docs/   Escopo + PRD
.specs/ Spec do projeto (PROJECT/ROADMAP/STATE + features/mvp)
```

## Como rodar

Pré-requisitos: Docker + Docker Compose, PHP 8.2 com extensão `pdo_mysql`,
Composer e Node 22 (para o app).

### 1. Banco de dados (MySQL 8)

```bash
docker compose -f infra/docker-compose.yml up -d db   # cria gasto + gasto_test
```

Sobe em `127.0.0.1:3312`. As bases `gasto` (dev) e `gasto_test` (testes) são
criadas automaticamente.

### 2. API

```bash
cd api
composer install
cp ../.env.example .env          # já aponta para o MySQL em 3312
php artisan key:generate
php artisan migrate --force      # cria o schema
php artisan db:seed --class=DemoSeeder   # usuário demo + 3 bancos + ~3 meses
php artisan serve                # http://localhost:8000
```

Health check: `curl http://localhost:8000/api/health` → `{"status":"ok","db":"ok"}`.

**Login da demo:** `demo@gasto.app` / `password123`.

### 3. App (Expo)

```bash
cd app
npm install
npm run start        # ou: npx expo start
```

Configure `EXPO_PUBLIC_API_URL` em `app/.env` (padrão `http://localhost:8000/api`).

### 4. Testes

```bash
cd api && php artisan test       # suíte RN1–RN7 em MySQL real (gasto_test)
cd app && npm test               # testes do app
```

## Documentação

- Escopo completo + PRD: [`docs/ESCOPO-MVP-E-PRD.md`](docs/ESCOPO-MVP-E-PRD.md)
- Spec do MVP: [`.specs/features/mvp/spec.md`](.specs/features/mvp/spec.md)
- Design/arquitetura: [`.specs/features/mvp/design.md`](.specs/features/mvp/design.md)
- Tarefas: [`.specs/features/mvp/tasks.md`](.specs/features/mvp/tasks.md)

## Deploy

Adiado por decisão do projeto: por ora, execução local + README.
