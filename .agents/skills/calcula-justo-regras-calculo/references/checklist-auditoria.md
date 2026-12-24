# Checklist de Auditoria Matemática e Tributária — Calcula-justo

Use este checklist sempre que criar ou modificar qualquer função em `src/config/tax-tables.ts` ou `src/lib/calculators/**`.

## 1. Integridade das Tabelas (`tax-tables.ts`)
- [ ] Todos os valores possuem comentário citando o ato normativo oficial (Lei / Portaria Interministerial / Receita Federal) e o ano de vigência.
- [ ] Nenhum número tributário (alíquota, teto do INSS, salário mínimo, DAS-MEI, dedução por dependente, desconto simplificado, redutor do IRRF) está hardcoded fora de `tax-tables.ts`.
- [ ] As faixas progressivas são contínuas (sem "buracos" de centavos entre o teto de uma faixa e a base da faixa seguinte).

## 2. Verificações Críticas de Cálculo (Ano-Base 2026)
- [ ] **INSS CLT:** Calculado progressivamente fatia por fatia (7,5%, 9%, 12%, 14%) e travado no teto (`R$ 8.475,55` → desconto máximo de **`R$ 988,09`**).
- [ ] **INSS Pró-Labore (Simples Nacional Anexos III e V):** Calculado a **`11%` lineares** (não progressivos!) e travado no teto (`R$ 8.475,55` → desconto máximo de **`R$ 932,31`**; sobre 1 SM `R$ 1.621,00` → **`R$ 178,31`**).
- [ ] **IRRF Mensal (CLT e Pró-Labore):**
  - [ ] Compara automaticamente `deduções legais (INSS + dependentes × R$ 189,59)` vs. `desconto simplificado (R$ 607,20)` e usa o maior desconto.
  - [ ] Aplica o **Redutor da Lei nº 15.270/2025** com base no rendimento tributável bruto:
    - Até `R$ 5.000,00` brutos → IRRF final exatamente **`R$ 0,00`**.
    - Entre `R$ 5.000,01` e `R$ 7.350,00` brutos → aplica `redutor = 978,62 - (0,133145 × bruto)`, limitado ao imposto apurado.
    - Acima de `R$ 7.350,00` brutos → redutor `R$ 0,00` (tabela progressiva tradicional).
- [ ] **13º e Férias CLT:**
  - [ ] O ano CLT contabiliza **11 meses de salário comum + 1 mês de férias com 1/3 constitucional + 13º salário** (totalizando 13,3333... salários brutos no ano, e não 12 + 1,33 + 1 = 14,33!).
  - [ ] 13º salário tem tributação exclusiva separada do salário mensal.
  - [ ] FGTS (`8%`) incide sobre os 12 salários + 1/3 de férias + 13º (`13,3333... × 8%` ao ano) e respeita o toggle `includeFgts`.
- [ ] **PLR Anual:** Usa tabela exclusiva de PLR (isenta até `R$ 8.214,40`, sem INSS e sem FGTS).
- [ ] **PJ / MEI e Simples Nacional:**
  - [ ] Dias de descanso não remunerados reduzem os meses faturados no ano (`12 × (360 - dias) / 360`), mas **mantêm 12 meses de custos fixos** (contabilidade, plano de saúde e DAS-MEI).
  - [ ] Simples Nacional calcula **Alíquota Efetiva** via `((RBT12 × nominal) - dedução) / RBT12` para `RBT12 > R$ 180.000,00`.
  - [ ] Fator R (`simples_fator_r`) fixa pró-labore em `max(SALARIO_MINIMO, 28% do faturamento)` e cobra INSS (11%) + IRRF sobre esse pró-labore.
  - [ ] Alertas emitidos para: estouro do teto do MEI (`> R$ 81.000,00/ano`), restrição de CNAE intelectual/TI no MEI, estouro do Simples (`> R$ 4.800.000,00/ano`) e distribuição mensal de lucros `> R$ 50.000,00` (Lei nº 15.270/2025).

## 3. Consistência de Memória de Cálculo e Modo Reverso
- [ ] A soma algébrica dos itens exibidos na memória de cálculo passo a passo bate com o Líquido Real exibido no card principal.
- [ ] Teste *round-trip* do Modo Reverso (`CLT → PJ equivalente → calcular PJ` e `PJ → CLT equivalente → calcular CLT`) apresenta diferença `<= R$ 0,05`.
