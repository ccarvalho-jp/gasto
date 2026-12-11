# MVP — Spec (Gastô)

Atualizado em: 2026-12-11
Feature: `mvp`
Fonte de verdade: `docs/ESCOPO-MVP-E-PRD.md` §5–§13 (MVP) e §21–§24 (PRD como direção) + decisões do Maestro (`../docs/COORDENACAO.md`).
Convenção: **RN#** regra de negócio do escopo §10; **AC#.#** critério de aceite verificável; **D#** decisão; **H#** hipótese em aberto.

## Contexto

O Gastô é o 4º projeto do portfólio e o primeiro mobile com backend. O MVP precisa
provar um fluxo completo de ponta a ponta com **dados fictícios**: conectar uma
conta, importar o extrato, categorizar automaticamente, definir renda e orçamento e
ver o quanto foi gasto versus o planejado. Nenhuma conexão bancária real é feita; a
troca para um agregador de Open Finance é uma mudança de binding no container, não
de domínio (interface `BankProvider`).

## Atores

- **Usuário (único ator autenticado):** cadastra-se, conecta bancos fictícios, importa extratos, categoriza, define renda/orçamento e acompanha o dashboard.
- **Provedor bancário (sistema externo simulado):** `MockProvider` no MVP; `PluggyProvider` no futuro. Entrega bancos, contas e transações por DTOs neutros.

## Requisitos

| ID | Requisito | Prioridade | Rastreia |
|---|---|---|---|
| R01 | Cadastro e login com e-mail e senha; token Bearer; logout | Must | §5 Essencial |
| R02 | Conectar banco fictício com fluxo de consentimento simulado (o que será acessado, por quê, por quanto tempo) | Must | §5 Essencial, RF-B2 |
| R03 | Importar extrato do `MockProvider` (contas + transações), com resumo e idempotência | Must | §5 Essencial, RN1 |
| R04 | Categorização automática por regras de palavras-chave (usuário → padrão → Outros) | Must | §5 Essencial, RN3 |
| R05 | Correção manual de categoria, com opção de criar regra para semelhantes (passado e futuro) | Must | §5 Essencial, RN4 |
| R06 | Renda mensal informada manualmente (ou detectada como entrada) | Must | §5 Essencial, RN7 |
| R07 | Orçamento mensal: limite geral e por categoria | Must | §5 Essencial, RN5 |
| R08 | Dashboard: gasto por categoria, saldo do mês, progresso do orçamento | Must | §5 Essencial |
| R09 | Lista de transações com filtros (período, categoria, conta) e busca | Should | RN1/§5 Desejável |
| R10 | Alertas visuais ao atingir 80% e 100% de uma categoria | Should | RN6 |
| R11 | Marcar transação como ignorada (não entra em totais) | Should | RN2/RF-D5 |
| R12 | Desconectar banco (revogação soft) | Should | RF-B5 |
| R13 | Seed de demonstração: 3 bancos, 1–2 contas cada, ~3 meses, casos embutidos | Must | §7 |
| R14 | App com as 7 telas, 6 estados cada, a11y mobile AA | Must | §6, SKILLS |
| R15 | Projeção de fim de mês (opcional) | Could | §5 Opcional |
| R16 | CI (API + app) e README "como rodar" com prints | Must | DoD |

## Modelo de dados

Chaves `BIGINT UNSIGNED AUTO_INCREMENT`; FKs do mesmo tipo; `created_at`/`updated_at`
em todas as tabelas. Vocabulário de enum em **português minúsculo** (estável, sem
tradução no banco).

### `users`

| Coluna | Tipo | Nulo | Notas |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | não | PK |
| `nome` | VARCHAR(120) | não | 2–120 após `trim` |
| `email` | VARCHAR(254) | não | **UNIQUE**; lowercase + trim |
| `senha_hash` | VARCHAR(255) | não | bcrypt/argon2id; **nunca** exposta |
| `renda_mensal_centavos` | BIGINT UNSIGNED | **sim** | NULL = renda não informada; `CHECK >= 0` |
| `renda_atualizada_em` | TIMESTAMP | sim | auditoria |
| `created_at`/`updated_at` | TIMESTAMP | não | |

