# Evidência renderizada

Prints da app rodando com `EXPO_PUBLIC_USE_MOCK=true`, gerados a partir do web
export conferido em Chrome headless (`--screenshot`), com sessão seedada via
`localStorage`. Servem como evidência visual do *finish gate* (estados principais
e direção de design), não substituem a verificação no dispositivo.

| Arquivo | Viewport | O que mostra |
|---|---|---|
| `login-390.png` | 390×844 | Login (estado padrão + aviso de modo de exemplo) |
| `dashboard-390.png` | 390×844 | Dashboard: herói "ainda pode gastar", gasto vs renda, barras por categoria |
| `transacoes-390.png` | 390×844 | Transações: busca, filtros, lista paginada |
| `orcamento-390.png` | 390×844 | Orçamento: barra com marcas 80%/100% e alertas ok/atenção/estourado |
| `configuracoes-390.png` | 390×844 | Configurações: contas conectadas, saldos, renda, sair |
| `transacao-390.png` | 390×844 | Detalhe de transação (modal): correção de categoria e ignorar |
| `dashboard-768.png` | 768×1024 | Dashboard em tablet (conteúdo centralizado) |
| `dashboard-1440.png` | 1440×900 | Dashboard em desktop (shell centrado, largura máx. 680) |

Estados de **loading/empty/error/partial** são exercitados pelos skeletons e
estados dedicados nos componentes (`src/components/ui/feedback.tsx`), acionados
por latência e falha de requisição. Não há captura para cada estado aqui.
