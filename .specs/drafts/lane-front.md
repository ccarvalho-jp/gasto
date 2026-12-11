# Gastô — Lane FRONT (Gate 1, spec)

> Rascunho para o Gate 1. Só especificação; nada de implementação.
> Base: `Gastô/docs/ESCOPO-MVP-E-PRD.md` §3, §5, §6, §10, §12 + pack visual em `docs/SKILLS.md`.

## 1. Direção visual (5 linhas)

- **Produto**: painel financeiro pessoal mobile, uso semanal, que responde em 5 segundos "quanto ainda posso gastar este mês?".
- **Caráter**: calmo, honesto e competente — mesa de cozinha onde a pessoa olha as contas, não banco digital nem app de lifestyle.
- **Mundo**: papel neutro (rampa clara) + tinta escura; **um acento** sóbrio (verde-petróleo) para "tudo certo"; âmbar/vermelho aparecem **apenas** com significado (80%/100% de orçamento, erro).
- **Momentos**: abrir no fim do dia, ver o mês, corrigir uma categoria, bater 80% de um limite.
- **Assinatura**: o número grande "ainda pode gastar" em tabular, e a barra de orçamento como termômetro com marcas de 80% e 100%.

Regras anti AI-slop (obrigatórias): sem gradiente roxo/azul genérico, glassmorphism, card-em-card, cantos arredondados em tudo, labels em CAIXA ALTA com tracking, headline de saudação ("Bom dia, Ana"), emoji como ícone, animação decorativa. Sentence case sempre; movimento só para explicar estado; `prefers-reduced-motion`.

## 2. Mapa de telas e navegação

**Stack de autenticação** (sem tab bar):
1. **Login / Cadastro** — e-mail + senha; link "criar conta".
2. **Onboarding** — informar renda mensal + escolher categorias iniciais. Passo único, curto.
3. **Conectar banco** — lista de 3 bancos fictícios (Banco Alfa, Banco Beta, Digital Gama) → tela de consentimento simulada (o que será acessado, por quê, por quanto tempo) → confirmação.

**App principal** (tab bar inferior, 4 abas):
4. **Dashboard** (default) — saldo do mês, total gasto vs renda, gráfico por categoria, barras de progresso do orçamento, "ainda pode gastar".
5. **Transações** — lista com busca e filtros (período, categoria, conta); tocar abre detalhe com correção de categoria.
6. **Orçamento** — definir/editar limite por categoria e limite geral.
7. **Configurações** — contas conectadas, desconectar banco, sair.

Navegação: `AuthStack` (1–3) → `MainTabs` (4–7). Detalhe de transação e edição de orçamento como modais/push. Onboarding e Conectar banco podem reaparecer em Configurações (reconectar).

## 3. Estados obrigatórios por tela

Estados exigidos: **loading, empty, error, partial, success, permission**. Regra: skeleton onde há lista/gráfico; nunca spinner de tela inteira para tudo.

| Tela | loading | empty | error | partial | permission |
|---|---|---|---|---|---|
| Login/Cadastro | botão em progresso | — | credencial inválida (inline, `aria-live`) | — | — |
| Onboarding | salvar em progresso | — | falha ao salvar (retry) | renda salva, categorias pendentes | — |
| Conectar banco | lista carregando | nenhum banco disponível | falha de conexão (retry) | 1 conta falhou, outra ok | — |
| Dashboard | skeleton de cards/gráfico | "Nenhuma conta conectada" + CTA | falha ao carregar (retry) | dados de 1 conta ausentes (aviso) | — |
| Transações | skeleton de lista | "Sem transações neste período" + limpar filtros | falha (retry) | paginação parcial / 1 conta faltando | — |
| Orçamento | skeleton | "Nenhum orçamento definido" + CTA | falha ao salvar (retry) | geral definido, categorias pendentes | — |
| Configurações | lista carregando | "Nenhuma conta conectada" | falha ao desconectar | conta em estado "expirada/erro" | notificações (se houver) |

Evidência por estado: screenshot 390×844 (mobile) para cada tela-chave em `loading/empty/error/success`; `partial` e `permission` quando existirem. Source inspection não passa o gate.

## 4. Acessibilidade mobile

- Contraste **AA**; cor nunca é o único sinal (alerta 80%/100% = texto + ícone + cor).
- Alvo de toque ≥ 44×44 pt / 48 dp; espaçamento entre ações.
- Rótulos de leitor de tela em botões/ícones (`accessibilityLabel`), ordem de foco lógica, modais com foco contido.
- Fonte escalável (não travar tamanho); números tabulares alinhados.
- Alertas e erros anunciados (`accessibilityLiveRegion`/ equivalente).

## 5. Fluxos-chave

1. **Onboarding → primeira conta conectada (< 2 min)**: cadastro → renda + categorias → escolher banco → consentimento simulado → importação com progresso → dashboard já com dados.
2. **Corrigir categoria e aplicar a semelhantes**: tocar transação → trocar categoria → prompt "aplicar a descrições semelhantes?" → confirma → futuras já entram certas.
3. **Alerta 80%/100%**: barra da categoria muda de estado (normal → âmbar 80% → vermelho 100%) com texto explicando; aparece no Dashboard e no Orçamento.
4. **Filtros de transações**: período, categoria, conta, texto; resultado conta para o "gasto do período" quando aplicável.

## 6. Microcopy PT-BR (tom direto)

- Dashboard vazio: "Nenhuma conta conectada ainda. Conecte um banco para ver seus gastos."
- Transações vazias: "Sem transações neste período. Ajuste os filtros ou conecte outra conta."
- Erro de importação: "Não foi possível importar agora. Tente de novo."
- 80%: "Você usou 80% do orçamento de [categoria]."
- 100%: "[Categoria] estourou o orçamento deste mês."
- Ações primárias: "Conectar banco", "Definir orçamento", "Corrigir categoria", "Desconectar".
- Confirmação de desconexão: "Desconectar [banco]? Os dados importados deixam de ser atualizados."

## 7. Decisões e hipóteses

- **Decisão**: 4 abas (Dashboard, Transações, Orçamento, Configurações); onboarding/conectar fora das abas.
- **Decisão**: "ainda pode gastar" é o herói do Dashboard (número grande tabular), não o total gasto.
- **Hipótese**: o usuário entende 80%/100% sem tutorial; validar no teste de usabilidade.
- **Hipótese**: gráfico por categoria em barras horizontais lê melhor que pizza no mobile.
- **Pendente**: identidade visual fina (paleta exata do acento) a fechar na fase de design, após aprovação do Gate 1.

## 8. Critérios de aceite do front

- As 7 telas existem e navegam sem beco sem saída.
- Cada estado obrigatório tem comportamento e evidência.
- Contraste AA e alvos de toque verificados.
- Onboarding até primeira conta conectada em < 2 min (cronometrado).
- Sem sinais de AI-slop do `docs/SKILLS.md`.