### `connections`

| Coluna | Tipo | Nulo | Notas |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | não | PK |
| `user_id` | BIGINT UNSIGNED | não | FK `users`; `ix_connections_user_status (user_id, status)` |
| `provider` | ENUM(`mock`,`pluggy`) | não | default `mock` |
| `banco_codigo` | VARCHAR(64) | não | id do banco no provedor |
| `banco_nome` | VARCHAR(120) | não | snapshot para exibição |
| `conexao_ref` | VARCHAR(191) | sim | item/consentimento no provedor; `UNIQUE (provider, conexao_ref)` |
| `status` | ENUM(`pendente`,`ativa`,`expirada`,`erro`,`revogada`) | não | default `pendente` |
| `consentimento_em` | TIMESTAMP | sim | quando o usuário autorizou |
| `expira_em` | TIMESTAMP | sim | validade (mock: +1 ano) |
| `revogada_em` | TIMESTAMP | sim | preenchido ao desconectar |
| `ultima_sincronizacao_em` | TIMESTAMP | sim | |
| `erro_codigo` / `erro_mensagem` | VARCHAR(40)/(255) | sim | último erro de sync, sem PII |

### `accounts`

| Coluna | Tipo | Nulo | Notas |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | não | PK |
| `connection_id` | BIGINT UNSIGNED | não | FK `connections`; `ix_accounts_connection` |
| `id_externo` | VARCHAR(191) | não | **UNIQUE**; namespaced (`mock:...`) |
| `tipo` | ENUM(`corrente`,`poupanca`) | não | MVP; cartão/investimento fora |
| `nome` | VARCHAR(120) | sim | rótulo amigável |
| `saldo_centavos` | BIGINT | não | **assinado**; informativo (não entra na RN7) |
| `saldo_atualizado_em` | TIMESTAMP | sim | |

### `transactions`

| Coluna | Tipo | Nulo | Notas |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | não | PK |
| `account_id` | BIGINT UNSIGNED | não | FK; `ix_tx_account_date (account_id, data)` |
| `user_id` | BIGINT UNSIGNED | não | **desnormalizado** (tenant); `ix_tx_user_date (user_id, data)` |
| `id_externo` | VARCHAR(191) | não | **UNIQUE** `uq_tx_externo`; namespaced |
| `data` | DATE | não | competência (sem hora) |
| `descricao` | VARCHAR(512) | não | texto bruto do provedor |
| `descricao_normalizada` | VARCHAR(512) | não | lowercase/sem acento/espaços colapsados |
| `valor_centavos` | BIGINT UNSIGNED | não | **> 0**; sinal vem de `tipo` |
| `tipo` | ENUM(`entrada`,`saida`) | não | |
| `category_id` | BIGINT UNSIGNED | sim | FK; NULL = não categorizada |
| `categoria_origem` | ENUM(`usuario`,`regra_usuario`,`regra_padrao`,`nao_categorizada`) | não | default `nao_categorizada` |
| `ignorada` | BOOLEAN | não | default false |
| `ignorada_motivo` | ENUM(`transferencia_propria`,`manual`) | sim | obrigatório se `ignorada = true` |
| `par_transferencia_id` | BIGINT UNSIGNED | sim | FK self; **UNIQUE** `uq_tx_par` (1:1) |

Constraints: `ck_tx_valor_positivo (valor_centavos > 0)`;
`ck_tx_ignorada_motivo` (coerência entre `ignorada` e `ignorada_motivo`);
`uq_tx_par` (NULLs múltiplos permitidos). Índices adicionais: `ix_tx_category_date`,
`ix_tx_user_tipo_ignorada (user_id, tipo, ignorada, data)`.

### `categories`

