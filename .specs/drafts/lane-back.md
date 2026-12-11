# Lane BACK — Gate 1 (spec) — Gastô

| Campo | Valor |
|---|---|
| Projeto | Gastô (4º do portfólio) |
| Lane | **BACK** (modelagem, domínio, API, testes de regra) |
| Gate | **1 — Spec** (rascunho para revisão do Maestro) |
| Fontes | `Gastô/docs/ESCOPO-MVP-E-PRD.md` §5–§13, §21–§24; `docs/COORDENACAO.md` (2026-12-11) |
| Escopo deste doc | Especificação da camada de dados/domínio/API. **Sem código de feature.** Apenas contratos, regras e critérios de aceite. |
| Status | **Rascunho** — não implementado, não commitado. Depende do Gate 1 (stack e decisões abertas na §7). |
| Autor | Lane BACK (subagente), 2026-12-11 |

> Convenção do documento: **D#** = decisão tomada com racional; **H#** = hipótese a validar no gate; **RN#** = regra de negócio (§10 do escopo); **AC#.#** = critério de aceite verificável.

---

## 0. Escopo da lane, premissas e decisões transversais

Esta lane entrega a **fonte de verdade** do domínio financeiro: schema, regras, contrato do provedor bancário, superfície REST e estratégia de testes. Não decide visual, telas nem copy (lane FRONT) e não decide runtime/CI/imagens (lane INFRA), embora dependa do stack acordado no Gate 1.

### 0.1 Stack (H0 — hipótese dependente do Gate 1)

- **API:** Laravel 12 + PHP 8.2+ (default do Maestro para o portfólio; a confirmar).
- **Banco:** MySQL 8 via Docker Compose (a confirmar; alternativa PostgreSQL).
- **Auth:** token stateless (Sanctum personal access tokens), `Authorization: Bearer`.
- **Testes:** PHPUnit/Pest com banco MySQL real dedicado (`gasto_test`), **não SQLite** — lição do Gate M1.1 do EstoquePro.

Racional: repetir o stack já validado no portfólio reduz risco de fundação e permite reaproveitar padrões de migrations/seed/testes. Impacto se mudar para Node/Postgres: o modelo lógico e as regras permanecem; mudam tipos (ex.: `ENUM` → `TEXT + CHECK`, coluna gerada → índice parcial) e o runner de testes.

### 0.2 Dinheiro: inteiro em centavos (D0.1)

**Decisão:** todo valor monetário é **inteiro de centavos de BRL** (`*_centavos`, `BIGINT`). Nunca `float`/`double`; nunca `DECIMAL` no caminho de cálculo do MVP.

Racional:
- Elimina erro de ponto flutuante em somas de dashboard, progresso de orçamento e comparação de transferências.
- O precedente do portfólio (EstoquePro) já fixou “dinheiro em centavos (int)” como decisão do Maestro.
- `BIGINT` cobre com folga 3 meses (e anos) de histórico pessoal; `INT` também bastaria, mas `BIGINT` evita migração futura.
- O contrato HTTP canônico expõe inteiros (`valor_centavos`, `renda_mensal_centavos`, `limite_centavos`). O FRONT formata para “R$ 1.234,56”. **Valores monetários não são aceitos como `float` JSON**; se um cliente enviar `12.34`, a API rejeita (`422`).

Conversão na borda do provedor (Pluggy devolve número decimal): o adapter converte para centavos com arredondamento **half-up** e valida que o resultado é inteiro e `> 0`; a conversão é testada com casos de fronteira (`0.005`, `19.999`, dízimas). Detalhe na §3.5.

### 0.3 Competência mensal e fuso (D0.2)

**Decisão:** transações guardam **`data` como `DATE` (sem hora)**; o “mês” é o mês-calendário dessa data no fuso da aplicação (`America/Sao_Paulo`, parametrizável por env). Orçamento usa `mes` como `DATE` no **primeiro dia do mês** (`CHECK (DAY(mes) = 1)`).

Racional:
- Extratos são fornecidos por **data** (não instante); Pluggy retorna `date` `YYYY-MM-DD`. Guardar hora cria ambiguidade de fuso sem ganho.
- Evita o bug clássico “compra às 23:30 cai no mês seguinte” que existiria ao converter timestamp UTC.
- `DATE` de primeiro dia permite comparação de faixa (`>= mes AND < mes+1`) e é portável entre MySQL e Postgres.
- Hipótese **H1:** usuário único por conta, fuso único; multiusuário compartilhado está fora do MVP.

### 0.4 Identidade externa namespaced (D0.3)

**Decisão:** `transactions.id_externo` é **único global** e armazenado já namespaced por provedor e conta:
`<provider>:<conexao_ref>:<conta_ref>:<id_transacao_provider>` (ex.: `mock:banco-alfa:acc-001:tx-000123`).
`accounts.id_externo` segue o mesmo princípio (`<provider>:<conta_ref>`).

Racional:
- Atende literalmente RN1 (“`id_externo` é único”) com um índice `UNIQUE` simples.
- Evita colisão entre provedores/contas quando a Pluggy entrar (IDs de itens diferentes podem coincidir em formato).
- Torna o dedup auditável e independente do banco de origem.

Alternativa considerada: `UNIQUE (account_id, id_externo)` sem namespace. Rejeitada porque o escopo pede unicidade do `id_externo` e porque a chave composta não protege contra reimportação em outra conta (erro de mapeamento). O namespace resolve os dois casos.

### 0.5 Revogação é soft delete de conexão (D0.4)

**Decisão:** desconectar banco **não apaga** conexão, contas nem transações: grava `status = revogada` e `revogada_em`. Sync futuro é bloqueado; histórico continua visível e entra nos totais do período (o dinheiro existiu). Exclusão definitiva de dados é assunto de LGPD, fora do MVP.

Racional: apagar histórico distorceria meses passados e destruiria a auditoria; revogar consentimento é a ação de produto pedida (RF-B5), não exclusão de dados.

### 0.6 Enums e vocabulário (D0.5)

Valores persistidos em **português**, minúsculos, estáveis (não traduzir no banco):

- `connections.status`: `pendente` · `ativa` · `expirada` · `erro` · `revogada`
- `accounts.tipo`: `corrente` · `poupanca` (MVP). `cartao`/`investimento` reservados para depois (fora do MVP).
- `transactions.tipo`: `entrada` · `saida`
- `transactions.categoria_origem`: `usuario` · `regra_usuario` · `regra_padrao` · `nao_categorizada`
- `transactions.ignorada_motivo`: `transferencia_propria` · `manual` (NULL quando não ignorada)
- `category_rules.escopo`: `padrao` (sistema) · `usuario`
- `budgets`: `category_id NULL` significa **orçamento geral**.

Racional: o escopo e as telas são PT-BR; enums em português evitam camada de tradução e erros de mapeamento no gate. A API expõe exatamente esses valores.

---

## 1. Modelo de dados

### 1.1 Convenções

- Chaves primárias `BIGINT UNSIGNED AUTO_INCREMENT` (`id`), FKs do mesmo tipo.
- `created_at`/`updated_at` em todas as tabelas mutáveis, **exceto** `transactions` que também os tem (necessário para auditoria de importação), e `category_rules`.
- Strings com `utf8mb4` e colação **case-insensitive** (`utf8mb4_0900_ai_ci` no MySQL 8) — mas a normalização de busca/regra é feita na aplicação para ser determinística e portável.
- Constraints nomeadas (`ck_`, `uq_`, `fk_`, `ix_`) para erros claros e testes.
- Nada de `ON DELETE CASCADE` a partir de `users` no MVP (exclusão de conta não existe); conexões são revogadas, não apagadas. Ver §1.9.

### 1.2 Mapa escopo → schema

| Entidade do escopo | Tabela | Observação |
|---|---|---|
| users | `users` | `senha` vira `senha_hash` (nunca senha em claro). |
| connections | `connections` | Ganha `provider`, refs do provedor, status ampliado e datas de consentimento/sync. |
| accounts | `accounts` | Ganha `id_externo` do provedor e `saldo_atualizado_em`. |
| transactions | `transactions` | Ganha `user_id` desnormalizado (tenant), `descricao_normalizada`, `categoria_origem`, vínculo de transferência. |
| categories | `categories` | Ganha `slug` estável e `is_sistema`; escopo global no MVP. |
| category_rules | `category_rules` | Ganha keyword normalizada, prioridade e escopo. |
| budgets | `budgets` | `mes` como data do 1º dia; unicidade tratada para o caso “geral” (NULL). |

### 1.3 `users`

