# ROADMAP — Gastô

Atualizado em: 2026-12-11
Status: definido no Gate 1

Milestones verticais. Cada um termina com gate local (testes/lint/build) e uma
fatia demonstrável. Commit + push por diff coeso; README atualizado quando o
comportamento muda.

| # | Milestone | Entrega observável | RN cobertas | Gate |
|---|---|---|---|---|
| **M0** | **Gate 1 — Spec** | `.specs/project/*` + `.specs/features/mvp/{spec,design,tasks}.md` | RN1–RN7 especificadas | Revisão do Maestro |
| M1 | Fundação | Monorepo `api/`+`app/`+`infra/`; MySQL no Compose; health `/api/health`; auth (register/login/logout/me); app sobe e autentica; CI. | — | `php artisan test` verde; `app` roda no Expo; CI verde |
| M2 | Conexão + importação | `BankProvider` + `MockProvider` (âncora fixa); listar bancos, conectar (consentimento simulado), sincronizar, listar contas; resumo de importação. | RN1, RN2 (+ base de RN3) | Seed importado duas vezes não duplica; AC1.* e AC2.* |
| M3 | Categorização + correção | Regras padrão semeadas; motor de categorização; `GET /transacoes` com filtros; corrigir categoria criando regra (retroativo). | RN3, RN4 | ≥80% auto-categorizado; AC3.* e AC4.* |
| M4 | Renda + orçamento | `PUT /me/renda`; orçamento geral e por categoria (upsert/delete); progresso calculado. | RN5, RN7 (parcial) | AC5.*, AC7.* |
| M5 | Dashboard + alertas | `GET /dashboard` (renda, gastos, saldo, por categoria, alertas). | RN6, RN7 | AC6.*, AC7.* fim-a-fim |
| M6 | Telas (front) | Login/Cadastro, Onboarding, Conectar banco, Dashboard, Transações (busca/filtros/detalhe/correção), Orçamento, Configurações; 6 estados por tela; a11y mobile. | Todas (apresentação) | Onboarding < 2 min; prints 390 |
| M7 | Qualidade + docs | a11y AA auditada; unslop/design-direction aplicados; CI completa; seed "demo" documentado; README com como rodar + prints. | — | Suíte + build + lint verdes; prints reais |
| M8 | Fechamento | Revisão final, `.env.example`, sem segredos, limpeza de histórico, tag `v0.1.0`. | — | Revisão do Maestro |

## Marcos e definições

- **M2 é o coração de risco:** se a idempotência (RN1) e o pareamento (RN2) não
  fecharem, M3–M5 ficam distorcidos. Gate de M2 é obrigatório antes de M3.
- **M6 depende de M1–M5** (consome a API). Lane front pode adiantar telas com
  contrato RFC aprovado em M1, mas só fecha com a API reaǵindo.
- **Bootstrap obrigatório (Fase 0):** criar o repositório público `ccarvalho-jp/gasto` e o
  remote `origin`, e enviar a `main` (push) **antes de qualquer código de feature** (T01).
  Não é aceitável ficar só em git local. ✅ feito em 2026-12-11.
- **Deploy fora do roadmap imediato** (decisão de 2026-12-09). Só com OK do usuário.

## Riscos de cronograma

| Risco | Mitigação |
|---|---|
| Ambiente Expo/Android indisponível no host | App roda em `expo start` (web/metro) para smoke; capturas via web quando não houver emulador |
| MySQL no Docker lento/indisponível | Healthcheck + `start_period`; testes em `gasto_test` |
| Escopo do front grande para 1 milestone | Front quebrado em M6a (auth+onboarding) e M6b (app principal) |
