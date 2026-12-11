# Tasks — MVP Gastô

Atualizado em: 2026-12-11
Status geral: `[x] M0–M7 concluídos. API: 78 testes verdes; app: 22 testes, tsc/lint verdes; CI verde. Deploy pendente (só com OK).`

## Revisão ECC (T34) — correções aplicadas

Revisão de código (code-reviewer) sobre `api/` + `app/`. Achados corrigidos:

- **CRÍTICO · RN1:** `MockProvider` gerava `id_externo` a partir de um contador por chamada,
  que mudava quando a janela (`desde`) mudava → perda silenciosa de transações no mês
  corrente. Corrigido para id derivado de `(banco, data, posição do template)`;
  regressão coberta em `MockProviderTest::test_id_externo_independe_da_janela` e
  `Rna1DeduplicacaoTest::test_mudar_a_janela_nao_perde_transacoes`.
- **ALTO · RN2:** desfazer uma transação ignorada *manualmente* (sem par) era no-op;
  agora limpa `ignorada`/`ignorada_motivo`. Teste `test_desfazer_ignorada_manual`.
- **MÉDIO:** `APP_TIMEZONE` não chegava a `config('app.timezone')` (estava fixo em UTC);
  `ImportarTransacoes` contava conta em moeda estrangeira em `erros`, quebrando AC1.6.
- **ALINHAMENTO DE CONTRATO:** `PATCH` de transação, `GET /conexoes`, `GET /regras`,
  `GET /categorias`, `PUT /orcamentos` e `alertas` do dashboard agora devolvem exatamente
  os campos que o app consome; travado por `ContratoAppTest`.
- **A11Y:** alvos de toque dos chips/segmentos elevados para ≥ 44pt.

Verificados corretos sem achados: RN3–RN7, isolamento multi-tenant (404), ausência de
injeção SQL e guarda do token no app (`expo-secure-store`).

## Registro de conclusão

| Fase | Estado | Evidência |
|---|---|---|
| M0 — Gate 1 | ✅ | `.specs/**` (commit `efa2d1f`) + repo/remote (`72c9d6c`) |
| M1–M5 — API (RN1–RN7) | ✅ | 78 testes/261 asserções em MySQL real; smoke HTTP real |
| M6 — Telas (front) | ✅ | 7 telas + estados + a11y; 22 testes; `.evidence/` |
| M7 — Qualidade/docs | ✅ | CI verde (API+app); README com prints; `docs/screenshots/` |
| M8 — Fechamento | ✅ | review ECC aplicado; tag `v0.1.0` |

## Convenções

- Um commit por task (ou por diff coeso); mensagem no imperativo: `feat(importacao): …`, `test(rn2): …`, `chore(infra): …`.
- Nada de dado de teste fixo no código de produção; seed/fixtures separados.
- TDD quando viável: teste que falha → implementação → teste que passa.
- Gates rodam localmente antes de cada commit; CI repete no push.
- Task só fecha quando "Feito quando" e o gate passam.
- `[P]` = pode rodar em paralelo com as demais do mesmo lote.
- Lanes: **INFRA** (`infra/`, Compose, CI, scripts, README), **BACK** (`api/`), **FRONT** (`app/`).

## Fase 0 — Gate 1

### T00 — Especificação do MVP
**O quê:** `.specs/project/{PROJECT,ROADMAP,STATE}.md` + `.specs/features/mvp/{spec,design,tasks}.md`.
**Onde:** `.specs/` · **Depende de:** — · **Paralela:** N
**Feito quando:**
- [x] RN1–RN7 com critérios de aceite testáveis (AC1.1–AC7.7).
- [x] Modelo de dados, contrato `BankProvider`, API REST, telas/estados e seed definidos.
- [x] Decisão de stack com racional (Laravel 12 + MySQL).
- [x] Tasks atômicas com gates.
**Gate:** revisão do Maestro no Gate 1.
**Rastreia:** RN1–RN7, R01–R16.