| Coluna | Tipo | Nulo | Default | Constraint / índice | Notas |
|---|---|---|---|---|---|
| `id` | BIGINT UNSIGNED | não | AI | PK | |
| `nome` | VARCHAR(120) | não | — | | `trim`, 2–120 |
| `email` | VARCHAR(254) | não | — | **UNIQUE** `uq_users_email` | salvo em lowercase + trim; validação de formato |
| `senha_hash` | VARCHAR(255) | não | — | | bcrypt/argon2id; **nunca** exposta em resource |
| `renda_mensal_centavos` | BIGINT UNSIGNED | **sim** | NULL | `CHECK >= 0` | NULL = ainda não informada (onboarding pendente) |
| `renda_atualizada_em` | TIMESTAMP | sim | NULL | | auditoria da última alteração de renda |
| `created_at` | TIMESTAMP | não | now | | |
| `updated_at` | TIMESTAMP | não | now | | |

Índices: `uq_users_email`.

Racional de `renda_mensal_centavos` nullable: `0` é uma renda válida (sem renda) e não pode ser confundido com “não informado”. O dashboard distingue `renda_informada: false`. **H2:** o MVP usa a renda declarada como constante para todos os meses; renda variável por mês (PRD RF-E2/E5) fica para depois. O dashboard exibirá também “entradas recebidas no mês” (soma de `entrada`, não ignoradas) apenas como informação, sem substituir a renda declarada.

### 1.4 `connections`

| Coluna | Tipo | Nulo | Default | Constraint / índice | Notas |
|---|---|---|---|---|---|
| `id` | BIGINT UNSIGNED | não | AI | PK | |
| `user_id` | BIGINT UNSIGNED | não | — | FK `users`; `ix_connections_user_status (user_id, status)` | dono do consentimento |
| `provider` | ENUM(`mock`,`pluggy`) | não | `mock` | | implementação usada |
| `banco_ref` | VARCHAR(64) | não | — | | id do banco no provedor |
| `banco_nome` | VARCHAR(120) | não | — | | snapshot para exibição mesmo se o provedor mudar |
| `conexao_ref` | VARCHAR(191) | sim | NULL | `UNIQUE (provider, conexao_ref)` | item/consentimento no provedor; NULL para mock até conectar |
| `status` | ENUM(...) | não | `pendente` | `ix_connections_user_status` | `ativa` no mock após consentimento |
| `consentimento_em` | TIMESTAMP | sim | NULL | | quando o usuário “autorizou” |
| `expira_em` | TIMESTAMP | sim | NULL | | validade do consentimento (mock: +1 ano); futuro Pluggy |
| `revogada_em` | TIMESTAMP | sim | NULL | | preenchido ao desconectar |
| `ultima_sincronizacao_em` | TIMESTAMP | sim | NULL | | |
| `erro_codigo` | VARCHAR(40) | sim | NULL | | último erro de sync |
| `erro_mensagem` | VARCHAR(255) | sim | NULL | | mensagem amigável (sem PII) |
| `created_at`/`updated_at` | TIMESTAMP | não | now | | |

Índices: `ix_connections_user_status`, `uq_connections_provider_ref`.

Racional do `conexao_ref` + `provider`: é o ponto de troca para Pluggy (`itemId`), sem alterar o domínio. `banco_nome` é snapshot para o histórico não depender de catálogo externo.

### 1.5 `accounts`

| Coluna | Tipo | Nulo | Default | Constraint / índice | Notas |
|---|---|---|---|---|---|
| `id` | BIGINT UNSIGNED | não | AI | PK | |
| `connection_id` | BIGINT UNSIGNED | não | — | FK `connections`; `ix_accounts_connection` | |
| `id_externo` | VARCHAR(191) | não | — | **UNIQUE** `uq_accounts_externo` | namespaced (`mock:...`) |
| `tipo` | ENUM(`corrente`,`poupanca`) | não | — | | MVP; cartão/investimento fora |
| `nome` | VARCHAR(120) | sim | NULL | | rótulo amigável (“Conta corrente”) |
| `saldo_centavos` | BIGINT | não | 0 | | **assinado** (conta pode ficar negativa); snapshot do provedor, não fonte de gasto |
| `saldo_atualizado_em` | TIMESTAMP | sim | NULL | | |
| `created_at`/`updated_at` | TIMESTAMP | não | now | | |

Índices: `ix_accounts_connection`, `uq_accounts_externo`.

Racional: `saldo_centavos` é **informativo** (reconciliação com o banco), não participa de RN7. O saldo disponível do mês é calculado por renda − gastos (RN7), nunca por soma de saldos bancários. Isso evita acoplar o dashboard a snapshots que a Pluggy atualiza com atraso.

### 1.6 `categories`

| Coluna | Tipo | Nulo | Default | Constraint / índice | Notas |
|---|---|---|---|---|---|
| `id` | BIGINT UNSIGNED | não | AI | PK | |
| `slug` | VARCHAR(40) | não | — | **UNIQUE** | estável para seed/regras/testes (`mercado`, `outros`, `receitas`) |
| `nome` | VARCHAR(60) | não | — | **UNIQUE** | exibição |
| `icone` | VARCHAR(40) | não | — | | nome de ícone (decisão visual é da lane FRONT) |
| `cor` | CHAR(7) | não | — | `CHECK (cor REGEXP '^#[0-9A-Fa-f]{6}$')` | hex |
| `is_sistema` | BOOLEAN | não | false | | `true` para as padrão; `Outros` não pode ser excluída |
| `ordem` | SMALLINT UNSIGNED | não | 0 | | ordenação de exibição |
| `created_at`/`updated_at` | TIMESTAMP | não | now | | |

**D1.6:** no MVP as categorias são **globais do sistema** (sem `user_id`). O onboarding “escolher categorias iniciais” seleciona quais exibir, não cria categorias. Categorias personalizadas (PRD RF-D2) exigiriam `user_id NULL` + unicidade por dono e ficam para v1. A API do MVP expõe **somente leitura** de categorias; regras são por usuário. Racional: o schema do escopo não tem `user_id` em `categories`; adicionar agora amplia superfície e testes sem necessidade do MVP.

Categorias padrão sugeridas (seed, não hardcode de domínio): Mercado, Delivery/Restaurantes, Transporte, Moradia (luz/água/internet), Assinaturas, Saúde/Farmácia, Lazer, Educação, Compras, **Outros** (reservada), **Receitas** (sistema, para entradas). Ícones/cores finais são da lane FRONT/design.

### 1.7 `category_rules`

| Coluna | Tipo | Nulo | Default | Constraint / índice | Notas |
|---|---|---|---|---|---|
| `id` | BIGINT UNSIGNED | não | AI | PK | |
| `user_id` | BIGINT UNSIGNED | **sim** | NULL | FK `users` | NULL = regra **padrão** (sistema) |
| `escopo` | ENUM(`padrao`,`usuario`) | não | — | `ix_rules_escopo` | redundante com `user_id`, mas explícito para query/seed |
| `palavra_chave` | VARCHAR(120) | não | — | | como digitada (exibição) |
| `palavra_chave_normalizada` | VARCHAR(120) | não | — | | lowercase, sem acento, espaços colapsados; 3–120 |
| `category_id` | BIGINT UNSIGNED | não | — | FK `categories`; `ix_rules_category` | |
| `prioridade` | SMALLINT UNSIGNED | não | 100 | `ix_rules_owner_prioridade` | menor = avaliada antes, dentro do mesmo escopo |
| `ativa` | BOOLEAN | não | true | | desativar sem apagar |
| `dono_chave` | BIGINT UNSIGNED | gerada (stored) | — | **UNIQUE `uq_rules_owner_keyword (dono_chave, palavra_chave_normalizada)`** | `COALESCE(user_id, 0)` — resolve o NULL do MySQL |
| `created_at`/`updated_at` | TIMESTAMP | não | now | | |

Índices: `uq_rules_owner_keyword`, `ix_rules_owner_prioridade (dono_chave, prioridade)`, `ix_rules_category`.

Racional da coluna gerada `dono_chave`: no MySQL, `UNIQUE (user_id, palavra_chave)` permite infinitas linhas com `user_id NULL` (NULLs são distintos), o que duplicaria regras padrão. A chave gerada com `COALESCE(user_id, 0)` garante **uma regra por keyword por dono**. Em PostgreSQL a alternativa é índice único parcial (`WHERE user_id IS NULL` + `WHERE user_id IS NOT NULL`); a spec registra as duas implementações possíveis, a escolher no Gate 1.

Uma regra mapeia **uma keyword → uma categoria** por dono. Alterar a categoria de uma keyword existente é `UPDATE` (upsert), não cria duplicata. Regras padrão são imutáveis pelo usuário (só leitura); regras do usuário são CRUD do próprio dono.