`id`, `slug` (VARCHAR(40), **UNIQUE**, estável), `nome` (VARCHAR(60), UNIQUE),
`icone` (VARCHAR(40)), `cor` (CHAR(7), `CHECK ^#[0-9A-Fa-f]{6}$`), `is_sistema`
(BOOLEAN), `ordem` (SMALLINT). **D-cat:** categorias são **globais do sistema** no
MVP — o onboarding escolhe quais exibir, não cria. API expõe leitura; só categorias
não-sistema são editáveis. Seed: Mercado, Delivery/Restaurantes, Transporte, Moradia,
Assinaturas, Saúde/Farmácia, Lazer, Educação, Compras, **Outros** (reservada),
**Receitas** (sistema, para entradas).

### `category_rules`

`id`, `user_id` (sim, NULL = **regra padrão**), `escopo` ENUM(`padrao`,`usuario`),
`palavra_chave` (VARCHAR(120), exibição), `palavra_chave_normalizada` (VARCHAR(120)),
`category_id` (FK), `prioridade` (SMALLINT, default 100), `ativa` (BOOLEAN),
`dono_chave` (**coluna gerada** `COALESCE(user_id, 0)`) com
**UNIQUE (dono_chave, palavra_chave_normalizada)**.
Em PostgreSQL: índice único parcial (`WHERE user_id IS NULL` + `WHERE user_id IS NOT NULL`).
Uma keyword mapeia para uma categoria por dono; alterar é `UPDATE` (upsert), não duplica.

### `budgets`

`id`, `user_id` (FK), `category_id` (sim, NULL = **geral**), `mes` (DATE, 1º dia,
`CHECK DAY(mes)=1`), `limite_centavos` (BIGINT UNSIGNED, `CHECK >= 0`),
`categoria_chave` (**coluna gerada** `COALESCE(category_id, 0)`) com
**UNIQUE (user_id, mes, categoria_chave)**.
`limite = 0` é válido ("não gaste nada"); "sem orçamento" = **sem linha**.

### Relacionamentos

```
users 1─N connections 1─N accounts 1─N transactions
users 1─N category_rules (user_id NULL = padrão)   users 1─N budgets
categories 1─N transactions / category_rules / budgets
transactions 1─0..1 transactions (par_transferencia_id, 1:1)
```

FKs `RESTRICT`: revogar conexão é `UPDATE status`, não `DELETE`. Exclusão de usuário
não existe no MVP (LGPD pós-MVP). `transactions.user_id` deve sempre coincidir com
`accounts.connection.user_id` (teste de integridade).

## Regras de negócio (RN1–RN7)

Princípios transversais: totais **nunca** incluem `ignorada = true` nem contam duas
vezes (RN1); "gasto do mês" = Σ `saida` não ignorada com `data` no mês; "renda do
mês" = `users.renda_mensal_centavos` declarada; tudo em centavos inteiros; toda RN
tem teste de unidade e de API.

### RN1 — Deduplicação por `id_externo`

**Enunciado (§10.1):** uma transação nunca é importada duas vezes; `id_externo` é único.

**Decisão:** importação é um **upsert idempotente** chaveado por `id_externo`
namespaced (`<provider>:<conexao_ref>:<conta_ref>:<id_tx>`). Reimportar não cria
linhas nem altera totais. Índice `UNIQUE` é a última defesa contra concorrência.

Fluxo: provider devolve lote → normaliza para DTO interno → `firstOrCreate` por
`id_externo` → conta `{recebidas, novas, duplicadas, ignoradas, transferencias_detectadas, erros}`
→ aplica categorização (RN3) e pareamento (RN2) **somente nas novas**.

**Critérios de aceite**
- [ ] **AC1.1** Sync 2× a mesma janela: 1ª `novas = N`; 2ª `novas = 0`, `duplicadas = N`; contagens e somas inalteradas.
- [ ] **AC1.2** Duas transações com mesma data/valor/descrição e `id_externo` diferente são **ambas** mantidas.
- [ ] **AC1.3** Inserção concorrente do mesmo `id_externo` → **uma** linha; a perdedora conta como duplicada sem falhar.
- [ ] **AC1.4** Reimportar após correção manual **não** sobrescreve `category_id`/`ignorada` da linha existente.
- [ ] **AC1.5** `id_externo` namespaced: mesmo id de outra conta/provedor não colide.
- [ ] **AC1.6** Resumo fecha: `recebidas = novas + duplicadas + erros`.

