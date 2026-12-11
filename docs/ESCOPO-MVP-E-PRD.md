# Escopo do MVP — App de Controle de Gastos

Versão 1.0 · MVP com bancos e dados fictícios · dezembro de 2026

## 1. Visão geral

Aplicativo mobile de controle financeiro pessoal. O usuário "conecta" suas contas bancárias, o app importa os extratos, classifica cada gasto por categoria, compara com a renda mensal e com o orçamento planejado, e mostra quanto ele já gastou e quanto ainda pode gastar.

Neste MVP **nenhuma conexão bancária real é feita**. Bancos, contas e transações são fictícios, mas o código é estruturado para que a fonte de dados possa ser trocada depois por um agregador de Open Finance (como a Pluggy) sem reescrever o restante do sistema.

## 2. Objetivo do MVP

Validar o fluxo completo de ponta a ponta com dados simulados:

- Conectar uma conta (simulada) e importar o extrato.
- Categorizar automaticamente os gastos.
- Definir renda e orçamento mensal.
- Visualizar o quanto foi gasto versus o planejado.

O MVP é bem-sucedido se uma pessoa consegue, em menos de 2 minutos, entender para onde foi o dinheiro dela no mês.

## 3. Fora do escopo

- Conexão real com bancos ou Open Finance.
- Pagamentos e transferências.
- Investimentos e cartões de crédito com fatura detalhada.
- Multiusuário compartilhado (casal, família).
- Categorização por IA e notificações push.
- Publicação nas lojas de aplicativos.

## 4. Usuário-alvo

Pessoa física com conta em um ou mais bancos, que recebe renda mensal (salário ou similar) e quer entender e controlar melhor seus gastos sem preencher planilhas manualmente.

## 5. Funcionalidades

| Prioridade | Funcionalidade | Descrição |
| --- | --- | --- |
| Essencial | Cadastro e login | Criar conta e entrar com e-mail e senha. |
| Essencial | Conectar banco (simulado) | Escolher entre bancos fictícios e "autorizar" numa tela que imita o fluxo de consentimento. |
| Essencial | Importar extrato | Carregar contas e transações fictícias para o usuário. |
| Essencial | Categorização automática | Classificar transações por regras de palavras-chave. |
| Essencial | Correção manual de categoria | O usuário altera a categoria e o app aprende a regra. |
| Essencial | Renda mensal | Informar manualmente ou detectar entradas recorrentes. |
| Essencial | Orçamento por categoria | Definir um limite mensal por categoria e um limite geral. |
| Essencial | Dashboard | Gasto por categoria, saldo do mês, progresso do orçamento. |
| Desejável | Lista de transações com filtros | Por período, categoria e conta. |
| Desejável | Alertas visuais | Aviso na tela ao atingir 80% e 100% de uma categoria. |
| Opcional | Projeção de fim de mês | Estimar o gasto total com base no ritmo atual. |
| Opcional | Gastos recorrentes | Identificar assinaturas e contas fixas. |

## 6. Telas

1. **Login / Cadastro**
2. **Onboarding:** informar renda mensal e escolher categorias iniciais.
3. **Conectar banco:** lista de bancos fictícios, tela de consentimento simulada, confirmação.
4. **Dashboard:** saldo do mês, total gasto versus renda, gráfico por categoria, barras de progresso do orçamento.
5. **Transações:** lista com busca e filtros; tocar numa transação permite trocar a categoria.
6. **Orçamento:** definir e editar limites por categoria.
7. **Configurações:** contas conectadas, desconectar banco, sair.

## 7. Dados fictícios

- **Bancos simulados:** 3 instituições com nomes inventados (por exemplo, Banco Alfa, Banco Beta, Digital Gama).
- **Contas:** 1 a 2 por banco (corrente e poupança).
- **Transações:** cerca de 3 meses de histórico por conta, geradas por um script (seed) com datas, valores e descrições realistas: supermercado, delivery, transporte por aplicativo, assinaturas, contas de luz e internet, farmácia, lazer e um salário recorrente.
- **Casos de teste embutidos:** transferência entre contas próprias, transação duplicada, descrição ambígua que as regras não categorizam, gasto que estoura o orçamento.

