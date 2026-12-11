# Gastô

Aplicativo mobile de **controle de gastos pessoais**: conecta contas bancárias
(fictícias, no MVP), importa os extratos, categoriza automaticamente cada gasto,
compara com a renda mensal e o orçamento planejado, e mostra **quanto ainda pode
gastar no mês**.

> **Estado:** Gate 1 (spec) entregue. Implementação do MVP em andamento.
> Neste MVP **nenhuma conexão bancária real é feita** — os dados vêm de um
> `MockProvider` determinístico, atrás da interface `BankProvider`, trocável por um
> agregador de Open Finance (ex.: Pluggy) sem reescrever o resto do sistema.

## Problema

Planilhas e anotações manuais são abandonadas em semanas. Os apps dos bancos mostram
só os dados de um banco. Quem tem mais de uma conta não enxerga o total nem sabe para
onde o dinheiro foi. O Gastô junta os extratos, categoriza e responde, em segundos,
"quanto ainda posso gastar este mês?".

## Stack

| Camada | Tecnologia |
|---|---|
| App | React Native + Expo (TypeScript) |
| API | Laravel 12 · PHP 8.2 · Sanctum (Bearer token) |
| Banco | MySQL 8 (Docker Compose) |
| Qualidade | PHPUnit em MySQL real · Jest · ESLint/TypeScript · GitHub Actions |

Dinheiro é sempre **inteiro em centavos** (`*_centavos`), nunca ponto flutuante.

## Estrutura

```
api/    API REST (Laravel)
app/    App mobile (Expo)
infra/  Docker Compose, scripts, CI
docs/   Escopo + PRD
.specs/ Spec do projeto (PROJECT/ROADMAP/STATE + features/mvp)
```

## Como rodar

Preenchido à medida que cada milestone fecha (ver `.specs/features/mvp/tasks.md`).
Runbook final na task T33.

## Documentação

- Escopo completo + PRD: [`docs/ESCOPO-MVP-E-PRD.md`](docs/ESCOPO-MVP-E-PRD.md)
- Spec do MVP: [`.specs/features/mvp/spec.md`](.specs/features/mvp/spec.md)
- Design/arquitetura: [`.specs/features/mvp/design.md`](.specs/features/mvp/design.md)
- Tarefas: [`.specs/features/mvp/tasks.md`](.specs/features/mvp/tasks.md)

## Deploy

Adiado por decisão do projeto: por ora, execução local + README.