## Fase 1 — Fundação (M1)

### T01 — Bootstrap do repositório [INFRA] — ✅ concluído 2026-12-11
**O quê:** `git init -b main`, `.gitignore` (Laravel + Expo), README inicial; **criar o repositório público `ccarvalho-jp/gasto` e configurar o remote `origin`** (`main` com tracking).
**Depende de:** T00 · **Paralela:** N
**Feito quando:** repo **público** existe no GitHub; `origin` configurado; `main` rastreia `origin/main`; commit bootstrap com a spec **enviado (push)**; `.env`/`vendor/`/`node_modules/` ignorados.
**Gate:** `gh repo view ccarvalho-jp/gasto` resolve; `git status -sb` limpo vs `origin/main`; nenhum segredo rastreado.
**Regra:** criar repo/remote/push é **obrigatório antes de qualquer código de feature** — não deixar só em git local.
> ✅ Feito: `https://github.com/ccarvalho-jp/gasto` (público, `origin` + push).

### T02 — Scaffold Laravel 12 + health [BACK]
**O quê:** `composer create-project laravel/laravel api`, config `api`, rota `GET /api/health`, `APP_TIMEZONE=America/Sao_Paulo`.
**Depende de:** T01 · **Paralela:** N
**Feito quando:** `GET /api/health` → `200 {status:ok, db:ok}`; suíte smoke passa.
**Gate:** `php artisan test` exit 0.

### T03 — Compose api+db e migrations base [INFRA]
**O quê:** `infra/docker-compose.yml` (api + mysql 8), `docker/mysql/init` cria `gasto_test`, `.env.example`, scripts `migrate`/`seed`/`test`.
**Depende de:** T02 · **Paralela:** [P] com T05
**Feito quando:** `docker compose up` healthy; `php artisan migrate` aplica; `gasto_test` existe.
**Gate:** banco healthy + migrate sem erro.

### T04 — Migrations e models do domínio [BACK]
**O quê:** migrations `users/connections/accounts/transactions/categories/category_rules/budgets` conforme `spec.md`, com índices/CHECKs/colunas geradas; models + casts.
**Depende de:** T03 · **Paralela:** N
**Feito quando:** migrate fresh passa em MySQL; testes de schema (unicidade NULL de regra/orçamento, CHECK de valor) verdes.
**Gate:** testes de migration verdes.

### T05 — Auth (register/login/logout/me) [BACK]
**O quê:** Sanctum; endpoints `register/login/logout/me`; validação; resource sem `senha_hash`.
**Depende de:** T04 · **Paralela:** N
**Feito quando:** fluxo 201/200/204/401 testado; `me` expõe `renda_informada`.
**Gate:** testes de auth verdes; sem senha em resposta.

### T06 — Scaffold Expo (app/) [FRONT]
**O quê:** `app/` Expo + TS estrito + Expo Router; tema base; cliente HTTP com token; tela sócia de login.
**Depende de:** T01 · **Paralela:** [P] com T03–T05
**Feito quando:** `expo start` sobe; `tsc --noEmit` e lint verdes.
**Gate:** app roda; typecheck/lint verdes.

### T07 — CI inicial [INFRA]
**O quê:** GitHub Action: API (`composer install`, MySQL service, migrate, `php artisan test`) + app (`npm ci`, typecheck, lint, test).
**Depende de:** T02,T06 · **Paralela:** N
**Feito quando:** workflow verde no push.
**Gate:** CI verde.

## Fase 2 — Conexão e importação (M2)

### T08 — Contrato `BankProvider` + DTOs [BACK]
**O quê:** interface + DTOs readonly + `ConversorMonetario` (half-up) + binding no container.
**Depende de:** T04 · **Feito quando:** teste de conversão (`0.005`→1, dízimas) e contrato verdes.
**Rastreia:** §3 da spec.