### RN2 — Transferências entre contas próprias são ignoradas

**Enunciado (§10.2):** transferências entre contas do próprio usuário são marcadas
como ignoradas e não contam como gasto nem renda.

**Decisão:** detecção pós-importação por pareamento determinístico **somente quando
as duas pontas existem** nas contas do mesmo usuário. Ponta única **conta como
saída** (conservador). Marcação auditável e reversível.

Critérios de pareamento (todos): mesmo `user_id`; `account_id` diferente; `tipo`
oposto; `valor_centavos` igual; `|data_a − data_b| ≤ 3 dias`; ao menos uma descrição
casa com léxico (`TRANSFER`, `TED`, `DOC`, `PIX`, `ENTRE CONTAS`, `MESMA TITULARIDADE`,
`APLICACAO`, `RESGATE`).

Algoritmo: coletar candidatas novas → ordenar (`valor desc`, `data`, `id`) → para cada
saída escolher a entrada de menor diferença de data (desempate menor `id`) → marcar as
duas com `ignorada = true`, `motivo = transferencia_propria`, `par` cruzado. Idempotente.

Desfazer: `PATCH /transacoes/{id}/ignorar { ignorada: false }` numa ponta **quebra o
par** nas duas (senão o total fica assimétrico).

**Critérios de aceite**
- [ ] **AC2.1** Par válido (R$ 500 saída em A, R$ 500 entrada em B, 1 dia, "PIX TRANSFER"): ambas ignoradas com par cruzado.
- [ ] **AC2.2** O par não entra em gastos, renda, total por categoria, progresso nem saldo.
- [ ] **AC2.3** Ponta única (saída sem contraparte) **não** é ignorada; conta como gasto.
- [ ] **AC2.4** Mesma conta ou mesmo tipo → não pareia.
- [ ] **AC2.5** Valores diferentes → não pareia, mesmo com "TED".
- [ ] **AC2.6** 3 dias pareia; 4 dias não (fronteira).
- [ ] **AC2.7** Duas saídas idênticas, uma entrada: só uma saída pareia (1:1).
- [ ] **AC2.8** Desmarcar ignorada em uma ponta remove o par das duas.
- [ ] **AC2.9** Repetir a detecção não altera pares existentes.

### RN3 — Categorização usuário → padrão → "Outros"

**Enunciado (§10.3):** aplica primeiro as regras do usuário, depois as padrão; sem
correspondência, fica como "Outros".

**Decisão:** motor determinístico, sem IA. Só `tipo = saida` é categorizado como
despesa; entradas recebem `Receitas` (sistema) e **não** entram em "Outros"/gasto.

Normalização: lowercase; remoção de acentos (NFD→ASCII); colapso de espaços; `trim`;
remoção de pontuação irrelevante; limite 512.

Casamento: regra casa se `palavra_chave_normalizada` for **substring** de
`descricao_normalizada`. Ordem: (1) `usuario` antes de `padrao`; (2) keyword mais longa
vence; (3) menor `prioridade`; (4) menor `id`. `ativa = false` é ignorada. Sem regra →
`Outros` com `origem = regra_padrao` (nunca persiste `nao_categorizada` ao fim de uma
sync bem-sucedida).