### 1.8 `transactions`

| Coluna | Tipo | Nulo | Default | Constraint / índice | Notas |
|---|---|---|---|---|---|
| `id` | BIGINT UNSIGNED | não | AI | PK | |
| `account_id` | BIGINT UNSIGNED | não | — | FK `accounts`; `ix_tx_account_date (account_id, data)` | |
| `user_id` | BIGINT UNSIGNED | não | — | FK `users`; `ix_tx_user_date (user_id, data)` | **desnormalizado** do dono da conexão (tenant) |
| `id_externo` | VARCHAR(191) | não | — | **UNIQUE `uq_tx_externo`** | namespaced (D0.3) |
| `data` | DATE | não | — | `ix_tx_user_date`, `ix_tx_account_date` | competência (sem hora) |
| `descricao` | VARCHAR(512) | não | — | | texto bruto do provedor (exibição) |
| `descricao_normalizada` | VARCHAR(512) | não | — | `ix_tx_desc_norm` (prefixo) | lowercase/sem acento/espaços colapsados (busca e regras) |
| `valor_centavos` | BIGINT UNSIGNED | não | — | `CHECK > 0` | **sempre positivo**; sinal vem de `tipo` |
| `tipo` | ENUM(`entrada`,`saida`) | não | — | `ix_tx_user_tipo_ignorada (user_id, tipo, ignorada, data)` | |
| `category_id` | BIGINT UNSIGNED | **sim** | NULL | FK `categories`; `ix_tx_category_date (category_id, data)` | NULL = não categorizada |
| `categoria_origem` | ENUM(...) | não | `nao_categorizada` | | impede sobrescrever correção manual |
| `ignorada` | BOOLEAN | não | false | `ix_tx_user_tipo_ignorada` | transferência própria ou manual |
| `ignorada_motivo` | ENUM(`transferencia_propria`,`manual`) | sim | NULL | `CHECK` | obrigatório quando `ignorada = true` |
| `par_transferencia_id` | BIGINT UNSIGNED | sim | NULL | FK `transactions`; **UNIQUE** `uq_tx_par` | vínculo 1:1 da transferência própria |
| `created_at`/`updated_at` | TIMESTAMP | não | now | | |

Constraints:
- `ck_tx_valor_positivo`: `valor_centavos > 0`.
- `ck_tx_ignorada_motivo`: `ignorada = false AND ignorada_motivo IS NULL` **ou** `ignorada = true AND ignorada_motivo IS NOT NULL`.
- `uq_tx_par`: cada transação participa de no máximo **um** par (NULLs múltiplos permitidos).
- `ck_tx_par_nao_self`: `par_transferencia_id <> id` (validação de aplicação; CHECK com auto-referência é frágil em alguns SGBDs).

Índices adicionais: `uq_tx_externo`, `ix_tx_user_date`, `ix_tx_account_date`, `ix_tx_category_date`, `ix_tx_user_tipo_ignorada`. Para busca textual (`q`), o MVP usa `LIKE` sobre `descricao_normalizada` com índice de prefixo; se o volume crescer, evolui para FULLTEXT/tsvector (marcado como otimização futura, não MVP).

**D1.8a — valor positivo + tipo (não assinado).** Racional: o escopo define `valor` + `tipo (entrada ou saída)`; manter o valor positivo evita dupla negativa e deixa a intenção explícita. Agregados usam expressão derivada: entrada soma, saída subtrai. Testes cobrem que nenhum agregado usa `valor` sem considerar `tipo`.

**D1.8b — `user_id` desnormalizado.** Racional: toda consulta de transação é por usuário; sem a coluna, cada filtro faria join `transactions → accounts → connections`. A coluna é preenchida **na importação** a partir de `accounts.connection.user_id` e validada por teste de consistência. O PRD §24 pede “índices por usuário e data nas transações” — a desnormalização atende diretamente.

**D1.8c — `categoria_origem` (extensão ao escopo).** Sem ela, uma re-execução de regras sobrescreveria correções manuais (violando RN4). Valores: `usuario` (manual, intocável por regra), `regra_usuario`, `regra_padrao`, `nao_categorizada`. É a única extensão de campo realmente indispensável desta lane.

### 1.9 `budgets`

| Coluna | Tipo | Nulo | Default | Constraint / índice | Notas |
|---|---|---|---|---|---|
| `id` | BIGINT UNSIGNED | não | AI | PK | |
| `user_id` | BIGINT UNSIGNED | não | — | FK `users`; `ix_budgets_user_mes (user_id, mes)` | |
| `category_id` | BIGINT UNSIGNED | **sim** | NULL | FK `categories` | NULL = **orçamento geral** |
| `mes` | DATE | não | — | `CHECK (DAY(mes) = 1)`; `ix_budgets_user_mes` | competência (1º dia) |
| `limite_centavos` | BIGINT UNSIGNED | não | — | `CHECK >= 0` | 0 = limite zero (qualquer gasto estoura) |
| `categoria_chave` | BIGINT UNSIGNED | gerada (stored) | — | **UNIQUE `uq_budgets_user_mes_cat (user_id, mes, categoria_chave)`** | `COALESCE(category_id, 0)` |
| `created_at`/`updated_at` | TIMESTAMP | não | now | | |

Racional da coluna gerada: mesmo problema de NULL do MySQL — sem ela, seria possível criar **dois orçamentos gerais** no mesmo mês. A chave `COALESCE(category_id, 0)` garante um geral e um por categoria. Em PostgreSQL: índice único parcial para o geral + único composto para categorias. Teste dedicado cobre “dois PUT gerais no mesmo mês = um registro”.

`limite_centavos = 0` é permitido e significa “não posso gastar nada nesta categoria”; o progresso trata `gasto > 0` como 100%+ (ver RN5/RN6). Para “sem orçamento”, **não existe linha** (não usar 0 como sinônimo de ausente).

### 1.10 Relacionamentos e integridade

```
users 1─N connections 1─N accounts 1─N transactions
users 1─N category_rules (user_id NULL = regra padrão)
users 1─N budgets
categories 1─N transactions / category_rules / budgets
transactions 1─0..1 transactions (par_transferencia_id, 1:1)
```

- FKs `RESTRICT` por padrão. Revogar conexão é `UPDATE status`, não `DELETE`.
- Exclusão de usuário não existe no MVP; quando existir (LGPD), a ordem de exclusão será `transactions → accounts → connections → rules → budgets → users` em transação.
- `transactions.user_id` deve sempre coincidir com `accounts.connection.user_id`; teste de integridade garante (job/asserção de importação).
- `par_transferencia_id` só é preenchido para pares do **mesmo usuário**, contas diferentes, tipos opostos e mesmo valor absoluto (validado na aplicação + teste).

### 1.11 Índices consolidados (justificativa por consulta)

| Índice | Atende |
|---|---|
| `uq_users_email` | login/unicidade |
| `ix_connections_user_status` | listar conexões por usuário/status |
| `uq_connections_provider_ref` | idempotência de consentimento por item |
| `uq_accounts_externo` | upsert de conta na sync |
| `ix_accounts_connection` | contas por conexão |
| `uq_tx_externo` | **RN1** (dedup) |
| `ix_tx_user_date` | dashboard/extrato por mês (consulta mais quente) |
| `ix_tx_account_date` | filtro por conta |
| `ix_tx_category_date` | gasto por categoria no mês |
| `ix_tx_user_tipo_ignorada` | totais (entrada/saída, ignoradas) |
| `uq_tx_par` | 1:1 de transferência |
| `uq_rules_owner_keyword` | dedup de regra por dono |
| `ix_rules_owner_prioridade` | avaliação ordenada das regras |
| `uq_budgets_user_mes_cat` | orçamento único por mês/categoria/geral |

### 1.12 Extensões ao modelo do escopo (resumo e porquê)

| Extensão | Onde | Por quê | Custo |
|---|---|---|---|
| `users.renda_atualizada_em` | users | auditoria da renda declarada | baixo |
| `connections.provider/conexao_ref/expira_em/erro_*` | connections | troca Mock↔Pluggy e status de consentimento (RF-B3/B4/B6) | baixo |
| `accounts.id_externo/nome/saldo_atualizado_em` | accounts | upsert idempotente e exibição | baixo |
| `transactions.user_id` | transactions | performance e isolamento por tenant | baixo (preenchido na importação) |
| `transactions.descricao_normalizada` | transactions | regras e busca determinísticas | baixo |
| `transactions.categoria_origem` | transactions | **RN4** sem sobrescrever correção manual | indispensável |
| `transactions.par_transferencia_id` | transactions | **RN2** auditável e reversível | indispensável |
| `categories.slug/is_sistema` | categories | estabilidade de seed/regras e proteção de “Outros” | baixo |
| `category_rules.escopo/prioridade/normalizada/dono_chave` | category_rules | prioridade RN3 e unicidade com NULL | indispensável |
| `budgets.categoria_chave` | budgets | unicidade do orçamento geral com NULL | indispensável |

