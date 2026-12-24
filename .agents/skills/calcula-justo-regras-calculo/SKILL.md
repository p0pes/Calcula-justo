---
name: calcula-justo-regras-calculo
description: >-
  Governança matemática e tributária obrigatória do projeto Calcula-justo.
  Ative esta skill SEMPRE antes de criar, editar, revisar, depurar ou explicar
  qualquer cálculo, fórmula trabalhista/tributária, tabela oficial (INSS, IRRF,
  FGTS, Férias, 13º, PLR, MEI, Simples Nacional, Fator R), teste unitário de
  cálculo ou texto de metodologia/FAQ que mencione valores e alíquotas.
---

# Governança de Cálculos — Calcula-justo

Esta skill garante que nenhum cálculo ou parâmetro tributário do **Calcula-justo** seja alterado no improviso, com tabelas desatualizadas ou divergindo da memória de cálculo exibida ao usuário.

## Fonte Única da Verdade (Leitura Obrigatória)

Antes de tocar em qualquer código ou texto relacionado a cálculos, leia integralmente o documento canônico do projeto:

* **[ESPECIFICACAO_REGRAS_DE_CALCULO.md](../../../docs/ESPECIFICACAO_REGRAS_DE_CALCULO.md)** (`docs/ESPECIFICACAO_REGRAS_DE_CALCULO.md`)

E consulte o checklist de auditoria antes de concluir qualquer entrega:

* **[checklist-auditoria.md](./references/checklist-auditoria.md)**

---

## Procedimento Obrigatório ao Mexer em Cálculos

Siga rigorosamente estes 5 passos na ordem abaixo:

### Passo 1 — Consultar a Especificação Canônica
1. Abra `docs/ESPECIFICACAO_REGRAS_DE_CALCULO.md` e verifique a regra exata, a base legal, a convenção de arredondamento (`roundCurrency`) e o tratamento de anualização (ano comercial de 360 dias / 12 meses).
2. Verifique `src/config/tax-tables.ts` para confirmar as constantes vigentes. **Nunca** escreva alíquotas, pisos, tetos ou deduções (*magic numbers*) diretamente dentro de `engine.ts` ou de componentes React/Astro.

### Passo 2 — Atualizar a Especificação Primeiro (Se Houver Mudança de Regra)
Se o usuário pedir uma nova calculadora, um novo parâmetro fiscal ou a atualização de tabelas para um novo ano-calendário:
1. Pesquise a norma oficial brasileira vigente (Portaria MPS/MF, Receita Federal, Lei Complementar).
2. Atualize **primeiro** `docs/ESPECIFICACAO_REGRAS_DE_CALCULO.md` documentando o ato legal, a data de vigência e as fórmulas exatas.
3. Atualize em seguida `src/config/tax-tables.ts` com comentário indicando fonte oficial e data.

### Passo 3 — Manter Pureza e Reuso no Motor (`src/lib/calculators/**`)
1. Toda lógica matemática deve ficar em funções TypeScript **100% puras** (`engine.ts`).
2. Reutilize os calculadores base de INSS CLT, INSS Pró-Labore (11% linear até o teto), IRRF Mensal (comparação automática entre deduções legais e desconto simplificado + redutor da Lei nº 15.270/2025) e Alíquota Efetiva do Simples Nacional (`RBT12`). Nunca duplique tabelas ou cálculos de faixa em arquivos separados.
3. No **Modo Reverso**, resolva sempre via busca binária (bisseção) invocando as próprias funções `calculateClt` e `calculatePj`, garantindo divergência zero entre o modo reverso e a comparação direta.

### Passo 4 — Sincronizar a Memória de Cálculo e os Textos Explicativos
Sempre que uma fórmula ou tabela mudar:
1. Verifique se as linhas retornadas na memória de cálculo passo a passo refletem exatamente cada parcela somada ou subtraída (a conta exibida ao usuário precisa "fechar" centavo por centavo).
2. Verifique se textos fixos em páginas SEO (`/clt-vs-pj`, `/sobre`, FAQs) citam valores da tabela antiga e atualize-os ou importe os valores dinamicamente de `src/config/tax-tables.ts`.

### Passo 5 — Validação Automatizada Obrigatória
Nenhuma alteração em cálculos está pronta sem executar e aprovar todos os testes e a checagem de tipos:
1. Adicione ou atualize casos de teste cobrindo pisos, fronteiras de faixa, tetos e casos de borda conforme [checklist-auditoria.md](./references/checklist-auditoria.md).
2. Execute `npm test` (Vitest) e exija **100% de aprovação**.
3. Execute `$env:ASTRO_TELEMETRY_DISABLED = "1"; npm run check` para garantir integridade de tipos em todo o portal.
