# Calcula-justo

Portal brasileiro de calculadoras trabalhistas e tributárias rápidas, gratuitas, sem cadastro e com **memória de cálculo aberta passo a passo** — 100% estático e determinístico (sem IA rodando em produção, custo de servidor igual a R\$ 0).

## Calculadora Principal (MVP)

* **Comparador CLT vs. PJ / MEI (Tabelas 2026):**
  * Comparação lado a lado e **Modo Reverso bidirecional** (CLT → Meta PJ e PJ → CLT equivalente);
  * Tabelas oficiais de **2026**: INSS progressivo (teto R\$ 8.475,55), IRRF com desconto simplificado vs. deduções legais + **Redutor da Lei nº 15.270/2025** (isenção até R\$ 5.000 e transição até R\$ 7.350), PLR exclusiva, MEI e Simples Nacional (Anexos III e V com Fator R de 28%);
  * Compartilhamento de simulação via URL (`query string`) e widget incorporável em `/embed/clt-vs-pj`.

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
