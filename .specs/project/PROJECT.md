# PROJECT — Gastô

Atualizado em: 2026-12-11
Status: Gate 1 (spec) entregue; aguardando revisão do Maestro
Projeto: 4º do portfólio · Repo proposto: `ccarvalho-jp/gasto`

## O que é

Aplicativo **mobile** (React Native + Expo) de controle financeiro pessoal. O
usuário "conecta" contas bancárias fictícias, o app importa os extratos, classifica
cada gasto por categoria, compara com a renda mensal e com o orçamento planejado, e
mostra **quanto já gastou e quanto ainda pode gastar**.

No MVP, **nenhuma conexão bancária real é feita**. Bancos, contas e transações são
fictícios, mas o código isola a fonte de dados atrás de uma interface `BankProvider`,
trocável por um agregador de Open Finance (ex.: Pluggy) sem reescrever o restante do
sistema.

## Problema real

Planilhas e anotações manuais são abandonadas em poucas semanas porque exigem
disciplina diária. Os apps dos bancos mostram só os dados de um banco. Quem tem mais
de uma conta não enxerga o total e não sabe para onde o dinheiro foi. O MVP prova
que é possível juntar extratos, categorizar automaticamente e responder, em segundos,
"quanto ainda posso gastar este mês?".

## Público e resultado esperado

| Ator | O que espera |
|---|---|
| Pessoa física (persona Marina, 26 — CLT, 2 bancos, delivery) | Visibilidade do gasto e um limite claro por categoria. |
| Autor do portfólio (avaliador) | Prova de mobile full-stack: domínio financeiro com regra real, camada de provider trocável, UI utilizável e mobile-first. |

**Promessa do produto:** "Saiba para onde seu dinheiro vai e quanto ainda pode
gastar, sem digitar nada."

## Objetivos mensuráveis

1. As **RN1–RN7** têm teste automatizado (domínio e API) e critério de aceite verificável.
2. Fluxo ponta a ponta local: cadastro → conectar banco fictício → importar → dashboard → corrigir categoria → definir orçamento → alerta.
3. Pelo menos **80%** das transações de seed são categorizadas automaticamente (medido, não estimado).
4. Reimportar o mesmo extrato não cria duplicata nem distorce totals (RN1); transferências próprias não contam como gasto nem renda (RN2).
5. Onboarding até a primeira conta conectada em **menos de 2 minutos** (cronometrado).
6. README permite outra pessoa rodar o projeto do zero (API + banco + app) sem o autor.

## Escopo do MVP

- Cadastro e login com e-mail e senha (token).
- Conectar banco fictício (fluxo de consentimento **simulado**) e importar extrato.
- `MockProvider` (determinístico) atrás da interface `BankProvider`.
- Categorização automática por regras de palavras-chave; correção manual que cria regra.
- Renda mensal (declarada) e orçamento mensal (geral + por categoria).
- Dashboard: saldo do mês, gasto vs renda, gasto por categoria, progresso do orçamento.
- Lista de transações com busca e filtros (período, categoria, conta).
- Alertas visuais de 80% e 100% do orçamento (derivados na leitura).
- Seed com 3 bancos, 1–2 contas cada e ~3 meses de transações, incluindo os casos de teste embutidos.

## Não-objetivos (MVP)

- Conexão bancária real / Open Finance / Pluggy em produção (interface pronta, implementação depois).
- Pagamentos, transferências reais, investimentos, cartão com fatura detalhada.
- Multiusuário compartilhado (casal/família).
- Categorização por IA, notificações push, metas de economia, exportação CSV/PDF.
- Publicação nas lojas e **deploy público** (adiado por decisão de 2026-12-09: local + README).
- LGPD completa (expurgo automatizado, criptografia de campo); princípios registrados em riscos.

## Restrições de arquitetura (não negociáveis)