**Critérios de aceite**
- [ ] **AC3.1** Regra do usuário e padrão casam → vence a do usuário.
- [ ] **AC3.2** Duas regras casam → keyword mais longa; empate → menor prioridade; empate → menor id.
- [ ] **AC3.3** Nenhuma regra casa → `Outros`; nunca fica sem categoria ao fim da importação.
- [ ] **AC3.4** `"SUPERMERCADO XYZ"`, `"supermercado xyz"`, `"Supermercado  Xyz"` casam a mesma regra.
- [ ] **AC3.5** Regra `ativa = false` não é aplicada.
- [ ] **AC3.6** Entrada (salário) não é classificada como gasto nem entra em "Outros".
- [ ] **AC3.7** Reimportação não re-categoriza linha existente (`origem = usuario` preservada).
- [ ] **AC3.8** O motor só altera `categoria_origem ≠ usuario`.
- [ ] **AC3.9** ≥ 80% das saídas do seed canônico ficam auto-categorizadas (`origem ∈ {regra_usuario, regra_padrao}`), com "Outros" contando como **não** categorizada.

### RN4 — Correção de categoria cria regra para semelhantes

**Enunciado (§10.4):** ao corrigir, o app oferece criar regra para descrições
semelhantes; corrigir muda transações futuras semelhantes (§12).

**Decisão:** a correção da transação é **sempre** aplicada (`origem = usuario`,
protegida). A criação de regra é opcional (`criar_regra: true`), com keyword derivada
ou informada. A regra é do usuário e vale para o futuro; aplicação retroativa é
opcional (`aplicar_retroativamente`, default `true` — RF-D3), e **nunca** altera
transações com `origem = usuario`.

Derivação da keyword: normalizar → remover tokens numéricos, datas, códigos longos,
parcelas (`PARC 02/12`) e genéricos (`PAGTO`, `COMPRA`, `DEBITO`, `CREDITO`, `CARTAO`)
→ escolher o maior token (≥3) ou os dois maiores. Nada sobra → `422 PALAVRA_CHAVE_OBRIGATORIA`.

**Critérios de aceite**
- [ ] **AC4.1** Corrigir sem criar regra → transação muda (`origem = usuario`); nenhuma regra criada.
- [ ] **AC4.2** Corrigir com `criar_regra: true` → regra do usuário criada com keyword derivada.
- [ ] **AC4.3** Nova transação semelhante após a regra já nasce na categoria corrigida.
- [ ] **AC4.4** Retroativo muda passadas semelhantes **não** corrigidas manualmente; as corrigidas não mudam.
- [ ] **AC4.5** Keyword derivada é determinística, sem datas/parcelas; caso ambíguo exige keyword manual (`422`).
- [ ] **AC4.6** Regra é isolada por usuário.
- [ ] **AC4.7** Criar duas regras para a mesma keyword atualiza a existente (uma linha).
- [ ] **AC4.8** Regra padrão não pode ser editada/excluída pelo usuário (`403`).

### RN5 — Orçamento mensal e progresso = gasto / limite

**Enunciado (§10.5):** orçamento mensal; progresso = gasto da categoria / limite.

**Decisão:** upsert por `(user_id, mes, categoria|geral)`; um geral (`category_id
NULL`) e um por categoria. Progresso calculado **na leitura** (nunca persistido).

- `gasto_categoria(mes) = Σ saida.valor_centavos`, `data` no mês, `ignorada = false`, `category_id = X`.
- `gasto_geral(mes) = Σ saida.valor_centavos` no mês, `ignorada = false`.
- `percentual = floor(gasto * 100 / limite)` (inteiro na API); alertas comparam inteiros **sem** arredondar.
- `limite = 0`: gasto 0 → 0%, sem alerta; gasto > 0 → estourado. Nunca divisão por zero.

**Critérios de aceite**
- [ ] **AC5.1** `PUT` geral + `PUT` categoria no mesmo mês → duas linhas; repetir mantém uma por escopo.
- [ ] **AC5.2** Gasto R$ 300, limite R$ 1.000 → progresso 30%.
- [ ] **AC5.3** Gasto inclui só `saida` não ignorada do mês; entradas e transferências não entram.
- [ ] **AC5.4** Gasto geral = soma de todas as categorias (inclusive "Outros").
- [ ] **AC5.5** `limite = 0`: gasto 0 → 0%; gasto > 0 → estourado; sem erro de divisão.
- [ ] **AC5.6** `mes` inválido → `422 MES_INVALIDO`.
- [ ] **AC5.7** `DELETE` remove o orçamento; o progresso deixa de existir (não vira 0%).