Campos do escopo **não** alterados: `users.nome/email/senha(→hash)/renda_mensal`, `connections.banco/status/criado_em`, `accounts.tipo/saldo`, `transactions.data/descricao/valor/tipo/ignorada`, `categories.nome/icone/cor`, `budgets.mes/limite`. Apenas nomes técnicos e tipos foram fixados.

---

## 2. Regras de negócio (RN1–RN7)

Princípios transversais aplicados a todas as RNs:
- **Totais nunca incluem `ignorada = true`** (transferências próprias e ignoradas manuais) e nunca contam duas vezes (RN1).
- **“Gasto do mês”** = soma de `saida` com `data` no mês, `ignorada = false`. **“Renda do mês”** = `users.renda_mensal_centavos` declarada (H2), não a soma de entradas.
- Cálculos monetários em centavos inteiros; nenhum `float` no domínio.
- Toda regra tem teste de unidade (domínio) **e** teste de feature (HTTP) quando há endpoint.

### RN1 — Deduplicação por `id_externo`

**Enunciado (escopo §10.1):** uma transação nunca é importada duas vezes; o `id_externo` é único.

**Decisão:** a importação é um **upsert idempotente** chaveado por `id_externo` namespaced (D0.3). Reimportar a mesma janela não cria linhas nem altera totais. O índice `UNIQUE` é a última linha de defesa (protege concorrência).

Fluxo:
1. Provider devolve transações da janela (mock: seed; pluggy: API).
2. Para cada item, normaliza para o DTO interno (`id_externo`, `data`, `descricao`, `valor_centavos`, `tipo`, `account_ref`).
3. `INSERT ... ON CONFLICT/duplicate-key ignore` (ou `firstOrCreate` em transação). Item já existente = **duplicado** (não atualiza nada no MVP; transações pendentes que mudam de valor estão fora do MVP — RF-C5).
4. Contabiliza no resumo: `recebidas`, `novas`, `duplicadas`, `ignoradas`, `transferencias_detectadas`, `erros`.
5. Aplica categorização (RN3) **somente nas novas** e detecção de transferência (RN2) **somente nas novas**.

Erros: falha de provedor → `502 PROVIDER_INDISPONIVEL`/`PROVEDOR_*` e conexão marcada `erro`; duplicata não é erro.

Critérios de aceite:
- [ ] **AC1.1** Sincronizar duas vezes a mesma janela: 1ª `novas = N`, 2ª `novas = 0`, `duplicadas = N`; contagem e somas de transações inalteradas.
- [ ] **AC1.2** Duas transações com mesma data/valor/descrição e `id_externo` diferente são **ambas** mantidas (dedup é por id, não por conteúdo).
- [ ] **AC1.3** Inserção concorrente do mesmo `id_externo` (duas syncs simultâneas) resulta em **uma** linha; a perdedora conta como duplicada e a requisição não falha.
- [ ] **AC1.4** Reimportar depois de uma correção manual **não** sobrescreve `category_id`/`ignorada` da linha existente.
- [ ] **AC1.5** `id_externo` global único: o mesmo id vindo de outra conta/provedor com namespace diferente não colide; sem namespace, a segunda inserção é rejeitada (teste do formato).
- [ ] **AC1.6** O resumo da importação fecha: `recebidas = novas + duplicadas + erros` (itens contabilizados uma única vez).

**H3 (risco aceito):** se um provedor **regenerar** o id externo para a mesma transação, a dedup falha. Mitigação futura: fingerprint de conteúdo (`account + data + valor + descrição + ocorrência`) como segunda chave; **não** no MVP. Monitorar `duplicadas` anômalo. Registrado em R2 (§6).

### RN2 — Transferências entre contas próprias são ignoradas

**Enunciado (escopo §10.2):** transferências entre contas do próprio usuário são marcadas como ignoradas e não contam como gasto nem como renda.

**Decisão:** detecção **pós-importação**, por pareamento determinístico, apenas quando **as duas pontas existem** nas contas do mesmo usuário. Uma transferência para fora (sem contraparte) **conta como saída** (conservador: pode ser pagamento real). Marcação é auditável e reversível.

Critérios de pareamento (todos obrigatórios):
1. Mesmo `user_id`.
2. `account_id` **diferente**.
3. `tipo` oposto (uma `saida`, uma `entrada`).
4. `valor_centavos` **igual**.
5. `|data_a − data_b| ≤ 3 dias` (janela; **H4** a confirmar).
6. Ao menos uma descrição casa com léxico de transferência (`TRANSFER`, `TED`, `DOC`, `PIX`, `ENTRE CONTAS`, `MESMA TITULARIDADE`, `APLICACAO`, `RESGATE`) **ou** o provedor sinaliza transferência (campo futuro).

Algoritmo:
1. Coletar candidatas novas do lote (saídas e entradas não pareadas).
2. Ordenar deterministicamente (`valor desc`, `data`, `id`).
3. Para cada saída, escolher a entrada de **menor diferença de data**; desempate por menor `id`.
4. Marcar as duas: `ignorada = true`, `ignorada_motivo = transferencia_propria`, `par_transferencia_id` cruzado. `uq_tx_par` garante 1:1.
5. Idempotente: rodar de novo não repareia nem desmarca.

Desfazer:
- `PATCH /transacoes/{id}/ignorar { "ignorada": false }` em uma ponta de par **desfaz o par**: limpa `par_transferencia_id` e `ignorada` das duas (senão o total ficaria assimétrico). Ação explícita do usuário tem precedência.

Critérios de aceite:
- [ ] **AC2.1** Par válido (R$ 500 saída em A, R$ 500 entrada em B, 1 dia de diferença, descrição “PIX TRANSFER”): **ambas** com `ignorada = true`, `motivo = transferencia_propria`, `par_transferencia_id` cruzado.
- [ ] **AC2.2** O par **não** entra em: gastos do mês, renda do mês, total por categoria, progresso de orçamento e saldo disponível (dashboard idêntico a antes do par).
- [ ] **AC2.3** Ponta única (saída sem entrada correspondente) **não** é ignorada; conta como gasto.
- [ ] **AC2.4** Mesmo valor e mesma data, mas **mesma conta** ou **mesmo tipo** → não pareia.
- [ ] **AC2.5** Valores diferentes → não pareia, mesmo com descrição “TED”.
- [ ] **AC2.6** Diferença de 3 dias pareia; 4 dias **não** pareia (fronteira da janela).
- [ ] **AC2.7** Duas saídas idênticas e uma entrada: apenas **uma** saída é pareada; a outra segue contando (1:1).
- [ ] **AC2.8** Desmarcar ignorada em uma ponta remove o par das duas e ambas voltam aos totais.
- [ ] **AC2.9** Repetir a detecção não altera pares existentes (idempotência).

### RN3 — Categorização usuário → padrão → “Outros”

**Enunciado (escopo §10.3):** aplica primeiro as regras do usuário, depois as padrão; sem correspondência, fica como “Outros”.

**Decisão:** motor de regras determinístico, sem IA, executado na importação de transações **novas** e ao criar/alterar regras (quando houver aplicação retroativa). Só `tipo = saida` participa da categorização de despesa; entradas recebem `Receitas` (categoria de sistema) ou ficam sem categoria, e **não** entram em “Outros”/gasto.

Normalização da descrição (`descricao_normalizada`):
- lowercase; remoção de acentos (NFD → ASCII); colapso de espaços; `trim`; remoção de pontuação irrelevante; limite 512.
- **Não** remover números por padrão (nº de cartão pode distinguir), mas a derivação de keyword da RN4 remove ruído.

Casamento:
- Regra casa se `palavra_chave_normalizada` for **substring** de `descricao_normalizada` (case/acento-insensível).
- Ordem: (1) `escopo = usuario` antes de `padrao`; (2) dentro do escopo, **keyword mais longa vence** (mais específica); (3) `prioridade` menor vence; (4) menor `id` desempata. Regras `ativa = false` são ignoradas.
- Vencedora define `category_id` e `categoria_origem = regra_usuario|regra_padrao`.
- Nenhuma regra → categoria **Outros** (`slug = outros`), `categoria_origem = regra_padrao` (fallback do sistema) — ou `nao_categorizada`? **Decisão:** usar `Outros` com `origem = regra_padrao`; `nao_categorizada` fica reservado para o instante entre inserção e execução do motor (não deve persistir ao fim da importação). Teste garante zero `nao_categorizada` após sync bem-sucedida.