### T09 — `MockProvider` determinístico [BACK]
**O quê:** catálogo 3 bancos (Alfa/Beta/Digital Gama), 2 contas/conexão, seed ~3 meses ancorado em `2026-01-01` injetável, ids estáveis, casos embutidos.
**Depende de:** T08 · **Feito quando:** dois `listarTransacoes` iguais retornam lote idêntico; casos do seed presentes.
**Rastreia:** RN1/RN2/RN3/RN7 (dados).

### T10 — Importação idempotente (RN1) [BACK]
**O quê:** `ImportarTransacoes` (upsert por `id_externo` namespaced, resumo, só categoriza/pareia novas).
**Depende de:** T09 · **Feito quando:** AC1.1–AC1.6 verdes (reimportação não duplica nem altera totais).
**Gate de risco M2:** obrigatório antes de M3.

### T11 — Pareamento de transferências (RN2) [BACK]
**O quê:** `PareadorTransferencia` + `PATCH /transacoes/{id}/ignorar` (desfazer quebra o par).
**Depende de:** T10 · **Feito quando:** AC2.1–AC2.9 verdes.
**Rastreia:** RN2.

### T12 — API de bancos, conexões e contas [BACK]
**O quê:** `GET /bancos`, `GET/POST/DELETE /conexoes` (consentimento simulado, revogação soft), `POST /conexoes/{id}/sincronizar`, `GET /contas`.
**Depende de:** T10 · **Feito quando:** fluxo conectar→sincronizar retorna resumo; sync em revogada → `409`; isolamento por usuário (`404`).

## Fase 3 — Categorização e correção (M3)

### T13 — Categorias + regras padrão (seed) [BACK]
**O quê:** seed das categorias padrão (inclui Outros e Receitas) e regras padrão (mercado, delivery, transporte, assinaturas, moradia, farmácia, lazer…); `GET /categorias`.
**Depende de:** T04 · **Feito quando:** seed idempotente; "Outros"/"Receitas" protegidas (`is_sistema`).

### T14 — Normalização + motor de categorização (RN3) [BACK]
**O quê:** `NormalizadorDescricao` + `Categorizador` (usuário→padrão→Outros; keyword mais longa; prioridade; inativa ignorada; entrada→Receitas).
**Depende de:** T10,T13 · **Feito quando:** AC3.1–AC3.8 verdes; sem `nao_categorizada` ao fim da sync.
**Rastreia:** RN3.

### T15 — Lista de transações com filtros [BACK]
**O quê:** `GET /transacoes` (`mes`, `tipo`, `categoria_id`, `conta_id`, `ignorada`, `busca`, `page`) + `GET /transacoes/{id}`; paginação 20.
**Depende de:** T14 · **Feito quando:** filtros combinam com AND; paginação e busca testadas; `mes` inválido → `422`.

### T16 — Correção de categoria cria regra (RN4) [BACK]
**O quê:** `PATCH /transacoes/{id}/categoria` + derivação de keyword + retroativo protegido.
**Depende de:** T14 · **Feito quando:** AC4.1–AC4.8 verdes.
**Rastreia:** RN4.

### T17 — Métrica de auto-categorização ≥ 80% [BACK]
**O quê:** teste de feature que importa o seed canônico e mede a taxa (Outros = não categorizado).
**Depende de:** T14 · **Feito quando:** taxa ≥ 0.80 no seed; regressão quebra o teste.
**Rastreia:** AC3.9, §12.

## Fase 4 — Renda e orçamento (M4)

### T18 — Renda (`PUT /me/renda`) [BACK]
**O quê:** informar/limpar renda; `renda_informada`.
**Depende de:** T05 · **Feito quando:** `null` limpa; `0` é renda válida; AC7.5 base.

### T19 — Orçamento (RN5) [BACK]
**O quê:** `GET /orcamentos`, `PUT .../geral`, `PUT/DELETE .../categorias/{id}`; progresso calculado na leitura.
**Depende de:** T15,T18 · **Feito quando:** AC5.1–AC5.7 verdes (unicidade com NULL, limite 0, delete).

## Fase 5 — Dashboard e alertas (M5)

