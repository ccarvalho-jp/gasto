# MVP — Design e Arquitetura (Gastô)

Atualizado em: 2026-12-11
Complementa: `.specs/features/mvp/spec.md` (requisitos e RNs).
Base visual/ECC: `../docs/SKILLS.md`; direção de front abaixo.

## 1. Visão de arquitetura

```
┌──────────────────────────┐        HTTPS/JSON         ┌──────────────────────────────┐
│  app/ (Expo + RN + TS)   │  ── Bearer token ───────▶ │  api/ (Laravel 12 + PHP 8.2)  │
│  Expo Router · TanStack  │  ◀── recursos/meta ─────  │  Sanctum · domínio · REST     │
│  Query · estados + a11y  │                           └───────────────┬──────────────┘
└──────────────────────────┘                                           │ binding
                                                          ┌────────────▼─────────────┐
                                                          │  BankProvider (contrato)  │
                                                          │  MockProvider | Pluggy*   │
                                                          └────────────┬─────────────┘
                                                                       │
                                                            ┌──────────▼──────────┐
                                                            │  MySQL 8 (Compose)   │
                                                            └─────────────────────┘
   * PluggyProvider fora do MVP; troca é binding de container.
```

Monorepo: `api/` (backend), `app/` (mobile), `infra/` (Compose, scripts, CI) e `docs/`.

## 2. Camadas do backend

| Camada | Papel | Exemplos |
|---|---|---|
| `app/Contracts` + `app/Providers` | Contrato do provedor bancário e binding | `BankProvider`, `MockProvider`, `BankProviderServiceProvider` |
| `app/Providers/Bank/DTO` | DTOs readonly neutros | `BancoDTO`, `ContaBancariaDTO`, `TransacaoBancariaDTO`, `ConexaoRef` |
| `app/Domain` (puro, sem DB) | Regras testáveis isoladas | `NormalizadorDescricao`, `Categorizador`, `PareadorTransferencia`, `CalculadoraAlerta`, `CalculadoraSaldo`, `ConversorMonetario` |
| `app/Actions` | Casos de uso orquestrando domínio + persistência | `ImportarTransacoes`, `CorrigirCategoria`, `DefinirOrcamento`, `ConectarBanco` |
| `app/Http` | Controllers, Requests (validação), Resources (serialização) | `TransacaoController`, `DashboardController` |
| `app/Models` | Eloquent + casts | `User`, `Connection`, `Account`, `Transaction`, `Category`, `CategoryRule`, `Budget` |

Regra de dependência: `Http → Actions → Domain`; `Domain` **não** conhece Eloquent nem
HTTP. O provider **não** conhece banco, idempotência nem usuário — só entrega DTOs.

## 3. Decisões de arquitetura

| # | Decisão | Racional | Alternativa descartada |
|---|---|---|---|
| D1 | Dinheiro inteiro em centavos (`BIGINT`) | Sem erro de float em somas/progresso/comparação | `DECIMAL` no cálculo / `float` |
| D2 | `id_externo` namespaced `<provider>:<conexao>:<conta>:<tx>`, UNIQUE global | RN1 literal; evita colisão entre provedores/contas | `UNIQUE(account_id,id_externo)` |
| D3 | `data` como `DATE`, mês-calendário no fuso da app | Extrato é por data; evita bug de virada de mês | timestamp UTC |
| D4 | `transactions.user_id` desnormalizado | Índice por usuário/data (consulta mais quente), menos joins | join `accounts→connections` sempre |
| D5 | `categoria_origem` na transação | Protege correção manual (RN4) de reexecução de regras | sem coluna; re-categorizar tudo |
| D6 | Pareamento de transferência determinístico e reversível | RN2 auditável sem heurística opaca | marcar tudo que tem "PIX" |
| D7 | Progresso/alerta **derivados na leitura** | Nunca divergem das transações; sem job | persistir percentual |
| D8 | Renda = declarada; `null` ≠ `0` | Honestidade do saldo; onboarding explícito | renda = Σ entradas |
| D9 | Revogação de conexão = soft (`status=revogada`) | Preserva histórico e auditoria (RF-B5) | `DELETE` em cascata |
| D10 | Coluna gerada `COALESCE(user_id,0)` para unicidade com NULL (MySQL) | Uma regra/orçamento por dono mesmo com NULL | índice parcial (usado no Postgres) |
| D11 | Erro de recurso alheio = `404` | Não vaza existência | `403` |
| D12 | Testes em **MySQL real** (`gasto_test`), nunca SQLite | Índices únicos/CHECK/colunas geradas são comportamento (lição do EstoquePro M1.1) | SQLite in-memory |

## 4. Front — direção visual (5 linhas)