## 8. Arquitetura e tecnologias

- **App:** React Native com Expo.
- **Backend:** API REST em Laravel (ou Node, conforme a preferência).
- **Banco de dados:** MySQL ou PostgreSQL; SQLite é suficiente para demonstração.
- **Camada de provedor bancário:** uma interface `BankProvider` com os métodos `listarBancos()`, `listarContas()` e `listarTransacoes()`. No MVP existe só a implementação `MockProvider`, que lê os dados fictícios. No futuro entra uma `PluggyProvider` com a mesma interface, sem mudar o resto do sistema.

## 9. Modelo de dados

- **users:** id, nome, e-mail, senha, renda\_mensal.
- **connections:** id, user\_id, banco, status, criado\_em.
- **accounts:** id, connection\_id, tipo, saldo.
- **transactions:** id, account\_id, id\_externo (único), data, descrição, valor, tipo (entrada ou saída), category\_id, ignorada (para transferências próprias).
- **categories:** id, nome, ícone, cor.
- **category\_rules:** id, user\_id (opcional), palavra\_chave, category\_id.
- **budgets:** id, user\_id, category\_id (vazio para o orçamento geral), mês, limite.

## 10. Regras de negócio

1. Uma transação nunca é importada duas vezes: o `id_externo` é único.
2. Transferências entre contas do próprio usuário são marcadas como ignoradas e não contam como gasto nem como renda.
3. A categorização aplica primeiro as regras do usuário e depois as regras padrão; sem correspondência, a transação fica como "Outros".
4. Ao corrigir a categoria de uma transação, o app oferece criar uma regra para descrições semelhantes.
5. O orçamento é mensal, e o progresso é gasto da categoria dividido pelo limite.
6. Alertas aparecem ao atingir 80% e 100% do limite.
7. Saldo disponível do mês = renda do mês menos gastos do mês.

## 11. Cronograma sugerido (4 semanas)

| Semana | Entregas |
| --- | --- |
| 1 | Protótipo das telas, modelagem do banco, API de autenticação, seed de dados fictícios. |
| 2 | `MockProvider`, fluxo de conectar banco, importação de transações, lista de transações. |
| 3 | Categorização por regras, correção manual, renda e orçamento. |
| 4 | Dashboard, alertas visuais, testes dos casos embutidos, ajustes e demonstração. |

## 12. Critérios de aceite

- O usuário consegue se cadastrar, conectar um banco fictício e ver suas transações importadas.
- Pelo menos 80% das transações de teste são categorizadas corretamente de forma automática.
- Corrigir uma categoria muda as transações futuras semelhantes.
- O dashboard reflete corretamente renda, gastos e orçamento.
- Transferências próprias e duplicatas não distorcem os totais.

## 13. Riscos e evolução

**Riscos**

- A descrição real das transações é mais desorganizada que a fictícia, então a categorização pode piorar com dados reais.
- Dados financeiros reais exigem cuidados de segurança e de LGPD que o MVP ainda não cobre.

**Próximos passos após o MVP**

- Trocar o `MockProvider` por um agregador de Open Finance, começando pelo sandbox.
- Criptografia de dados sensíveis, política de privacidade e opção de apagar a conta.
- Categorização assistida por IA, notificações push e metas de economia.

# Parte 2 — PRD: versão comercial do produto

Documento de requisitos de produto (PRD) para uma versão vendável, com dados bancários reais via Open Finance. Tudo que depende de pesquisa de mercado está marcado como **hipótese a validar**.

## 14. Resumo executivo

**Produto:** aplicativo mobile de gestão financeira pessoal que se conecta automaticamente às contas bancárias do usuário, organiza os gastos por categoria e o ajuda a cumprir um orçamento baseado na renda real dele.

**Proposta em uma frase:** "Saiba para onde seu dinheiro vai e quanto ainda pode gastar, sem digitar nada."

**Objetivo de negócio:** construir uma base de usuários ativos com retenção alta e converter parte deles para um plano pago recorrente.

**Estratégia de dados:** usar um agregador regulado de Open Finance (ITP) para a conexão bancária, em vez de montar a certificação e a integração banco a banco.

## 15. Problema e oportunidade