### T20 — Alertas 80%/100% (RN6) [BACK]
**O quê:** `CalculadoraAlerta` + campos `percentual`/`alerta` em orçamentos/dashboard.
**Depende de:** T19 · **Feito quando:** AC6.1–AC6.6 verdes (fronteiras 79/80/99/100/120, limite 0).
**Rastreia:** RN6.

### T21 — Dashboard (RN7) [BACK]
**O quê:** `GET /dashboard` (renda, gastos, saldo, entradas, por categoria, alertas, última sync).
**Depende de:** T20 · **Feito quando:** AC7.1–AC7.7 verdes; renda nula → saldo `null`.

## Fase 6 — Telas (M6) [FRONT]

### T22 — Tokens, tema e componentes base
**O quê:** tokens (cor/4px/tipo/raio/sombra), primitivos (Button, Card, Barra de orçamento com marcas 80/100, Skeleton), formatação de moeda/percentual.
**Depende de:** T06 · **Feito quando:** preview com as 3 screens; sem AI-slop; contraste AA.

### T23 — Login / Cadastro (+ estados)
**Depende de:** T22 · **Feito quando:** fluxo real contra API; estados loading/error/success; a11y.

### T24 — Onboarding (renda + categorias)
**Depende de:** T18,T23 · **Feito quando:** salva renda; partial quando categorias pendentes; < 2 min.

### T25 — Conectar banco (lista + consentimento simulado + importação)
**Depende de:** T12,T22 · **Feito quando:** conectar → sincronizar com progresso → sucesso; estados empty/error/partial.

### T26 — Dashboard
**Depende de:** T21,T25 · **Feito quando:** "ainda pode gastar" + gasto vs renda + barras por categoria + progresso; skeleton/empty/error.

### T27 — Transações (busca, filtros, detalhe, correção)
**Depende de:** T15,T16 · **Feito quando:** filtros funcionam; corrigir categoria com prompt "aplicar a semelhantes"; estados loading/empty/error/partial.

### T28 — Orçamento (editar limites)
**Depende de:** T19 · **Feito quando:** geral + por categoria; alerta visual 80/100; empty/error.

### T29 — Configurações (contas, desconectar, sair)
**Depende de:** T12 · **Feito quando:** desconectar com confirmação; estado expirada/erro; logout.

### T30 — Passes de a11y e estados (todas as telas)
**Depende de:** T23–T29 · **Feito quando:** 6 estados por tela com evidência; labels/contraste/alvos verificados; `Reduce Motion`.

## Fase 7 — Qualidade e docs (M7)

### T31 — Seed de demonstração documentado [INFRA]
**O quê:** comando `demo:seed` (3 bancos, ~3 meses, casos embutidos) idempotente + doc.
**Depende de:** T11,T17 · **Feito quando:** roda 2× sem duplicar; casos presentes.

### T32 — CI completa + gates [INFRA]
**Depende de:** T07,T30 · **Feito quando:** CI verde com testes de API e app, lint, typecheck, build.

### T33 — README com como rodar + prints [INFRA]
**Depende de:** T31,T32 · **Feito quando:** outra pessoa roda do zero; prints 390×844 reais (sem link quebrado).

## Fase 8 — Fechamento (M8)

### T34 — Review ECC (segurança/a11y/código) + limpeza
**Depende de:** T33 · **Feito quando:** `security-review`, `code-reviewer`, `a11y` aplicados; pendências registradas; `.env.example` sem segredo.

### T35 — Fechamento e tag `v0.1.0`
**Depende de:** T34 · **Feito quando:** suíte + build verdes; histórico limpo; tag criada; deploy explicitamente pendente.

## Matriz de rastreabilidade (RN → tasks)

| RN | Tasks |
|---|---|
| RN1 | T09, T10, T12 |
| RN2 | T09, T11 |
| RN3 | T13, T14, T17 |
| RN4 | T16 |
| RN5 | T19 |
| RN6 | T20 |
| RN7 | T18, T21 |