- **Produto:** painel financeiro pessoal mobile, uso semanal, que responde em 5 segundos "quanto ainda posso gastar este mês?".
- **Caráter:** calmo, honesto e competente — mesa de cozinha onde a pessoa olha as contas, não banco digital nem app de lifestyle.
- **Mundo:** papel neutro (rampa clara) + tinta escura; **um acento** sóbrio (verde-petróleo) para "tudo certo"; âmbar/vermelho aparecem **apenas** com significado (80%/100%, erro).
- **Momentos:** abrir no fim do dia, ver o mês, corrigir uma categoria, bater 80% de um limite.
- **Assinatura:** o número grande "ainda pode gastar" em tabular, e a barra de orçamento como termômetro com marcas de 80% e 100%.

**Anti AI-slop (obrigatório):** sem gradiente roxo/azul, glassmorphism sem propósito,
card-em-card, cantos arredondados em tudo, labels em CAIXA ALTA com tracking, headline
de saudação ("Bom dia, Ana"), emoji como ícone, animação decorativa. Sentence case;
movimento só para explicar estado; `prefers-reduced-motion` / `Reduce Motion`.

**Stack do app:** Expo (managed) + TypeScript estrito + Expo Router + TanStack Query
(cache e estados) + uma lib de gráficos leve (barras). Tokens de design centralizados
(cor, espaço 4px, tipografia, raio, sombra neutra rara).

## 5. Estados e acessibilidade (finish gate)

Estados por tela: **loading · empty · error · partial · success · permission**
(regra: skeleton em listas/gráficos; nunca spinner de tela inteira para tudo).
A11y: contraste AA; cor nunca é o único sinal; alvo ≥ 44pt; `accessibilityLabel`;
foco lógico; fonte escalável; números tabulares; erro anunciado.

Evidência: prints **390×844** das telas-chave nos estados principais; build/lint/teste
verdes a cada mudança. Source inspection sozinho não passa no gate.

## 6. Estratégia de testes

| Camada | Ferramenta | Escopo |
|---|---|---|
| Unidade de domínio | PHPUnit puro (sem DB) | normalização, categorização, pareamento, alerta, saldo, conversor |
| Feature/API | PHPUnit + `RefreshDatabase` em **MySQL real** (`gasto_test`) | contratos REST, RNs fim-a-fim, isolamento multi-tenant |
| Integração provider | PHPUnit com `MockProvider` (âncora fixa) | contrato, importação idempotente, resumo |
| App | Jest + RN Testing Library | componentes/hooks críticos, estados, formatação de moeda |
| E2E (leve) | script/Expo web quando possível | fluxo onboarding → dashboard |

Cobertura de linha ≥ 80% em `app/Domain`. Cada RN tem ≥1 teste de feature com o
índice do AC no nome. Testes de app rodam em CI junto com lint/typecheck.

## 7. Casos de teste do seed (ground truth)

| Caso | Cobre |
|---|---|
| Salário `entrada` ~R$ 5.000 no dia 05 (3 meses) | RN7, `Receitas` |
| Compras de supermercado categorizáveis | RN3, ≥80% |
| Par de transferência própria (2 contas, mesmo valor, 2 dias) | RN2 |
| Transferência de um lado só | AC2.3 |
| Transação ambígua (sem keyword) | RN3 → "Outros" |
| Gasto que estoura o orçamento de uma categoria | RN6 |
| Transação do mês anterior / fronteira de mês | AC7.6 |
| Reimportação do mesmo lote | RN1 (duplicadas) |

## 8. Riscos e mitigações

| # | Risco | Mitigação |
|---|---|---|
| R1 | Falso pareamento de transferência | Exigir léxico + contas distintas + valor exato; um lado só não pareia; desfazer trivial |
| R2 | Duplicata com id externo diferente na origem | RN1 por id; fingerprint de conteúdo documentado como **não** automático no MVP |
| R3 | Regra agressiva categoriza errado em massa | Retroativo não sobrescreve `origem=usuario`; usuário desfaz; keyword mínima |
| R4 | Fronteira de mês/timezone | `data` DATE, TZ fixa, testes no dia 1 e último |
| R5 | Arredondamento decimal do provedor | Conversão única no adapter, half-up, teste `0.005` |
| R6 | Renda declarada ≠ realidade | `renda_informada` explícito; entradas à parte |
| R7 | Consentimento revogado no meio do sync | Abortar conta, marcar `erro`, sem lote parcial |
| R8 | Dashboard lento com muitas transações | Índices `(user_id,data)` e `(user_id,categoria_id,data)` desde o início |

## 9. Hipóteses em aberto

| ID | Hipótese | Se mudar |
|---|---|---|
| H2 | Renda declarada, não soma de entradas | Só o cálculo do dashboard |
| H4 | Janela de pareamento ±3 dias + léxico | Precisão da RN2 |
| H5 | "Outros" conta como não categorizada na métrica | Métrica de 80% |
| H6 | Soft-revoke mantém histórico indefinidamente | Retenção/LGPD pós-MVP |
| H7 | Acentos/cores finais da paleta | Ajuste de tokens, sem impacto de domínio |