- Planilhas e anotações manuais são abandonadas em poucas semanas, porque exigem disciplina diária.
- Os apps dos próprios bancos mostram só os dados do banco em questão; quem tem mais de uma conta não enxerga o total.
- Quem recebe renda variável (autônomos, freelancers) não consegue planejar o mês com base num "salário fixo".
- O Open Finance tornou possível, com consentimento do cliente, juntar dados de várias instituições num só lugar. A oportunidade é transformar isso em uma experiência simples, e não numa tela de extrato.

**Hipóteses centrais a validar**

1. As pessoas pagam por um app que elimina o trabalho manual de lançar gastos.
2. A categorização automática precisa ser boa o bastante para que o usuário não sinta necessidade de corrigir a maioria das transações.
3. O hábito de abrir o app é puxado por alertas úteis, não por obrigação.

## 16. Público-alvo e personas

| Persona | Perfil | Dor principal | O que busca |
| --- | --- | --- | --- |
| Marina, 26 | Primeiro emprego CLT, 2 bancos, usa muito cartão e delivery | "O dinheiro acaba antes do fim do mês e não sei por quê" | Visibilidade e um limite claro por categoria |
| Rafael, 34 | Autônomo, renda variável, conta PF e PJ misturadas | Não sabe quanto pode gastar num mês fraco | Planejamento com base na renda média e reserva |
| Camila, 41 | Casada, quatro contas na casa, filhos | Perde o controle das despesas fixas e parcelas | Visão consolidada e previsibilidade |

**Jobs to be done**

- Quando recebo meu pagamento, quero saber quanto posso gastar sem comprometer as contas fixas.
- Quando faço uma compra, quero saber se ela cabe no orçamento do mês.
- No fim do mês, quero entender o que mudou em relação ao mês anterior.

**Público inicial recomendado (hipótese):** jovens adultos urbanos com renda formal e smartphone, que já usam Pix e cartão no dia a dia.

## 17. Posicionamento e concorrência

O concorrente real é a combinação de planilhas, anotações e os aplicativos dos bancos. Entre os apps dedicados de finanças pessoais já existem opções consolidadas no Brasil (como Mobills e Organizze) e portais de Open Finance voltados ao consumidor. Antes do lançamento é preciso fazer uma análise formal dos concorrentes atuais.

**Diferenciais possíveis a testar**

- Conexão automática com configuração mínima, em menos de 2 minutos.
- Orçamento que parte da renda real detectada, e não de um valor digitado.
- Foco em renda variável (projeção e "dinheiro seguro para gastar").
- Insights em linguagem simples, sem jargão financeiro.

## 18. Modelo de negócio

**Modelo sugerido: freemium com assinatura recorrente.**

| Plano | Conteúdo (hipótese) |
| --- | --- |
| Gratuito | 1 a 2 contas conectadas, categorização automática, orçamento geral, dashboard básico, histórico limitado |
| Premium | Contas ilimitadas, orçamento por categoria, histórico completo, projeções, alertas avançados, exportação, relatórios |
| Futuro (B2B2C) | Versão white-label para bancos, cooperativas ou empregadores como benefício |

**Considerações**

- O preço deve ser definido com pesquisa (teste de disposição a pagar) e comparação com o mercado, não por palpite.
- Assinaturas digitais compradas dentro do app normalmente precisam passar pelo sistema de compras da loja (Apple e Google), que cobra comissão. As regras vigentes precisam ser verificadas na hora de decidir o preço e o fluxo de cobrança.
- O custo do agregador cresce com o número de contas conectadas, o que limita quantas contas o plano gratuito pode ter.
- **Não vender dados dos usuários** deve ser um princípio de produto, porque a confiança é o ativo principal.

## 19. Métricas de sucesso

**North Star:** usuários que abrem o app pelo menos 3 vezes por mês e têm ao menos uma conta conectada ativa.

| Etapa | Métrica | Pergunta que responde |
| --- | --- | --- |
| Aquisição | Instalações, custo por instalação, canal de origem | De onde vêm os usuários? |
| Ativação | % que conecta um banco em até 10 minutos após o cadastro | O onboarding funciona? |
| Engajamento | Aberturas por semana, % que define orçamento | O produto virou hábito? |
| Retenção | Retorno em D7, D30 e D90 | Os usuários ficam? |
| Receita | Conversão para Premium, receita recorrente mensal, churn | O negócio se sustenta? |
| Qualidade | % de transações categorizadas sem correção, falhas de sincronização | O produto é confiável? |
| Satisfação | NPS e avaliação nas lojas | As pessoas recomendam? |