### RN6 — Alertas em 80% e 100%

**Enunciado (§10.6):** alertas ao atingir 80% e 100% do limite.

**Decisão:** alerta **derivado na leitura** (não persistido), para cada orçamento
(categoria e geral), com comparação inteira. Sem push no MVP.

- `ok`: `gasto * 100 < limite * 80` (inclui orçamento ausente → sem alerta).
- `atencao`: `limite * 80 <= gasto * 100 < limite * 100`.
- `estourado`: `gasto * 100 >= limite * 100`.
- Limite 0: gasto 0 → `ok`; gasto > 0 → `estourado`.
- "Atingir" é inclusivo no limite inferior (exatamente 80% = `atencao`; exatamente 100% = `estourado`). O alerta de 100% substitui o de 80%.

**Critérios de aceite**
- [ ] **AC6.1** 79% → `ok`; 80% exato → `atencao`; 99% → `atencao`; 100% exato → `estourado`; 120% → `estourado`.
- [ ] **AC6.2** Alerta de categoria não depende do geral; ambos podem disparar.
- [ ] **AC6.3** Gastos ignorados não empurram o percentual.
- [ ] **AC6.4** Limite 0 + gasto 0 → `ok`; limite 0 + gasto > 0 → `estourado`.
- [ ] **AC6.5** Sem orçamento → nenhum alerta (não inventar `ok`).
- [ ] **AC6.6** Nível recalculado a cada leitura (mudar transação muda o alerta sem job).

### RN7 — Saldo disponível do mês = renda − gastos

**Enunciado (§10.7):** saldo disponível do mês = renda do mês menos gastos do mês.

**Decisão:** `renda_do_mes = users.renda_mensal_centavos` (declarada; H2). NULL →
`renda_informada = false` e `saldo = null` (não tratar como 0). `gastos_do_mes = Σ
saida` não ignorada no mês. `saldo = renda − gastos` (pode ser negativo). Entradas
recebidas são exibidas à parte (`entradas_recebidas_centavos`, informativo), sem
substituir a renda.

**Critérios de aceite**
- [ ] **AC7.1** Renda 5.000, gastos 3.200 → saldo 1.800.
- [ ] **AC7.2** Gastos > renda → saldo negativo, sem clamp em zero.
- [ ] **AC7.3** Transferência própria de 1.000 não altera renda, gastos nem saldo.
- [ ] **AC7.4** Duplicata reimportada não altera nenhum dos três números.
- [ ] **AC7.5** Renda NULL → `renda_informada = false` e saldo `null`; sem 500.
- [ ] **AC7.6** Transação de outro mês não entra (fronteira no dia 1 e no último).
- [ ] **AC7.7** Gasto com `ignorada = true` (manual) não entra.

## Camada `BankProvider`

```php
interface BankProvider {
    /** @return BancoDTO[] */
    public function listarBancos(): array;
    /** @return ContaBancariaDTO[] */
    public function listarContas(ConexaoRef $conexao): array;
    /** @return TransacaoBancariaDTO[] */
    public function listarTransacoes(ConexaoRef $conexao, \DateTimeImmutable $desde): array;
}
```

DTOs **readonly**, sem framework, sem `user_id`:

| DTO | Campos |
|---|---|
| `BancoDTO` | `codigo`, `nome`, `logoUrl?` |
| `ConexaoRef` | `providerId`, `conexaoId`, `userId` |
| `ContaBancariaDTO` | `idExterno`, `nome`, `tipo`(`corrente`/`poupanca`), `saldoCentavos?`, `moeda` |
| `TransacaoBancariaDTO` | `idExterno`, `contaIdExterno`, `data`(`Y-m-d`), `descricao`, `valorCentavos`(positivo), `tipo`, `moeda` |