Critérios de aceite:
- [ ] **AC3.1** Regra do usuário e regra padrão casam com a mesma descrição → vence a do usuário.
- [ ] **AC3.2** Duas regras do usuário casam → vence a keyword mais longa; empate de tamanho → menor `prioridade`; empate → menor `id` (determinístico).
- [ ] **AC3.3** Nenhuma regra casa → `Outros`; nunca fica sem categoria ao fim da importação.
- [ ] **AC3.4** `"SUPERMERCADO XYZ"`, `"supermercado xyz"` e `"Supermercado  Xyz"` casam a mesma regra (normalização).
- [ ] **AC3.5** Regra `ativa = false` não é aplicada.
- [ ] **AC3.6** Entrada (salário) **não** é classificada como gasto nem entra em “Outros”; recebe `Receitas` (ou NULL) e fica fora dos totais de despesa.
- [ ] **AC3.7** Reimportação não re-categoriza linha existente (preserva `usuario`, RN1/AC1.4).
- [ ] **AC3.8** O motor só altera `categoria_origem` diferente de `usuario`.

### RN4 — Correção de categoria cria regra para semelhantes

**Enunciado (escopo §10.4):** ao corrigir a categoria de uma transação, o app oferece criar uma regra para descrições semelhantes. Critério §12: “corrigir uma categoria muda as transações futuras semelhantes”.

**Decisão:** a correção da transação é **sempre** aplicada. A criação de regra é opcional e explícita (`criar_regra: true`), com keyword derivada automaticamente ou informada pelo usuário. A regra é **do usuário** e vale para importações futuras; a aplicação ao passado é opcional (`aplicar_retroativamente`, default **true**, alinhado ao PRD RF-D3).

Endpoint: `PATCH /transacoes/{id}/categoria`.

Derivação da keyword (quando não informada):
1. Normalizar a descrição.
2. Remover tokens puramente numéricos, datas (`DD/MM`, `MM/DD`), códigos longos (>8 dígitos), sufixos de parcela (`PARC 02/12`) e palavras genéricas (`PAGTO`, `COMPRA`, `DEBITO`, `CREDITO`, `CARTAO`).
3. Escolher o **maior token remanescente** (≥3 caracteres) ou os dois maiores unidos por espaço, se ambos ≥3.
4. Se nada sobrar, exigir keyword manual (`422 PALAVRA_CHAVE_OBRIGATORIA`).
5. Resultado determinístico (mesma descrição → mesma keyword), testado com casos do seed.

Regra de aplicação:
- `categoria_origem = usuario` na transação corrigida (manual, protegida).
- Criar/atualizar regra (`escopo = usuario`, `dono = usuário`) com a keyword → categoria. Se já existe keyword do usuário com outra categoria, **atualiza** (upsert); não duplica (RN3/`uq_rules_owner_keyword`).
- Retroativo (se habilitado): reavaliar transações do mesmo usuário cuja descrição contenha a keyword e cuja `categoria_origem` seja `regra_usuario`/`regra_padrao`/`nao_categorizada`; **nunca** `usuario`. Atualiza para a nova categoria com `origem = regra_usuario`.
- Futuro: a regra entra naturalmente no motor da RN3.

Critérios de aceite:
- [ ] **AC4.1** Corrigir categoria sem criar regra → transação muda, `origem = usuario`; nenhuma regra criada.
- [ ] **AC4.2** Corrigir com `criar_regra: true` → regra do usuário criada com keyword derivada e categoria escolhida.
- [ ] **AC4.3** Importar uma transação nova com descrição semelhante após a regra → já nasce na categoria corrigida (`origem = regra_usuario`).
- [ ] **AC4.4** Com `aplicar_retroativamente: true`, transações passadas semelhantes e **não corrigidas manualmente** mudam de categoria; as corrigidas manualmente (`origem = usuario`) **não** mudam.
- [ ] **AC4.5** Keyword derivada é determinística e não contém datas/números de parcela; caso ambíguo exige keyword manual (`422`).
- [ ] **AC4.6** A regra é isolada por usuário: não afeta transações de outro usuário.
- [ ] **AC4.7** Criar duas regras para a mesma keyword atualiza a existente (uma linha), não duplica (`uq_rules_owner_keyword`).
- [ ] **AC4.8** Regra padrão (sistema) não pode ser editada/excluída por usuário (`403`/`404`).

### RN5 — Orçamento mensal e progresso = gasto / limite

**Enunciado (escopo §10.5):** o orçamento é mensal; o progresso é o gasto da categoria dividido pelo limite.

**Decisão:** orçamento é um **upsert** por `(user_id, mes, categoria|geral)`; um geral (`category_id NULL`) e um por categoria. O progresso é calculado **na leitura** (sem valor persistido) para nunca divergir das transações.

Fórmulas (centavos inteiros):
- `gasto_categoria(mes) = Σ saida.valor_centavos` com `data` no mês, `ignorada = false`, `category_id = X`.
- `gasto_geral(mes) = Σ saida.valor_centavos` no mês, `ignorada = false` (todas as categorias, inclusive `Outros`).
- `progresso = gasto / limite` (razão); exposto como `percentual = floor(gasto * 100 / limite)` para exibição, mas **alertas usam comparação inteira** (`gasto * 100 >= limite * 80`), sem arredondar antes de comparar.
- `limite = 0`: `gasto = 0` → 0%, sem alerta; `gasto > 0` → `estourado` (100%+). Nunca divisão por zero.

Regras:
- `mes` válido (`YYYY-MM`); default = mês corrente no fuso da app.
- `PUT` é idempotente: mesmo payload não cria duplicata.
- Categoria inexistente → `422 CATEGORIA_INVALIDA`.
- Orçamento de categoria não soma no geral (são visões independentes; o geral é o teto total).
- `DELETE` remove o orçamento (não zera); “sem orçamento” ≠ “limite 0”.
- Cópia do mês anterior (RF-E4) é **desejável**, marcada como opcional (`POST /orcamentos/copiar`), não bloqueia o MVP.

Critérios de aceite:
- [ ] **AC5.1** `PUT` geral + `PUT` categoria no mesmo mês cria **duas** linhas; repetir qualquer `PUT` mantém **uma** linha por escopo (unicidade com NULL).
- [ ] **AC5.2** Gasto de R$ 300 em categoria com limite R$ 1.000 → progresso 30%.
- [ ] **AC5.3** Gasto inclui apenas `saida`, `ignorada = false`, do mês; entradas e transferências não entram.
- [ ] **AC5.4** Gasto geral = soma de todas as categorias (inclusive `Outros`), consistente com a soma por categoria.
- [ ] **AC5.5** `limite = 0` e gasto 0 → 0%; gasto > 0 → estourado; sem erro de divisão.
- [ ] **AC5.6** `mes` inválido → `422 MES_INVALIDO`.
- [ ] **AC5.7** `DELETE` remove o orçamento e o progresso deixa de existir (não vira 0%).

### RN6 — Alertas em 80% e 100%

**Enunciado (escopo §10.6):** alertas aparecem ao atingir 80% e 100% do limite.

**Decisão:** alerta é **derivado na leitura** (não persistido), calculado para cada orçamento (categoria e geral), com comparação inteira. A resposta do dashboard/orçamento carrega os alertas; a lane FRONT renderiza. Não há push no MVP (fora do escopo).

Níveis:
- `ok`: `gasto * 100 < limite * 80` (inclui limite ausente).
- `atencao`: `limite * 80 <= gasto * 100 < limite * 100` (a partir de 80%, antes de 100%).
- `estourado`: `gasto * 100 >= limite * 100` (100% ou mais).
- Limite 0: gasto 0 → `ok`; gasto > 0 → `estourado`.

Semântica de “atingir”: inclusiva no limite inferior (exatamente 80% = `atencao`; exatamente 100% = `estourado`). O alerta de 100% substitui o de 80% (não acumula dois para o mesmo orçamento).

Critérios de aceite:
- [ ] **AC6.1** 79,99% (ou 79%) → `ok`; **80% exato** → `atencao`; 99% → `atencao`; **100% exato** → `estourado`; 120% → `estourado`.
- [ ] **AC6.2** O alerta de uma categoria não depende do orçamento geral; ambos podem disparar.
- [ ] **AC6.3** Gastos ignorados (transferência) não empurram o percentual.
- [ ] **AC6.4** Limite 0 + gasto 0 → `ok`; limite 0 + gasto > 0 → `estourado`.
- [ ] **AC6.5** Sem orçamento → nenhum alerta (não inventar `ok` para escopo inexistente).
- [ ] **AC6.6** O nível é idempotente e recalculado a cada leitura (mudar transação muda o alerta sem job).