As metas numéricas de cada indicador devem ser definidas depois do piloto, com base em dados reais.

## 20. Escopo por versão

| Versão | Foco | Conteúdo principal |
| --- | --- | --- |
| MVP interno | Validar o fluxo | O escopo da Parte 1, com dados fictícios |
| Beta fechado | Validar com dados reais | Agregador em modo real, convidados, correção de qualidade dos dados |
| v1.0 (lançamento) | Produto vendável | Funcionalidades "Essencial" abaixo, planos e cobrança, LGPD completa, suporte |
| v1.5 | Retenção | Projeções, recorrentes, metas, relatórios, notificações inteligentes |
| v2.0 | Expansão | Multiusuário (casal e família), investimentos, B2B2C, categorização por IA |

## 21. Requisitos funcionais

Prioridades: **E** = essencial para v1.0, **D** = desejável, **F** = futuro. Cada requisito precisa de critério de aceite verificável antes de entrar em desenvolvimento.

### Épico A — Conta e identidade

| ID | Requisito | Prior. |
| --- | --- | --- |
| RF-A1 | Cadastro com e-mail e senha, com confirmação de e-mail | E |
| RF-A2 | Login social (Google e Apple) | D |
| RF-A3 | Recuperação e troca de senha | E |
| RF-A4 | Autenticação biométrica ou PIN para abrir o app | E |
| RF-A5 | Autenticação em dois fatores opcional | D |
| RF-A6 | Gestão de sessões e dispositivos conectados, com encerramento remoto | D |
| RF-A7 | Aceite de Termos de Uso e Política de Privacidade, com registro de data e versão | E |

### Épico B — Conexão bancária e consentimento

| ID | Requisito | Prior. |
| --- | --- | --- |
| RF-B1 | Listar instituições disponíveis e conectar via fluxo de consentimento do agregador | E |
| RF-B2 | Exibir ao usuário quais dados serão acessados, para que finalidade e por quanto tempo, antes de autorizar | E |
| RF-B3 | Mostrar o status de cada conexão (ativa, expirando, expirada, com erro) | E |
| RF-B4 | Avisar antes de o consentimento vencer e permitir renovar com poucos toques | E |
| RF-B5 | Desconectar uma instituição e revogar o consentimento a qualquer momento | E |
| RF-B6 | Tratar falhas de conexão com mensagens claras e opção de tentar de novo | E |
| RF-B7 | Suporte a contas correntes, poupança e cartões de crédito | E |
| RF-B8 | Suporte a investimentos e empréstimos | F |

### Épico C — Sincronização de dados

| ID | Requisito | Prior. |
| --- | --- | --- |
| RF-C1 | Importação inicial do histórico disponível, com indicador de progresso | E |
| RF-C2 | Atualização automática periódica e por webhook do agregador | E |
| RF-C3 | Atualização manual (puxar para atualizar) com limite de frequência | D |
| RF-C4 | Deduplicação de transações pelo identificador externo | E |
| RF-C5 | Tratamento de transações pendentes que mudam de valor ou são canceladas | E |
| RF-C6 | Identificar transferências entre contas próprias e excluí-las dos totais | E |
| RF-C7 | Reconciliação do saldo calculado com o saldo informado pela instituição | D |
| RF-C8 | Lançamentos manuais (dinheiro em espécie) | D |

### Épico D — Categorização

| ID | Requisito | Prior. |
| --- | --- | --- |
| RF-D1 | Categorizar automaticamente cada transação (regras e categoria do agregador) | E |
| RF-D2 | Conjunto de categorias padrão e categorias personalizadas criadas pelo usuário | E |
| RF-D3 | Corrigir a categoria de uma transação e opção de aplicar a transações semelhantes, passadas e futuras | E |
| RF-D4 | Dividir uma transação em várias categorias | D |
| RF-D5 | Marcar transações como "ignorar" (não entram em nenhum total) | E |
| RF-D6 | Tags e notas livres em transações | D |
| RF-D7 | Categorização assistida por modelo de IA para casos ambíguos | F |

