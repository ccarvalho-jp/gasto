# Gastô

Aplicativo mobile de **controle de gastos pessoais**: conecta contas bancárias
(fictícias, no MVP), importa os extratos, categoriza automaticamente cada gasto,
compara com a renda mensal e o orçamento planejado, e mostra **quanto ainda pode
gastar no mês**.

> **Estado:** MVP completo (M0–M8). **Demo no ar:** web https://gasto-web-pearl.vercel.app · API https://api-production-81d0e089.up.railway.app · login `demo@gasto.app` / `password123` (dados fictícios).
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
| App | React Native + Expo (SDK 58, TypeScript) · Expo Router · TanStack Query |
| API | Laravel 12 · PHP 8.2 · Sanctum (Bearer token) |
| Banco | MySQL 8 (Docker Compose) |
| Qualidade | PHPUnit em MySQL real · Jest + Testing Library · ESLint/tsc · GitHub Actions |

Dinheiro é sempre **inteiro em centavos** (`*_centavos`), nunca ponto flutuante.

## Regras de negócio (RN1–RN7)

| # | Regra | Onde |
|---|---|---|
| RN1 | Importação **idempotente**: `id_externo` único, reimportar não duplica | `app/Actions/ImportarTransacoes` |
| RN2 | **Transferências entre contas próprias** são detectadas por par e ignoradas (não contam como gasto nem renda) | `app/Domain/PareadorTransferencia` |
| RN3 | **Categorização** automática: regras do usuário → regras padrão → "Outros" | `app/Domain/Categorizador` |
| RN4 | **Corrigir categoria** cria regra para descrições semelhantes (passado e futuro) | `app/Actions/CorrigirCategoria` |
| RN5 | **Orçamento mensal** (geral + por categoria); progresso = gasto / limite | `app/Actions/RelatorioMensal` |
| RN6 | **Alertas** de 80% e 100% do limite, derivados na leitura | `app/Domain/CalculadoraAlerta` |
| RN7 | **Saldo do mês** = renda declarada − gastos do mês | `app/Actions/RelatorioMensal` |

Cada regra tem teste de unidade (domínio) e de API; a suíte roda em **MySQL real**
(`gasto_test`), nunca SQLite — índices únicos, `CHECK` e colunas geradas fazem parte
do comportamento.

## Estrutura

```
api/    API REST (Laravel)
app/    App mobile (Expo)
infra/  Docker Compose, scripts, CI
docs/   Escopo + PRD + prints
.specs/ Spec do projeto (PROJECT/ROADMAP/STATE + features/mvp)
```

## Como rodar

Pré-requisitos: Docker + Docker Compose, PHP 8.2 com `pdo_mysql`, Composer e Node 22.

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
cp .env.example .env             # EXPO_PUBLIC_API_URL=http://localhost:8000/api
npm run start                    # ou: npx expo start
```

Em emulador Android use `http://10.0.2.2:8000/api`; em dispositivo físico, o IP da
máquina. Sem a API no ar, ligue `EXPO_PUBLIC_USE_MOCK=true` para ver todas as telas
com dados de exemplo. Detalhes em [`app/README.md`](app/README.md).

### 4. Testes

```bash
cd api && php artisan test       # suíte RN1–RN7 em MySQL real (85 testes)
cd app && npm test               # Jest (22 testes) · npm run typecheck · npm run lint
```

## Prints

Telas principais renderizadas em 390×844 (mobile), com o shell responsivo verificado
em 768×1024 e 1440×900. Origem e descrição em [`docs/screenshots/`](docs/screenshots).

| Dashboard | Transações | Orçamento |
|---|---|---|
| ![Dashboard](docs/screenshots/dashboard-390.png) | ![Transações](docs/screenshots/transacoes-390.png) | ![Orçamento](docs/screenshots/orcamento-390.png) |

| Detalhe de transação | Conectar (consentimento) | Configurações |
|---|---|---|
| ![Detalhe](docs/screenshots/transacao-390.png) | ![Login](docs/screenshots/login-390.png) | ![Configurações](docs/screenshots/configuracoes-390.png) |

O Dashboard herói é "ainda pode gastar"; a barra de orçamento mostra as marcas de
80% e 100%, e a cor nunca é o único sinal do alerta (texto + ícone + cor).

## Documentação

- Escopo completo + PRD: [`docs/ESCOPO-MVP-E-PRD.md`](docs/ESCOPO-MVP-E-PRD.md)
- Spec do MVP (RN1–RN7 + critérios de aceite): [`.specs/features/mvp/spec.md`](.specs/features/mvp/spec.md)
- Design/arquitetura: [`.specs/features/mvp/design.md`](.specs/features/mvp/design.md)
- Tarefas/roadmap: [`.specs/features/mvp/tasks.md`](.specs/features/mvp/tasks.md) · [`.specs/project/ROADMAP.md`](.specs/project/ROADMAP.md)

## Decisões principais

- `id_externo` **único global e namespaced** (`<provider>:<conexao>:<id>`): dedup auditável e
  independente do banco de origem.
- **Revogar conexão é soft** (`status = revogada`): o histórico permanece e continua no somatório.
- **Renda declarada** (`null` ≠ `0`); sem renda informada, o saldo é `null` e a UI pede onboarding.
- **Progresso e alerta derivados na leitura**, nunca persistidos — não divergem das transações.
- Erro de recurso de outro usuário responde **404** (não vaza existência).

## Deploy

Adiado por decisão do projeto: por ora, execução local + README.