### RN7 — Saldo disponível do mês = renda − gastos

**Enunciado (escopo §10.7):** saldo disponível do mês = renda do mês menos gastos do mês.

**Decisão:**
- `renda_do_mes = users.renda_mensal_centavos` (declarada; H2). Se NULL → `renda_informada = false` e `saldo_disponivel_centavos = null` (o app pede onboarding), **não** tratar como zero.
- `gastos_do_mes = Σ saida.valor_centavos`, `ignorada = false`, `data` no mês.
- `saldo_disponivel = renda_do_mes − gastos_do_mes` (pode ser negativo; exibir “no vermelho”).
- Transferências próprias e duplicatas não entram (garantido por RN1/RN2).
- Entradas **não** substituem a renda declarada no MVP; são exibidas à parte como `entradas_recebidas_centavos` (informativo). **H2** a validar: se o gate preferir “renda realizada = soma de entradas”, muda apenas o cálculo do dashboard, não o schema.

Critérios de aceite:
- [ ] **AC7.1** Renda 5.000, gastos 3.200 → saldo 1.800 (centavos exatos).
- [ ] **AC7.2** Gastos > renda → saldo negativo (ex.: −250), sem clamp em zero.
- [ ] **AC7.3** Transferência própria de 1.000 entre contas não altera renda, gastos nem saldo.
- [ ] **AC7.4** Duplicata reimportada não altera nenhum dos três números (RN1).
- [ ] **AC7.5** Renda NULL → `renda_informada = false` e saldo `null`; API não responde 500 nem finge 0.
- [ ] **AC7.6** Transação de outro mês não entra no cálculo (fronteira de mês testada no dia 1 e no último dia).
- [ ] **AC7.7** Gasto com `ignorada = true` (manual) não entra.

---

## 3. Camada de integração bancária — contrato `BankProvider`

### 3.1 Objetivo do contrato

Isolar o domínio do fornecedor de Open Finance. O domínio só conhece **DTOs neutros** e três operações. Trocar `MockProvider` por `PluggyProvider` deve ser uma mudança de **binding no container**, sem tocar em RNs, endpoints ou testes de domínio.

```php
namespace App\Contracts;

interface BankProvider
{
    /** @return BancoDTO[] */
    public function listarBancos(): array;

    /** @return ContaBancariaDTO[] */
    public function listarContas(ConexaoRef $conexao): array;

    /** @param \DateTimeImmutable $desde @return TransacaoBancariaDTO[] */
    public function listarTransacoes(ConexaoRef $conexao, \DateTimeImmutable $desde): array;
}
```

### 3.2 DTOs (readonly, sem dependência de framework)

| DTO | Campos | Observações |
|---|---|---|
| `BancoDTO` | `codigo` (string), `nome` (string), `logoUrl` (?string) | `codigo` é o identificador do provedor (ex.: `001`, `pluggy:itau`) |
| `ConexaoRef` | `providerId` (string), `conexaoId` (string), `userId` (int) | opaco para o domínio; usado no namespacing de `id_externo` |
| `ContaBancariaDTO` | `idExterno`, `nome`, `tipo` (`corrente`/`poupanca`/`cartao`), `saldoCentavos` (?int), `moeda` (`BRL`) | `idExterno` já cru, sem namespace; o adapter de persistência aplica prefixo |
| `TransacaoBancariaDTO` | `idExterno`, `contaIdExterno`, `data` (`Y-m-d`), `descricao` (string crua), `valorCentavos` (int positivo), `tipo` (`entrada`/`saida`), `moeda` | `valorCentavos` **positivo**; sinal vem de `tipo` |

Regras do contrato:
- DTOs são **imutáveis** e não lançam exceção de validação; validação de negócio é do domínio.
- Nenhum DTO carrega `user_id`; o vínculo de tenant é responsabilidade da camada que chama (o provider recebe `ConexaoRef` já escopado).
- Valores monetários **sempre inteiros em centavos**. Conversão de decimal (Pluggy) acontece **dentro do adapter**, com arredondamento *half-up* explícito (`round($v * 100)` em PHP já é half-away-from-zero; documentar e testar com `0.005`).
- `moeda != BRL` no MVP: o adapter descarta e registra em log estruturado (`provider.moeda_nao_suportada`), contabilizado em `erros` do resumo de importação.

### 3.3 `MockProvider` — comportamento determinístico

Objetivo: permitir demo, testes e desenvolvimento front sem credenciais. **Determinístico por construção** — mesma entrada, mesma saída.

- `listarBancos()` retorna um catálogo fixo (ex.: Itaú, Nubank, Banco do Brasil, Inter) com `codigo` estável.
- `listarContas()` retorna 2 contas fixas por conexão: `mock:conta:corrente` (saldo fixo) e `mock:conta:cartao` (saldo `null`), com IDs estáveis por `conexaoId`.
- `listarTransacoes($conexao, $desde)` retorna um **seed fixo ancorado em data**, não em “hoje”:
  - O seed é definido relativo a uma **data-âncora injetável** (`MockProvider::__construct(ClockInterface $clock, ?string $ancora = null)`), default `2026-01-01`. Testes injetam âncora fixa.
  - O seed cobre **todos os casos de aceite** de RN2/RN3/RN7 (ver §5.3): salário, compras categorizáveis, par de transferência própria, transação ambígua, entrada avulsa, transação acima do orçamento.
  - `idExterno` no seed é sequencial e estável (`mock-tx-0001`…), garantindo idempotência testável em reimportação.
- O seed **não** é escrito em banco pelo provider; ele apenas devolve DTOs. A persistência é do caso de uso de importação.

Justificativa: um mock que usa `now()` produz testes não determinísticos e quebra a fronteira de mês. A âncora injetável resolve isso sem mockar o relógio global.

### 3.4 `PluggyProvider` — como entra depois

- Implementa a mesma interface; é registrado em `AppServiceProvider`:
  ```php
  $this->app->bind(BankProvider::class, fn ($app) =>
      config('services.bank_provider') === 'pluggy'
          ? $app->make(PluggyProvider::class)
          : $app->make(MockProvider::class)
  );
  ```
- Responsabilidades do adapter Pluggy:
  1. Autenticar (client credentials) e cachear token com TTL < expiração.
  2. Mapear `item`/`accounts`/`transactions` do Pluggy para os DTOs.
  3. Traduzir `amount` decimal → `valorCentavos` inteiro (half-up) e `type`/sinal → `tipo`.
  4. Mapear `accountId`/`transactionId` do Pluggy para `idExterno` namespaced (`pluggy:<conexao>:<conta>:<tx>`).
  5. Traduzir erros HTTP para a taxonomia de §3.5.
- **Webhooks/consentimento real** ficam fora do MVP (§8); o `PluggyProvider` no MVP é *pull* sob demanda (sync manual).

### 3.5 Taxonomia de erros da camada

| Exceção | Origem | Mapeamento API | Efeito na importação |
|---|---|---|---|
| `ProviderIndisponivelException` | timeout/5xx/rede | `503 PROVIDER_INDISPONIVEL` | nenhuma transação persistida (tudo-ou-nada por conta) |
| `ConsentimentoInvalidoException` | consentimento expirado/revogado | `409 CONSENTIMENTO_INVALIDO` | conexão marcada `status=erro`, mensagem ao usuário |
| `ContaNaoEncontradaException` | conta removida na origem | `404 CONTA_NAO_ENCONTRADA` | pula a conta, registra em `erros` |
| `DadoInvalidoException` | DTO inconsistente (valor 0, data inválida) | `422 DADO_INVALIDO` | transação pulada, entra em `erros` |

Regra: falha de **infraestrutura** (provider fora) aborta a importação da conta e **não** grava parcial; falha de **dado** (uma transação ruim) é isolada e contabilizada em `erros`, sem abortar as demais.

### 3.6 Responsabilidades de sincronização

- O provider **não** conhece banco, idempotência nem usuário. Ele só entrega DTOs.
- A idempotência (RN1), o pareamento de transferências (RN2) e a categorização (RN3) são do **caso de uso `ImportarTransacoes`**, que orquestra: `listarContas` → para cada conta `listarTransacoes` → normaliza → upsert → pós-processa (RN2/RN3).
- `desde` padrão da sincronização manual: primeiro dia do mês corrente menos 1 mês (janela de segurança), configurável; sempre normalizado para `Y-m-d` em `America/Sao_Paulo`.

---

## 4. Superfície REST

### 4.1 Convenções transversais