### Épico E — Renda, orçamento e planejamento

| ID | Requisito | Prior. |
| --- | --- | --- |
| RF-E1 | Detectar entradas recorrentes como renda e permitir confirmar ou ajustar | E |
| RF-E2 | Informar a renda manualmente, incluindo mais de uma fonte | E |
| RF-E3 | Orçamento mensal geral com base na renda | E |
| RF-E4 | Orçamento por categoria, com opção de copiar do mês anterior | E |
| RF-E5 | Tratamento de renda variável: sugerir orçamento a partir da média dos últimos meses | D |
| RF-E6 | Orçamento com "sobra" que passa para o mês seguinte | F |
| RF-E7 | Metas de economia (valor e prazo) com acompanhamento | D |
| RF-E8 | Detectar despesas fixas e assinaturas recorrentes | D |
| RF-E9 | Calendário de contas a pagar e vencimentos | F |

### Épico F — Dashboards e insights

| ID | Requisito | Prior. |
| --- | --- | --- |
| RF-F1 | Painel mensal: renda, gastos, saldo disponível e progresso do orçamento | E |
| RF-F2 | Gastos por categoria (gráfico e lista), com navegação até as transações | E |
| RF-F3 | Comparativo com o mês anterior | E |
| RF-F4 | Evolução dos últimos 6 a 12 meses | D |
| RF-F5 | Projeção de fechamento do mês com base no ritmo atual | D |
| RF-F6 | Insights em linguagem simples (ex.: "seus gastos com delivery subiram neste mês") | D |
| RF-F7 | Busca e filtros de transações por período, valor, categoria, conta e texto | E |
| RF-F8 | Exportação em CSV ou PDF | D |

### Épico G — Notificações

| ID | Requisito | Prior. |
| --- | --- | --- |
| RF-G1 | Alerta ao atingir 80% e 100% do limite de uma categoria | E |
| RF-G2 | Aviso de consentimento prestes a vencer e de conexão com erro | E |
| RF-G3 | Resumo semanal e mensal | D |
| RF-G4 | Aviso de cobrança incomum ou valor acima do habitual | F |
| RF-G5 | Central de preferências de notificação, com opção de desligar cada tipo | E |

### Épico H — Planos, cobrança e assinatura

| ID | Requisito | Prior. |
| --- | --- | --- |
| RF-H1 | Plano gratuito e plano Premium com limites claros | E |
| RF-H2 | Compra e gerenciamento de assinatura pelo sistema da loja | E |
| RF-H3 | Período de teste gratuito | D |
| RF-H4 | Validação do status da assinatura no servidor e liberação dos recursos pagos | E |
| RF-H5 | Restaurar compra em novo aparelho | E |
| RF-H6 | Cupons e códigos promocionais | F |

### Épico I — Privacidade e direitos do titular (LGPD)

| ID | Requisito | Prior. |
| --- | --- | --- |
| RF-I1 | Exportar todos os dados do usuário em formato legível | E |
| RF-I2 | Excluir a conta e todos os dados associados, com revogação dos consentimentos | E |
| RF-I3 | Central de privacidade com histórico de consentimentos | E |
| RF-I4 | Canal para o titular exercer seus direitos e contato com o encarregado de dados | E |

### Épico J — Suporte e backoffice

| ID | Requisito | Prior. |
| --- | --- | --- |
| RF-J1 | Central de ajuda e perguntas frequentes dentro do app | E |
| RF-J2 | Canal de suporte (e-mail ou chat) com registro de tickets | E |
| RF-J3 | Painel administrativo para suporte, com acesso mínimo e sem exibir dados financeiros por padrão | E |
| RF-J4 | Monitoramento do estado das conexões e das falhas por instituição | E |
| RF-J5 | Feature flags e testes A/B | D |
| RF-J6 | Log de auditoria de acessos administrativos | E |

## 22. Requisitos não funcionais

