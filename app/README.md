# Gastô — app (Expo + React Native + TypeScript)

Front do MVP do **Gastô**, um painel financeiro pessoal que responde em 5 segundos
"quanto ainda posso gastar este mês?". Consome a API REST documentada em
`.specs/features/mvp/spec.md`.

Sem conexão bancária real: o provedor é fictício (`MockProvider`), com fluxo de
consentimento simulado.

## Requisitos

- Node.js 22+ (testado com 22.23)
- App **Expo Go** no celular, ou um emulador/simulador Android/iOS
- A API do Gastô rodando (`api/`) **ou** o modo de exemplo (mock) ligado

## Como rodar

```bash
cd app
npm install
cp .env.example .env        # ajuste EXPO_PUBLIC_API_URL se necessário
npx expo start
```

Depois:

- pressione `a` para Android, `i` para iOS (macOS) ou `w` para web;
- ou leia o QR code com o app **Expo Go**.

### Variáveis de ambiente (`app/.env`)

| Variável | Padrão | Descrição |
|---|---|---|
| `EXPO_PUBLIC_API_URL` | `http://localhost:8000/api` | Base da API REST (sem barra final) |
| `EXPO_PUBLIC_USE_MOCK` | `false` | `true` usa dados de exemplo sempre; `auto` usa o mock só quando a API está fora do ar |

> **Emulador/dispositivo:** `localhost` aponta para o próprio aparelho.
> No emulador Android use `http://10.0.2.2:8000/api`; em dispositivo físico use o
> IP da sua máquina na rede (ex.: `http://192.168.0.10:8000/api`).

### Modo de exemplo (mock)

Quando a API ainda não está no ar, ligue o fallback em `app/.env`:

```
EXPO_PUBLIC_USE_MOCK=true
```

O client passa a devolver dados determinísticos de `src/api/mock.ts` (3 bancos
fictícios, ~3 meses de extrato, transferência entre contas próprias, gasto que
estoura o orçamento). Entre com **qualquer e-mail e senha**. Esse modo é apenas
para desenvolvimento e **nunca** deve ficar ligado em produção.

## Scripts

```bash
npm run lint        # ESLint (eslint-config-expo)
npm run typecheck   # tsc --noEmit
npm test            # Jest + React Native Testing Library
```

## Estrutura

```
src/
  app/                 # rotas (Expo Router)
    (auth)/            # login, cadastro
    (app)/             # abas: dashboard, transações, orçamento, configurações
    onboarding.tsx     # renda + categorias
    conectar-banco.tsx # lista → consentimento → importação com progresso
    transacao/[id].tsx # detalhe em modal + correção de categoria
  api/                 # client tipado, endpoints, sessão, mock, tipos
  components/          # componentes de UI (tokens) e de domínio
  hooks/               # TanStack Query (queries e mutations)
  lib/                 # formatação de dinheiro/datas e preferências
  providers/           # QueryClient
  theme/               # tokens de design (cor, espaço 4px, tipografia)
```

## Decisões de produto/UI

- **Dinheiro é sempre centavos inteiros** (`*_centavos`) vindos da API; a UI
  formata para `R$ 1.234,56`. Nada de `float` no caminho.
- **Direção visual:** papel neutro + tinta escura, **um** acento (verde-petróleo)
  para "tudo certo"; âmbar/vermelho só com significado (80%/100%, erro).
  Sentence case, grid de 4px, números tabulares, um conjunto de ícones (Feather).
- **Estados por tela:** loading (skeleton, nunca spinner de tela inteira),
  empty, error (com "tentar de novo"), partial, success e permission.
- **Acessibilidade:** contraste AA, cor nunca é o único sinal (alerta = texto +
  ícone + cor), alvos ≥ 44pt, `accessibilityLabel` em ícones, erros anunciados
  (`accessibilityLiveRegion`).
- **Categorização:** corrigir uma categoria marca a transação como `usuario`
  (protegida) e pode criar uma regra para descrições semelhantes.

## Evidência

`.evidence/` guarda prints renderizados (via web export + Chrome headless) das
telas principais em 390×844, 768×1024 e 1440×900. Veja `.evidence/README.md`.