- Base: `/api`. Versão implícita no MVP (sem `/v1`); versionamento futuro por header.
- Auth: **Laravel Sanctum**, Bearer token. Rotas protegidas por `auth:sanctum`.
- Envelope de sucesso: recurso direto ou `{ "data": [...], "meta": {...} }` em listas.
- Envelope de erro (único): `{ "error": { "code": "...", "message": "...", "details": {...} } }`.
- Paginação: **fixa em 20** no MVP (`?page=`), `meta: { page, per_page: 20, total }`. Sem cursor no MVP.
- Isolamento multi-tenant: todo recurso é escopado por `user_id`; acesso a recurso de outro usuário → **404** (não 403, para não vazar existência).
- Datas `Y-m-d`; dinheiro **sempre inteiro de centavos** no JSON (`*_centavos`); JSON com decimal em campo monetário → `422 VALOR_MONETARIO_INVALIDO`.
- Idempotência de escrita: `PUT`/`PATCH` idempotentes por natureza; `POST /importacoes` é idempotente por RN1 (repetir não duplica).

### 4.2 Auth e renda

| Método | Rota | Corpo (resumo) | Resposta |
|---|---|---|---|
| POST | `/api/register` | `nome`, `email`, `senha`, `senha_confirmation` | `201` `{user, token}` |
| POST | `/api/login` | `email`, `senha` | `200` `{user, token}` |
| POST | `/api/logout` | — | `204` |
| GET | `/api/me` | — | `200` `{id, nome, email, renda_mensal_centavos, renda_informada}` |
| PUT | `/api/me/renda` | `renda_mensal_centavos` (int ≥ 0) ou `null` | `200` `{renda_mensal_centavos, renda_informada}` |

- `renda_mensal_centavos = null` limpa a renda → `renda_informada=false` (RN7/AC7.5).

### 4.3 Bancos, conexões e consentimento (simulados no MVP)

| Método | Rota | Corpo (resumo) | Resposta |
|---|---|---|---|
| GET | `/api/bancos` | — | `200` `[{codigo, nome, logo_url}]` |
| GET | `/api/conexoes` | — | `200` `[{id, banco, status, criada_em}]` |
| POST | `/api/conexoes` | `banco_codigo` | `201` `{id, banco, status:"ativa", consentimento_simulado:true}` |
| DELETE | `/api/conexoes/{id}` | — | `200` `{id, status:"revogada"}` (soft; histórico mantido) |
| POST | `/api/conexoes/{id}/sincronizar` | `desde?` (`Y-m-d`) | `200` `{recebidas, novas, duplicadas, categorizadas, transferencias_pareadas, erros}` |

- `POST /conexoes` simula o consentimento: cria a conexão `ativa` sem redirecionamento externo (marcado `consentimento_simulado`). Pluggy real substituirá por fluxo de consentimento (§8).
- `DELETE` é revogação **soft** (`status=revogada`); contas/transações permanecem para histórico; sync em conexão revogada → `409 CONEXAO_REVOGADA`.
- Resumo de sync é exatamente a partição de RN1: `recebidas = novas + duplicadas + erros` (AC1.6).

### 4.4 Contas

| Método | Rota | Resposta |
|---|---|---|
| GET | `/api/contas` | `200` `[{id, nome, tipo, banco, saldo_centavos, moeda}]` |

Contas são read-only no MVP (vêm do provider). Sem `POST`/`DELETE`.

### 4.5 Transações

| Método | Rota | Query/Corpo (resumo) | Resposta |
|---|---|---|---|
| GET | `/api/transacoes` | `mes` (`YYYY-MM`, obrigatório? default mês atual), `tipo`, `categoria_id`, `conta_id`, `ignorada`, `busca`, `page` | `200` lista paginada (20) |
| GET | `/api/transacoes/{id}` | — | `200` detalhe |
| PATCH | `/api/transacoes/{id}/categoria` | `categoria_id`, `criar_regra?` (bool), `aplicar_retroativamente?` (bool default true), `palavra_chave?` | `200` `{transacao, regra_criada?}` |
| PATCH | `/api/transacoes/{id}/ignorar` | `ignorada` (bool) | `200` `{transacao}` |
| DELETE | `/api/transacoes/ignorar/{id}` | — | `200` (alias semântico de `ignorada=false`) |

- Item de transação: `{id, data, descricao, descricao_normalizada, valor_centavos, tipo, categoria:{id,nome}|null, categoria_origem, conta_id, ignorada, par_transferencia_id}`.
- `mes` inválido → `422 MES_INVALIDO`. Filtros combinam com AND; `busca` faz match em `descricao_normalizada` (substring).
- `PATCH /categoria`: aplica RN4. Se `criar_regra=true` sem `palavra_chave`, deriva keyword determinística da descrição; se ambígua/vazia → `422 PALAVRA_CHAVE_OBRIGATORIA`.
- `PATCH /ignorar`: desfazer pareamento de transferência quebra o par (RN2/AC2.6); ignorar manual nunca cria par.
- `categoria_id` inexistente ou de outro usuário → `422 CATEGORIA_INVALIDA`.

### 4.6 Categorias e regras

| Método | Rota | Corpo (resumo) | Resposta |
|---|---|---|---|
| GET | `/api/categorias` | — | `200` `[{id, nome, slug, is_sistema}]` |
| POST | `/api/categorias` | `nome` | `201` `{id, nome, slug, is_sistema:false}` |
| PATCH | `/api/categorias/{id}` | `nome` | `200` (sistema não renomeável → `422 CATEGORIA_SISTEMA`) |
| DELETE | `/api/categorias/{id}` | — | `204` (bloqueado se houver regras; transações viram `Outros`) |
| GET | `/api/regras` | — | `200` `[{id, palavra_chave, categoria_id, escopo, prioridade, ativa}]` |
| POST | `/api/regras` | `palavra_chave`, `categoria_id`, `prioridade?` | `201` (duplicada por dono+keyword → `409 REGRA_DUPLICADA`) |
| PATCH | `/api/regras/{id}` | campos parciais | `200` |
| DELETE | `/api/regras/{id}` | — | `204` |

- Regras de sistema (`escopo=sistema`, `user_id=null`) são read-only na API do usuário.
- `palavra_chave` é normalizada (minúsculas, sem acento) antes de persistir; uniqueness por `(dono_chave, palavra_chave)`.

### 4.7 Orçamentos

| Método | Rota | Corpo (resumo) | Resposta |
|---|---|---|---|
| GET | `/api/orcamentos` | `mes?` (default atual) | `200` `[{escopo, categoria_id, limite_centavos, gasto_centavos, percentual, alerta}]` |
| PUT | `/api/orcamentos/{mes}/geral` | `limite_centavos` | `200` (upsert por mês) |
| PUT | `/api/orcamentos/{mes}/categorias/{categoria_id}` | `limite_centavos` | `200` (upsert por mês+categoria) |
| DELETE | `/api/orcamentos/{mes}/categorias/{categoria_id}` | — | `204` |

- `percentual` é inteiro (base 100, truncado) para evitar float no JSON; `alerta` ∈ `ok|atencao|estourado` (RN6).
- `mes` fora de formato ou limite negativo → `422 MES_INVALIDO` / `422 LIMITE_INVALIDO`.
- `GET` sem orçamentos no mês → lista vazia (AC6.5), nunca `ok` inventado.

### 4.8 Dashboard

| Método | Rota | Query | Resposta |
|---|---|---|---|
| GET | `/api/dashboard` | `mes?` (default atual) | `200` ver abaixo |

Payload resumido:
```json
{
  "mes": "2026-01",
  "renda_mensal_centavos": 500000,
  "renda_informada": true,
  "gastos_centavos": 320000,
  "saldo_disponivel_centavos": 180000,
  "entradas_recebidas_centavos": 500000,
  "total_transacoes": 42,
  "categorias": [{"id": 3, "nome": "Alimentação", "gasto_centavos": 80000, "percentual": 25}],
  "alertas": [{"escopo": "geral", "nivel": "atencao", "percentual": 80}],
  "ultima_sincronizacao_em": "2026-01-10T12:00:00-03:00"
}
```
- Implementa RN5 (agregação por categoria, transferências/duplicatas fora), RN6 (alertas), RN7 (saldo).
- `renda_informada=false` → `saldo_disponivel_centavos=null` (AC7.5), demais campos presentes.

---

## 5. Estratégia de testes

### 5.1 Pirâmide e ambientes

| Camada | Ferramenta | Escopo |
|---|---|---|
| Unidade de domínio | PHPUnit puro (sem DB) | normalização, categorização, pareamento, cálculo de alerta/saldo |
| Feature/API | PHPUnit + `RefreshDatabase` em **MySQL real** (`gasto_test`) | contratos REST, RN fim-a-fim, isolamento multi-tenant |
| Integração provider | PHPUnit com `MockProvider` (âncora fixa) | contrato `BankProvider`, importação idempotente |