| Área | Requisito (valores a calibrar após o piloto) |
| --- | --- |
| Desempenho | Abertura do app e carregamento do painel rápidos mesmo com milhares de transações; listas com paginação e cache local |
| Disponibilidade | Meta de disponibilidade definida em SLO; o app deve funcionar em modo leitura com os últimos dados mesmo se o agregador estiver fora |
| Escalabilidade | Sincronização em filas assíncronas e processamento idempotente, para crescer sem reescrever |
| Confiabilidade | Repetição automática com recuo progressivo nas falhas; nenhuma transação perdida ou duplicada |
| Segurança | Ver seção 23 |
| Acessibilidade | Contraste adequado, tamanho de fonte ajustável, compatibilidade com leitores de tela e não depender só de cor para informar |
| Usabilidade | Onboarding até a primeira conta conectada em poucos passos, textos em português simples |
| Compatibilidade | Versões de iOS e Android suportadas definidas pela base de usuários-alvo |
| Observabilidade | Logs estruturados, métricas, rastreamento e alertas para a equipe de plantão |
| Internacionalização | Preparar textos, moeda e formatos para outros idiomas, ainda que o lançamento seja só em português do Brasil |
| Backup e recuperação | Backups automáticos criptografados, com testes periódicos de restauração |

## 23. Segurança, privacidade e conformidade

**Segurança**

- Nenhuma senha bancária passa pelo app ou pelo servidor: a autorização acontece no ambiente do banco ou do agregador.
- Criptografia em trânsito (TLS) e em repouso; tokens do agregador guardados em cofre de segredos, nunca no aparelho.
- Hash forte para senhas, proteção contra força bruta e limitação de requisições.
- Controle de acesso por menor privilégio, segregação de ambientes e revisão de dependências.
- Proteção do app contra aparelhos adulterados (root/jailbreak) e capturas de tela em telas sensíveis, quando fizer sentido.
- Testes de invasão e revisão de segurança antes do lançamento, e depois de forma periódica.
- Plano de resposta a incidentes, incluindo comunicação à ANPD e aos titulares quando exigido.

**Privacidade e LGPD**

- Definir a base legal de cada tratamento e coletar somente os dados necessários (minimização).
- Política de privacidade clara e consentimentos granulares e revogáveis.
- Definir prazos de retenção e apagar dados quando a finalidade termina.
- Designar encarregado de dados (DPO) e manter registro das operações de tratamento.
- Relatório de impacto à proteção de dados (RIPD), dado o caráter financeiro dos dados.

**Regulatório e de plataforma**

- O acesso a dados bancários segue as regras do Open Finance Brasil, supervisionado pelo Banco Central. Ao usar um agregador, é preciso entender e documentar as responsabilidades de cada parte (quem é o responsável pelo consentimento e pelos dados) em contrato.
- O consentimento tem prazo de validade e deve poder ser revogado a qualquer momento; o produto precisa tratar isso de ponta a ponta.
- Revisar as regras das lojas de aplicativos para apps financeiros e de assinatura antes de publicar.
- Conferir com assessoria jurídica a necessidade de qualquer autorização ou registro adicional para o modelo de negócio escolhido, principalmente se houver, no futuro, oferta de crédito ou produtos financeiros.

## 24. Arquitetura de alto nível e integrações

- **Aplicativo:** React Native com Expo, um único código para iOS e Android.
- **API:** backend com autenticação, regras de negócio e orquestração, atrás de um gateway.
- **Processamento assíncrono:** filas e workers para sincronização, categorização, recorrências e notificações.
- **Camada de provedor bancário:** a interface `BankProvider` da Parte 1, com implementações de teste e de produção. Facilita trocar de agregador ou usar mais de um.
- **Banco de dados:** relacional, com índices por usuário e data nas transações; dados sensíveis criptografados em nível de campo quando possível.
- **Integrações externas:** agregador de Open Finance, sistema de compras das lojas, serviço de push, e-mail transacional, analytics de produto, monitoramento de erros e ferramenta de atendimento.
- **Ambientes:** desenvolvimento, homologação (com sandbox do agregador) e produção, com pipeline de entrega contínua.

## 25. Dados e analytics

**Eventos principais a registrar (sem dados financeiros pessoais nos eventos):** cadastro concluído, banco conectado, falha de conexão, primeira sincronização concluída, categoria corrigida, orçamento criado, alerta recebido, alerta aberto, paywall visto, assinatura iniciada, assinatura cancelada, conta excluída.

