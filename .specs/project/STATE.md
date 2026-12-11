# STATE — Gastô

Atualizado em: 2026-12-11
Fase atual: **M0 — Gate 1 (spec)**
Último commit: —

## Situação

| Item | Estado |
|---|---|
| Gate 1 (spec) | **Entregue** — aguardando revisão do Maestro |
| Repositório git | Inicializado (`main`), bootstrap a commitar |
| `api/` (Laravel 12 + MySQL) | Não iniciado |
| `app/` (Expo) | Não iniciado |
| `infra/` (Compose, CI, scripts) | Não iniciado |
| Seed de demonstração | Especificado em `spec.md` §5.3 |
| Deploy | Adiado (local + README), por decisão de 2026-12-09 |

## Decisões tomadas no Gate 1

1. **Stack:** Laravel 12 + PHP 8.2 + Sanctum + MySQL 8 (Docker Compose) para a API;
   React Native + Expo (TS) para o app. Racional em `PROJECT.md`.
2. **Dinheiro:** inteiro em centavos (`BIGINT`), nunca ponto flutuante; JSON trava `*_centavos`.
3. **`id_externo`** único global, namespaced (`<provider>:<conexao>:<conta>:<tx>`).
4. **Transferência própria:** detecção pós-importação por par determinístico, reversível.
5. **Categorização:** determinística, usuário → padrão → Outros; `categoria_origem` protege correção manual.
6. **Renda:** declarada (`users.renda_mensal_centavos`), não soma de entradas; `null` ⇒ saldo `null`.
7. **Orçamento/alerta:** progresso e alerta derivados na leitura; comparação inteira.
8. **Revogação de conexão:** soft (`status = revogada`), histórico preservado.

## Hipóteses em aberto (levar ao gate)

| ID | Hipótese | Se mudar |
|---|---|---|
| H2 | Renda = declarada (constante mensal), não renda realizada | Afeta só o cálculo do dashboard (RN7), não o schema |
| H4 | Transferência = heurística (valor + data ±3 dias + léxico + contas distintas) | Afeta precisão da RN2 |
| H5 | "Outros" conta como **não** auto-categorizada na métrica de 80% | Afeta a métrica de aceitação |
| H6 | Soft-revoke mantém histórico indefinidamente | Afeta retenção/LGPD pós-MVP |

## Próximos passos (após aprovação do Gate 1)

1. T01 — bootstrap do repositório (commit da spec + README inicial + `.gitignore`).
2. M1 — fundação: `api/` Laravel, Compose (api+db), health, auth; `app/` Expo; CI.
3. M2 — `BankProvider` + `MockProvider` + importação idempotente (gate de risco).

## Bloqueios

- Nenhum técnico. **Aguarda revisão do Maestro** para iniciar M1.