- **Sem SQLite nos testes**: os índices únicos, `CHECK` e colunas geradas são parte do comportamento (RN1/RN2/RN4). SQLite mascara divergências. `gasto_test` é criado/migrado no CI e local.
- Sem testes de browser no BACK; E2E é da lane QA/FRONT.

### 5.2 Casos de unidade obrigatórios

- `NormalizadorDescricao`: acentos, caixa, pontuação, espaços múltiplos, `PIX`/`TED` preservados.
- `Categorizador`: precedência usuário>sistema>Outros (RN3); keyword mais longa vence empate; prioridade desempata; inativa ignorada; só `saida` categoriza; `entrada`→`Receitas`.
- `PareadorTransferencia`: par válido; um lado só não pareia (AC2.3); valor/data divergentes não pareiam; pareamento idempotente (AC2.5).
- `CalculadoraAlerta`: fronteiras 79/80/99/100/120%, limite 0 (AC6.1/AC6.4).
- `CalculadoraSaldo`: saldo negativo, renda nula, ignoradas fora (AC7.1–AC7.7).
- `ConversorMonetario` (adapter): decimal→centavos half-up (`0.005`→`1`), sem float drift.

### 5.3 Seed determinístico (casos de aceite)

O seed do `MockProvider` (âncora `2026-01-01`) deve conter, no mínimo:

| Caso | Cobre |
|---|---|
| Salário `entrada` 5.000 no dia 05 | RN7, `Receitas` |
| 3 compras de supermercado categorizáveis | RN3, ≥80% |
| Par de transferência própria (2 contas, mesmo valor, 2 dias) | RN2 |
| Transferência de um lado só (contraparte fora da janela) | AC2.3 |
| Transação ambígua (sem keyword) | RN3 → `Outros` |
| Gasto que estoura orçamento de categoria | RN6 |
| Transação do mês anterior | fronteira de mês (AC7.6) |
| Reimportação do mesmo lote | RN1 (duplicadas) |

Cada caso tem um teste de feature que importa o seed e verifica o efeito observável, não o estado interno.

### 5.4 Critério de ≥80% auto-categorizado

- **Definição mensurável:** `auto_categorizadas = count(saidas não ignoradas com categoria_origem ∈ {regra_usuario, regra_sistema})`; `elegiveis = count(saidas não ignoradas do mês)`; `taxa = auto_categorizadas / elegiveis`.
- **Critério de aceite:** `taxa >= 0.80` sobre o seed canônico (ground truth definido no seed, não no código).
- Regra de ouro: o teste calcula a taxa a partir do **resultado da importação** e compara com a expectativa do seed, de modo que uma regressão de categorização quebra o teste.
- Categorias `Outros` contam como **não** auto-categorizadas (não inflar a métrica).

### 5.5 Cobertura e portões

- Cobertura de linha ≥ **80%** no diretório de domínio (`app/Domain`), medida por PHPUnit + Xdebug/PCOV.
- Toda RN tem ≥1 teste de feature com o ID do AC no nome (`test_rn2_ac2_1_...`) para rastreabilidade.
- CI: `php artisan test` contra `gasto_test`; falha de migration/índice quebra o build cedo.

---

## 6. Riscos de domínio

| # | Risco | Impacto | Mitigação |
|---|---|---|---|
| R1 | Falso pareamento de transferência (duas compras iguais em 3 dias) | Gasto somindo do total | Exigir léxico de transferência + contas distintas + valor exato; um lado só não pareia; desfazer é trivial |
| R2 | Duplicata com `id_externo` diferente (mudança de ID na origem) | Gastos inflados | RN1 cobre por `id_externo`; heurística secundária (mesma conta+data+valor+descrição) documentada como **não automática** no MVP |
| R3 | Regra agressiva categoriza errado em massa | Métrica e orçamento distorcidos | Retroação não sobrescreve `origem=usuario`; usuário pode desfazer; keyword mínima |
| R4 | Fronteira de mês/timezone (transação 23:59) | Saldo/orçamento no mês errado | `data` é DATE, TZ fixa `America/Sao_Paulo`, testes nos dias 1 e último |
| R5 | Arredondamento decimal do provedor | Centavos divergentes | Conversão única no adapter, half-up, teste com `0.005` |
| R6 | Renda declarada ≠ realidade | Saldo enganoso | `renda_informada` explícito; entradas exibidas à parte; H2 aberta |
| R7 | Consentimento revogado no meio do sync | Importação parcial | Abortar conta, marcar conexão `erro`, mensagem clara; nunca gravar lote parcial |
| R8 | Crescimento de transações sem índice de mês | Dashboard lento | Índices `(user_id, data)` e `(user_id, categoria_id, data)` desde o início |

---

## 7. Hipóteses e questões abertas

| ID | Hipótese / questão | Impacto se mudar | Ação no gate |
|---|---|---|---|
| H0 | Laravel 12 + PHP 8.2 + MySQL 8 (default do portfólio) | Reescrita de camadas, não do domínio | Confirmar no Gate 1 |
| H1 | Stack de auth = Sanctum | Troca de middleware, não de contrato | Confirmar |
| H2 | Renda = declarada, não soma de entradas | Só cálculo do dashboard | Decidir no Gate 1 |
| H3 | Transferência = heurística (valor+data+léxico) | Precisão de RN2 | Validar com seed real |
| H4 | Filtro de mês default = mês atual | UX de listagem | Confirmar com FRONT |
| H5 | “Outros” conta como não categorizado na métrica | Métrica de 80% | Confirmar definição |
| H6 | Soft-revoke mantém histórico indefinidamente | LGPD/expurgo | Definir retenção pós-MVP |

---

## 8. Fora de escopo (BACK, MVP)

- Consentimento Open Finance real e webhooks (Pluggy entra como *pull* manual).
- Importação assíncrona/fila e jobs agendados; sync é síncrono sob demanda.
- Categorias personalizadas além de CRUD básico; subcategorias; orçamento por subcategoria.
- Renda variável por mês (H2 assume renda única declarada).
- Exportação CSV/OFX, importação manual de arquivo.
- Multi-moeda; moeda ≠ BRL é descartada no adapter.
- Push/notificação de alerta; alertas são derivados na leitura.
- Expurgo/LGPD automatizado (H6).
- Versionamento de API (`/v1`) e paginação por cursor.

---

## Anexo A — Rastreabilidade RN → endpoint → teste

| RN | Endpoints principais | Teste-âncora |
|---|---|---|
| RN1 idempotência | `POST /conexoes/{id}/sincronizar` | `SyncIdempotenteTest` (reimporta seed) |
| RN2 transferência | `sincronizar`, `PATCH /transacoes/{id}/ignorar` | `PareamentoTransferenciaTest` |
| RN3 categorização | `sincronizar`, `GET /transacoes` | `CategorizacaoAutomaticaTest` (≥80%) |
| RN4 correção | `PATCH /transacoes/{id}/categoria` | `CorrecaoManualTest` (retroativo) |
| RN5 orçamento | `GET /orcamentos`, `GET /dashboard` | `OrcamentoAgregacaoTest` |
| RN6 alerta | `GET /orcamentos`, `GET /dashboard` | `AlertaFronteiraTest` |
| RN7 saldo | `GET /dashboard` | `SaldoDisponivelTest` |

## Anexo B — Catálogo de códigos de erro

| Código | HTTP | Quando |
|---|---|---|
| `NAO_AUTENTICADO` | 401 | token ausente/inválido |
| `NAO_ENCONTRADO` | 404 | recurso inexistente ou de outro usuário |
| `MES_INVALIDO` | 422 | `mes` fora de `YYYY-MM` |
| `VALOR_MONETARIO_INVALIDO` | 422 | decimal/float em campo `*_centavos` |
| `LIMITE_INVALIDO` | 422 | limite negativo |
| `CATEGORIA_INVALIDA` | 422 | categoria inexistente/de outro usuário |
| `CATEGORIA_SISTEMA` | 422 | tentativa de renomear/excluir categoria de sistema |
| `PALAVRA_CHAVE_OBRIGATORIA` | 422 | criar regra sem keyword derivável |
| `REGRA_DUPLICADA` | 409 | keyword duplicada por dono |
| `CONEXAO_REVOGADA` | 409 | sync em conexão revogada |
| `CONSENTIMENTO_INVALIDO` | 409 | consentimento expirado (provider real) |
| `PROVIDER_INDISPONIVEL` | 503 | provider fora/timeout |
| `DADO_INVALIDO` | 422 | DTO inconsistente isolado |
| `RENDA_NAO_INFORMADA` | 422 | operação que exige renda sem renda declarada |
