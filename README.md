# Justio

Portal brasileiro de calculadoras trabalhistas e tributárias rápidas, gratuitas, sem cadastro e com **memória de cálculo aberta passo a passo** — 100% estático e determinístico (sem IA rodando em produção, custo de servidor igual a R\$ 0).

## Calculadoras Disponíveis (Tabelas Oficiais 2026)

* **Hub Inicial (`/`)** — Vitrine editorial agregando todas as ferramentas do portal;
* **Comparador CLT vs. PJ / MEI (`/clt-vs-pj`)** — Comparação anualizada lado a lado e Modo Reverso bidirecional;
* **Calculadora de Salário Líquido CLT (`/salario-liquido`)** — INSS progressivo, IRRF 2026 (isenção até R\$ 5.000 e redutor Lei nº 15.270/2025), VT 6% e pensão judicial;
* **Simulador de Rescisão Trabalhista CLT (`/rescisao-clt`)** — Saldo de salário, aviso prévio proporcional (Lei nº 12.506/2011), 13º, férias e multa de 40% ou 20% do FGTS;
* **Calculadora de Férias Líquidas e Venda de 1/3 (`/ferias-clt`)** — 1/3 constitucional, abono pecuniário isento de INSS/IRRF e adiantamento do 13º;
* **Calculadora de Fator R e Pró-Labore Ideal (`/fator-r-simples`)** — Comparativo Anexo V vs. Anexo III (28%) e ajuste do 12º mês no Simples Nacional.

## Stack & Arquitetura

* **Astro 5 + React Islands + TypeScript + Tailwind CSS v4** (HTML estático ultraleve com JS hidratado apenas na calculadora);
* **Vitest** cobrindo faixas, tetos, redutores, regimes e equivalência reversa;
* **GitHub Actions CI** (`.github/workflows/ci.yml`) executando `npm test`, `npm run check` e `npm run build` em todo `push` e `pull_request` para `main`.

## Documentação e Governança de Cálculos

* [docs/ESPECIFICACAO_REGRAS_DE_CALCULO.md](docs/ESPECIFICACAO_REGRAS_DE_CALCULO.md) — fonte única da verdade para todas as fórmulas, bases legais e critérios de arredondamento.
* [planejamento_calcula_justo.md](planejamento_calcula_justo.md) — planejamento de produto, identidade visual (*Editorial Papel*) e roadmap.

## Como rodar localmente

```bash
npm install
npm run dev
```

### Validação e testes

```bash
npm test        # Testes unitários no Vitest
npm run check   # Checagem TypeScript e Astro
npm run build   # Build estático em dist/
```