Regras: DTOs imutáveis (validação de negócio é do domínio); dinheiro inteiro em
centavos (conversão decimal→centavos half-up **dentro** do adapter, testada);
`moeda != BRL` é descartada e contabilizada em `erros`.

**`MockProvider`** é **determinístico**: catálogo fixo de 3 bancos (Banco Alfa, Banco
Beta, Digital Gama), 1–2 contas por conexão (corrente/poupança), seed de ~3 meses
ancorado em **data-âncora injetável** (default `2026-01-01`, testes injetam fixa),
`idExterno` sequencial estável (`mock-tx-0001`…). Não escreve no banco.

**`PluggyProvider`** entra depois como outro binding (`config('services.bank_provider')`),
sem tocar em RNs/endpoints/testes de domínio: autentica, mapeia DTOs, converte moeda,
namespaceia ids, traduz erros. Webhook/fila ficam fora do MVP (sync é *pull* manual).

Taxonomia de erros: `ProviderIndisponivelException` → `503`; `ConsentimentoInvalidoException`
→ `409` (conexão vira `erro`); `ContaNaoEncontradaException` → pula conta, conta em `erros`;
`DadoInvalidoException` → pula transação, conta em `erros`. Falha de infraestrutura
aborta a conta **sem** gravar parcial; falha de dado é isolada.

## API REST