- Monorepo: `api/` (Laravel 12, PHP 8.2, Sanctum) + `app/` (React Native + Expo) + `infra/` e MySQL 8 via Docker Compose.
- **Dinheiro em centavos (`*_centavos`, inteiro/BIGINT)**. Nunca `float`/`double`; o JSON trava campos `*_centavos` como inteiro e rejeita decimal (`422`).
- `transactions.id_externo` **único global** e namespaced por provedor/conta (RN1).
- Transferências próprias: `ignorada = true` + `par_transferencia_id` 1:1, auditável e reversível; **não** entram em nenhum total (RN2).
- Categorização determinística: **usuário → padrão → Outros**; nunca sobrescreve correção manual (`categoria_origem = usuario`) (RN3/RN4).
- Orçamento mensal: progresso calculado na leitura, nunca persistido; alerta em comparação inteira (`gasto*100 >= limite*80`) (RN5/RN6).
- Saldo disponível = renda declarada − gastos do mês; renda não informada ⇒ `saldo = null` (nunca 0) (RN7).
- Todos os valores monetários passam por conversão na borda do provider (decimal → centavos, half-up).
- Timezone `America/Sao_Paulo` (configurável por env); `data` de transação é `DATE` (sem hora).
- Nada de dado de teste fixo no código: seeders/factories separados; provider mock com **data-âncora injetável**.
- Acesso a recurso de outro usuário responde `404` (não vaza existência).

## Stack (decisão do Gate 1)

**API:** Laravel 12 · PHP 8.2 · Sanctum (Bearer token) · MySQL 8 · Docker Compose.
**App:** React Native + Expo (TypeScript) · Expo Router · TanStack Query.
**Qualidade:** PHPUnit/Pest em **MySQL real** (`gasto_test`), Jest + Testing Library no app, CI no GitHub Actions.

**Racional (Laravel 12 + MySQL vs Node + Postgres):**

- O portfólio já validou Laravel 12 + MySQL 8 + Sanctum + Docker Compose no EstoquePro (121 testes, gate final aprovado); repetir o stack reduz risco de fundação e reaproveita padrões de migrations, seeders e testes.
- PHP 8.2 + Composer + cliente `mysql` e Docker já estão disponíveis no ambiente; a pilha é verificável localmente sem serviço pago.
- O domínio financeiro (RN1–RN7) é o mesmo em qualquer stack; mudar para Node + Postgres alteraria tipos (`ENUM`→`TEXT + CHECK`; coluna gerada→índice parcial), o runner de testes e o pipeline, **sem** reduzir o trabalho de domínio. Nesse MVP, o provider mock e a API REST são o núcleo de valor — não a linguagem.
- Postgres seria preferível se houvesse exigência de índice parcial/`tsvector` ou integração Prisma; não é o caso do MVP. Registrado como alternativa (impacto catalogado na §"Hipóteses" da spec).

## Links

- Escopo + PRD (fonte de verdade): `docs/ESCOPO-MVP-E-PRD.md`.
- Coordenação do portfólio: `../docs/COORDENACAO.md`.
- Pack visual/ECC obrigatório: `../docs/SKILLS.md`.
- Spec do MVP: `.specs/features/mvp/spec.md`.
- Design/arquitetura: `.specs/features/mvp/design.md`.
- Tarefas: `.specs/features/mvp/tasks.md`.
- Roadmap: `.specs/project/ROADMAP.md` · Estado: `.specs/project/STATE.md`.

## Critério de sucesso do projeto (Definition of Done)

- [ ] RN1–RN7 implementadas e cobertas por testes verdes (domínio + API).
- [ ] Fluxo ponta a ponta local funcionando (API + banco + app no Expo).
- [ ] Seed de demonstração (3 bancos, ~3 meses) com os casos embutidos, separado do código.
- [ ] Categorização automática ≥ 80% no seed canônico (medido por teste).
- [ ] `app/` com as 7 telas, 6 estados por tela e a11y mobile (AA).
- [ ] Lint/typecheck/build/test verdes na API e no app; CI configurada.
- [ ] README com problema, stack, como rodar, decisões e prints.
- [ ] Histórico de commits convencionais, pequeno e legível.
- [ ] Deploy explicitamente pendente (fora do escopo imediato; só com OK do usuário).
