# STATE — Gastô

Atualizado em: 2026-12-11
Fase atual: **MVP completo (M0–M8)** — tag `v0.1.0`; deploy pendente (só com OK do usuário)
Último commit: `3749ecd` — ver `git log`

## Situação

| Item | Estado |
|---|---|
| Gate 1 (spec) | Entregue; bootstrap do repo incluído na Fase 0 (T01) |
| Repositório git | `ccarvalho-jp/gasto`, `main` com tracking `origin` |
| `api/` (Laravel 12 + MySQL) | **M1–M5 concluídos** — 85 testes verdes (385 asserções) |
| `app/` (Expo) | **M6 concluído** — 7 telas + estados + a11y; 22 testes; prints em `.evidence/` |
| `infra/` (Compose, scripts, CI) | Compose + scripts + CI **verde** (API + app) |
| Seed de demonstração | `DemoSeeder` (3 bancos, ~3 meses, casos embutidos), idempotente |
| Deploy | Adiado (local + README) |

## Backend concluído (M1–M5)

- Scaffold Laravel 12 + Sanctum, MySQL 8 via Docker Compose; `GET /api/health` verde.
- Schema completo: `users, connections, accounts, transactions, categories, category_rules, budgets`
  com índices, `CHECK` e colunas geradas (unicidade com NULL).
- Contrato `BankProvider` + DTOs + `MockProvider` determinístico (âncora injetável).
- RN1 dedup idempotente, RN2 pareamento de transferências (escopo do usuário, reversível),
  RN3 categorização, RN4 correção + regra retroativa, RN5 orçamento, RN6 alertas, RN7 saldo.
- API REST completa: auth, renda, bancos, conexões (consentimento simulado + sync),
  contas, transações (filtros + correção + ignorar), categorias, regras, orçamentos, dashboard.
- Envelope de erro único `{error:{code,message,details}}`; isolamento por usuário (`404`).
- Smoke real (curl): sync 1ª `novas=26`, 2ª `duplicadas=26, novas=0`; dashboard consistente.
- Seed: 3 bancos, 5 contas, 62 transações, 5 pares de transferência; **91,3%** de
  auto-categorização das saídas não ignoradas (≥ 80%).

## Decisões tomadas no Gate 1

1. **Stack:** Laravel 12 + PHP 8.2 + Sanctum + MySQL 8 (API); React Native + Expo (app).
2. **Dinheiro:** inteiro em centavos (`BIGINT`), nunca ponto flutuante; JSON trava `*_centavos`.
3. **`id_externo`** único global, namespaced (`<provider>:<conexao_ref>:<id>`).
4. **Transferência própria:** detecção pós-importação, escopo do usuário, reversível.
5. **Categorização:** determinística, usuário → padrão → Outros; `categoria_origem` protege o manual.
6. **Renda:** declarada (`users.renda_mensal_centavos`); `null` ⇒ saldo `null`.
7. **Orçamento/alerta:** derivados na leitura; comparação inteira.
8. **Revogação de conexão:** soft (`status = revogada`), histórico preservado.

## Hipóteses em aberto

| ID | Hipótese | Situação |
|---|---|---|
| H2 | Renda = declarada, não soma de entradas | Implementado; entradas exibidas à parte |
| H4 | Janela de pareamento ±3 dias + léxico | Implementado e testado (fronteira) |
| H5 | "Outros" conta como não categorizada | Implementado na métrica |
| H6 | Soft-revoke mantém histórico | Implementado (LGPD pós-MVP) |

## Próximos passos

1. **M6** (front): telas + estados + a11y; fecha quando consome a API real.
2. **M7**: CI verde, README com prints, passes de a11y/unslop, seed documentado.
3. **M8**: review ECC, tag `v0.1.0`.

## Bloqueios

- Nenhum. Deploy depende de OK do usuário.