Base `/api`; Bearer token (Sanctum). Sucesso: recurso direto ou `{data, meta}` em
listas. Erro: `{error:{code,message,details}}`. Paginação fixa em 20. Recurso de outro
usuário → `404`. Datas `Y-m-d`; dinheiro sempre inteiro `*_centavos` (decimal → `422`).

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/health` | saúde da API/DB |
| POST | `/api/register` | `nome`, `email`, `senha`, `senha_confirmation` → `201 {user, token}` |
| POST | `/api/login` | → `200 {user, token}` |
| POST | `/api/logout` | `204` |
| GET | `/api/me` | `{id, nome, email, renda_mensal_centavos, renda_informada}` |
| PUT | `/api/me/renda` | `renda_mensal_centavos` (int ≥ 0) ou `null` |
| GET | `/api/bancos` | catálogo do provider |
| GET/POST | `/api/conexoes` | listar / conectar (`banco_codigo`) |
| DELETE | `/api/conexoes/{id}` | revogação soft |
| POST | `/api/conexoes/{id}/sincronizar` | `desde?` → resumo de importação |
| GET | `/api/contas` | contas do usuário |
| GET | `/api/transacoes` | filtros `mes`, `tipo`, `categoria_id`, `conta_id`, `ignorada`, `busca`, `page` |
| GET | `/api/transacoes/{id}` | detalhe |
| PATCH | `/api/transacoes/{id}/categoria` | `categoria_id`, `criar_regra?`, `aplicar_retroativamente?`, `palavra_chave?` → transação + `regra_criada` |
| PATCH | `/api/transacoes/{id}/ignorar` | `ignorada` (bool) → transação |
| GET | `/api/categorias` | lista (leitura no MVP) |
| GET/POST/PATCH/DELETE | `/api/regras` | regras do usuário |
| GET | `/api/orcamentos` | `mes?` → limite/gasto/percentual/alerta |
| PUT | `/api/orcamentos/{mes}/geral` | upsert do limite geral |
| PUT/DELETE | `/api/orcamentos/{mes}/categorias/{id}` | upsert/remover limite por categoria |
| GET | `/api/dashboard` | `mes?` → renda, gastos, saldo, por categoria, alertas |

Resumo de importação: `{recebidas, novas, duplicadas, ignoradas, categorizadas,
transferencias_pareadas, erros}` com `recebidas = novas + duplicadas + erros`.

### Campos retornados (contrato consumido pelo app)

Travado por `tests/Feature/ContratoAppTest.php` — mudar um campo quebra o teste.

- **Conexão:** `{id, banco_codigo, banco_nome, banco, status, consentimento_em,
  expira_em, revogada_em, ultima_sincronizacao_em, erro_mensagem}` (+
  `consentimento_simulado` no `POST`). Datas em ISO 8601.
- **Categoria:** `{id, slug, nome, icone, cor, is_sistema, ordem}`.
- **Regra:** `{id, palavra_chave, categoria_id, categoria:{id,nome}|null, escopo,
  prioridade, ativa}`.
- **Transação:** `{id, data, descricao, valor_centavos, tipo, categoria:{id,nome,slug}|null,
  categoria_origem, conta_id, ignorada, ignorada_motivo, par_transferencia_id}`.
- **`PATCH /transacoes/{id}/categoria`:** devolve a **transação** (mesmos campos) com
  `regra_criada:{id,palavra_chave,categoria_id}|null` anexado.
- **`PATCH /transacoes/{id}/ignorar`:** devolve a **transação**.
- **Orçamento (item):** `{escopo, categoria_id, categoria_nome, limite_centavos,
  gasto_centavos, percentual, alerta}` — `PUT`/`GET` devolvem o item já com progresso
  e alerta derivados.
- **Conta:** `{id, nome, tipo, banco, saldo_centavos, moeda}`.
- **Dashboard:** `{mes, renda_mensal_centavos, renda_informada, gastos_centavos,
  saldo_disponivel_centavos|null, entradas_recebidas_centavos, total_transacoes,
  categorias:[{id,nome,slug,cor,gasto_centavos,percentual}],
  alertas:[{escopo,categoria_id,categoria_nome,nivel,percentual}],
  ultima_sincronizacao_em|null}`.

Códigos de erro: `NAO_AUTENTICADO`(401), `NAO_ENCONTRADO`(404), `MES_INVALIDO`(422),
`VALOR_MONETARIO_INVALIDO`(422), `LIMITE_INVALIDO`(422), `CATEGORIA_INVALIDA`(422),
`CATEGORIA_SISTEMA`(422), `PALAVRA_CHAVE_OBRIGATORIA`(422), `REGRA_DUPLICADA`(409),
`CONEXAO_REVOGADA`(409), `CONSENTIMENTO_INVALIDO`(409), `PROVIDER_INDISPONIVEL`(503),
`DADO_INVALIDO`(422), `RENDA_NAO_INFORMADA`(422).

## Telas e estados (app)

`AuthStack`: Login/Cadastro → Onboarding (renda + categorias) → Conectar banco
(lista → consentimento simulado → confirmação). `MainTabs` (4 abas): Dashboard
(default), Transações, Orçamento, Configurações. Detalhe de transação e edição de
orçamento em modal/push.

Estados obrigatórios por tela: **loading, empty, error, partial, success, permission**.
Skeleton em listas/gráficos (nunca spinner de tela inteira para tudo). Dashboard
herói = "ainda pode gastar" (número grande tabular) + barra de orçamento com marcas
de 80%/100%. Gráfico por categoria em **barras horizontais**.

A11y: contraste AA; cor nunca é o único sinal (alerta = texto + ícone + cor); alvo de
toque ≥ 44pt; `accessibilityLabel` em botões/ícones; ordem de foco lógica; fonte
escalável; números tabulares; erros anunciados. Microcopy PT-BR direto (ver
`design.md`).

## Seed de demonstração (§7, R13)

3 bancos fictícios (Banco Alfa, Banco Beta, Digital Gama), 1–2 contas cada
(corrente/poupança) e ~3 meses de transações (supermercado, delivery, transporte,
assinaturas, luz/internet, farmácia, lazer, salário recorrente). Casos embutidos
obrigatórios: **transferência entre contas próprias**, **transação duplicada**
(reimportação), **descrição ambígua** (→ "Outros"), **gasto que estoura o orçamento**.
Separado do código (`database/seeders` + seed do `MockProvider`).

## Fora de escopo (MVP)

Open Finance real, webhooks, fila/assíncrono, categorias personalizadas avançadas,
subcategorias, renda variável por mês, exportação CSV/OFX, multi-moeda, push de
alerta, expurgo/LGPD automatizado, versionamento de API (`/v1`), cursor pagination.