**Funis a acompanhar:** cadastro até primeira conta conectada; primeira conta até primeiro orçamento; teste gratuito até assinatura paga.

**Qualidade da categorização:** medir a taxa de correção manual por categoria e por instituição, e usá-la para priorizar novas regras.

## 26. Go-to-market e lançamento

1. **Pesquisa:** entrevistas com 15 a 20 pessoas do público-alvo, para validar dores, disposição a pagar e diferenciais.
2. **Beta fechado:** lista de espera e grupo pequeno de convidados com dados reais, para medir ativação, qualidade das categorias e estabilidade das conexões.
3. **Lançamento controlado:** liberação gradual por região ou por convite, com acompanhamento diário de métricas e incidentes.
4. **Canais de aquisição a testar:** conteúdo educativo sobre finanças pessoais, parcerias com criadores, indicação entre usuários com benefício, otimização de loja (ASO) e comunidades.
5. **Mensagem:** foco em simplicidade e confiança ("sem digitar nada", "você controla seus dados"), e não em termos técnicos.

## 27. Operação e suporte

- Atendimento com prazos de resposta definidos para cada gravidade.
- Runbooks para falhas comuns: agregador fora do ar, instituição com instabilidade, consentimento expirado em massa.
- Escala de plantão após o lançamento.
- Revisão mensal de métricas, incidentes e feedback dos usuários para alimentar o roadmap.

## 28. Riscos e mitigações

| Risco | Impacto | Mitigação |
| --- | --- | --- |
| Vazamento ou acesso indevido a dados financeiros | Crítico | Criptografia, acesso mínimo, auditoria, testes de invasão, plano de incidente |
| Dependência do agregador (preço, instabilidade, mudança de regras) | Alto | Camada `BankProvider`, contrato com SLA, avaliação de alternativas |
| Custo por conta conectada pressiona a margem | Alto | Limites no plano gratuito, preço baseado em custo unitário, otimizar frequência de sincronização |
| Categorização ruim gera desconfiança | Alto | Regras iterativas, aprendizado com correções, medir taxa de correção |
| Consentimentos que expiram e usuários que somem | Médio | Avisos antecipados, renovação em poucos toques, métricas de churn por motivo |
| Baixa disposição a pagar | Alto | Validar cedo, testar preços, explorar B2B2C |
| Rejeição ou exigências das lojas | Médio | Revisar regras antes, preparar justificativas e política de privacidade |
| Concorrentes estabelecidos | Médio | Foco em nicho (renda variável), experiência superior e confiança |
| Equipe pequena para o escopo | Médio | Priorizar "Essencial", entregar em versões e usar serviços prontos |

## 29. Dependências e premissas

- Contrato e credenciais com um agregador de Open Finance em produção.
- Contas de desenvolvedor nas lojas e definição do modelo de cobrança.
- Parecer jurídico sobre LGPD, termos de uso e enquadramento regulatório.
- Orçamento para infraestrutura, suporte e aquisição.
- Premissa: os bancos relevantes para o público-alvo estão cobertos pelo agregador com dados de boa qualidade.

## 30. Perguntas em aberto

1. Qual será o nicho inicial (jovens CLT, autônomos ou famílias)?
2. Qual agregador atende melhor em cobertura, qualidade de dados e custo?
3. Quantas contas e quanto histórico o plano gratuito deve incluir?
4. O produto terá versão web além do aplicativo?
5. Quem é o responsável legal e o encarregado de dados da operação?
6. Haverá caminho B2B2C já na primeira versão?

## 31. Critérios para lançar a v1.0

- Todas as funcionalidades marcadas como Essencial implementadas e testadas.
- Taxa de categorização correta e de sincronização bem-sucedida acima das metas definidas no beta.
- Teste de segurança concluído, sem vulnerabilidades críticas abertas.
- Política de privacidade, termos de uso e fluxos de LGPD revisados pelo jurídico.
- Cobrança e restauração de compra funcionando nas duas lojas.
- Monitoramento, alertas e suporte operando.
- Aprovação nas lojas de aplicativos.
