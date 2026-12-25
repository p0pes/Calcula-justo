# Especificação Canônica de Regras de Cálculo — **Calcula-justo**

> **Status:** Fonte Única da Verdade (*Single Source of Truth*) para todas as fórmulas matemáticas, tabelas tributárias, critérios de anualização e arredondamentos do portal **Calcula-justo**.
> **Ano-Calendário de Referência:** **2026** (vigência a partir de 01/01/2026).
> **Regra de Governança:** Nenhum motor em `src/lib/calculators/**`, tabela em `src/config/tax-tables.ts` ou texto explicativo de cálculo nas páginas pode divergir deste documento. Qualquer alteração legislativa ou nova calculadora deve atualizar **este documento primeiro**, depois `tax-tables.ts`, `engine.ts` e `engine.test.ts`.

---

## 1. Princípios Gerais e Convenções Matemáticas

1. **Pureza e Determinismo:** Todo cálculo deve residir em funções TypeScript puras, sem efeitos colaterais, sem dependência de relógio do sistema, DOM ou rede.
2. **Proibição de Números Mágicos:** Nenhuma alíquota, teto, faixa, dedução por dependente ou piso salarial pode ser escrito diretamente (*hardcoded*) nos motores (`engine.ts`) ou componentes React. Tudo deve vir de `src/config/tax-tables.ts`.
3. **Arredondamento Monetário (`roundCurrency`):**
   * Valores intermediários de soma anual mantêm precisão IEEE-754 de ponto flutuante e cada rubrica fiscal individual (INSS mensal, IRRF mensal, DAS mensal, FGTS mensal) é arredondada para **2 casas decimais** com `sign * Math.round(Math.abs(valor) * 100 + 1e-9) / 100` (compensando erro de representação binária IEEE-754 em metades exatas como `1621 * 0,075 = 121,575 → 121,58`).
   * Nenhum imposto ou desconto pode resultar em valor negativo (`Math.max(0, valor)`).
4. **Convenção de Ano Comercial Trabalhista (360 dias / 12 meses):**
   * Para comparação justa entre regimes, utiliza-se a base anual de **12 meses comerciais de 30 dias (360 dias/ano)**.
   * Assim, `30 dias` de férias/descanso equivalem exatamente a `1/12` do ano (`11,0 meses` trabalhados), `15 dias` equivalem a `11,5 meses` e `0 dias` equivalem a `12,0 meses`.

---

## 2. Tabelas Tributárias e Parâmetros Oficiais Vigentes (2026)

### 2.1. Parâmetros Previdenciários Gerais (2026)
* **Base Legal:** *Portaria Interministerial MPS/MF nº 13, de 9 de janeiro de 2026* (vigência: 01/01/2026).
* **Salário Mínimo Nacional (`SALARIO_MINIMO`):** `R$ 1.621,00`
* **Teto do Salário de Contribuição do INSS (`TETO_INSS`):** `R$ 8.475,55`

### 2.2. Tabela Progressiva do INSS — Empregado CLT (2026)
O cálculo do INSS para empregados CLT é **progressivo por fatias** (cada alíquota incide exclusivamente sobre a parcela do salário compreendida entre o piso e o teto daquela faixa):

| Faixa | Limite Inferior (`R$`) | Limite Superior (`R$`) | Alíquota | Parcela a Deduzir equivalente (`R$`) |
| :---: | :---: | :---: | :---: | :---: |
| **1ª** | `0,00` | `1.621,00` | `7,5%` | `0,00` |
| **2ª** | `1.621,01` | `2.902,84` | `9,0%` | `24,32` |
| **3ª** | `2.902,85` | `4.354,27` | `12,0%` | `111,40` |
| **4ª** | `4.354,28` | `8.475,55` | `14,0%` | `198,49` |

* **Fórmula Oficial por Fatias (preferida para gerar a memória de cálculo auditável):**
  * Base limitada ao teto: `B = min(max(0, salarioBruto), 8475.55)`
  * Para cada faixa `i` com intervalo `[min_i, max_i]` (onde `min_1 = 0`, `min_2 = 1621.00`, `min_3 = 2902.84`, `min_4 = 4354.27`):
    * `baseFaixa_i = max(0, min(B, max_i) - min_i)`
    * `contribuicaoFaixa_i = baseFaixa_i * aliquota_i`
  * `INSS_CLT = roundCurrency(soma(contribuicaoFaixa_i))`
* **Desconto Máximo no Teto (`B >= 8.475,55`):** **`R$ 988,09`** (`121,575 + 115,3656 + 174,1716 + 576,9792 = 988,0914 → R$ 988,09`).

### 2.3. INSS sobre Pró-Labore — Sócio no Simples Nacional (2026)
* **Base Legal:** *Lei nº 8.212/1991, art. 21* c/c *Portaria Interministerial MPS/MF nº 13/2026*.
* Diferente da CLT, o contribuinte individual (sócio com pró-labore em empresas do Simples Nacional — Anexos I, II, III e V) recolhe **alíquota linear (não progressiva) de `11%`**, respeitando o piso de 1 salário mínimo (quando há retirada) e o teto previdenciário:
  * `baseProLabore = min(max(0, proLabore), 8475.55)`
  * `INSS_PRO_LABORE = roundCurrency(baseProLabore * 0.11)`
* **Piso sobre 1 Salário Mínimo (`R$ 1.621,00`):** **`R$ 178,31`**
* **Desconto Máximo no Teto (`>= R$ 8.475,55`):** **`R$ 932,31`**
* **Contribuição Patronal (CPP 20%):** Nos **Anexos III e V** do Simples Nacional, a CPP patronal já está embutida dentro do DAS (não há guia patronal extra de 20% sobre o pró-labore).

---

### 2.4. Imposto de Renda Retido na Fonte — IRRF Mensal (2026)
* **Base Legal:** *Lei nº 9.250/1995*, atualizada pela **Lei nº 15.270, de 26 de novembro de 2025** (vigência a partir de `01/01/2026`).
* O cálculo oficial em 2026 ocorre obrigatoriamente em **3 etapas sequenciais**:

#### Etapa A — Escolha Automática da Dedução Mais Vantajosa
A fonte pagadora compara as deduções legais com o desconto simplificado mensal e utiliza a opção que resultar no **menor imposto** para o contribuinte:
* **Dedução mensal por dependente:** `R$ 189,59`
* **Desconto Simplificado Mensal (`DESCONTO_SIMPLIFICADO_IRRF`):** `R$ 607,20`
* `deducoesLegais = inssRetido + (numeroDependentes * 189.59)`
* `deducaoAplicada = max(deducoesLegais, 607.20)`
* `baseCalculoIR = max(0, rendimentoTributavelBruto - deducaoAplicada)`

#### Etapa B — Apuração pela Tabela Progressiva Mensal Tradicional

| Faixa | Base de Cálculo Mensal (`R$`) | Alíquota | Parcela a Deduzir (`R$`) |
| :---: | :--- | :---: | :---: |
| **1ª** | Até `2.428,80` | `0,0%` (Isento) | `0,00` |
| **2ª** | De `2.428,81` até `2.826,65` | `7,5%` | `182,16` |
| **3ª** | De `2.826,66` até `3.751,05` | `15,0%` | `394,16` |
| **4ª** | De `3.751,06` até `4.664,68` | `22,5%` | `675,49` |
| **5ª** | Acima de `4.664,68` | `27,5%` | `908,73` |

* `impostoTabela = max(0, (baseCalculoIR * aliquota) - parcelaADeduzir)`

#### Etapa C — Aplicação do Redutor Mensal da Lei nº 15.270/2025
O redutor é calculado em função do **Rendimento Tributável Bruto Mensal (`R`)** (antes das deduções de INSS/simplificado):

| Faixa de Rendimento Tributável Bruto (`R`) | Fórmula do Redutor (`R$`) | Efeito Prático |
| :--- | :--- | :--- |
| **Até `R$ 5.000,00`** | `min(impostoTabela, 312,89)` (zera integralmente o imposto apurado) | **IRRF Final = `R$ 0,00` (Isenção Total)** |
| **De `R$ 5.000,01` até `R$ 7.350,00`** | `max(0, 978,62 - (0,133145 * R))` | Redução gradual linear até zerar em `R$ 7.350,00` |
| **Acima de `R$ 7.350,00`** | `0,00` | Sem redução; vale `impostoTabela` integral |

* `redutorAplicado = min(impostoTabela, redutorCalculado)`
* `IRRF_FINAL = roundCurrency(max(0, impostoTabela - redutorAplicado))`

> **Observação sobre 13º Salário na CLT:** No 13º salário (tributação exclusiva na fonte), o cálculo de INSS e IRRF é feito **separadamente** do salário do mês, aplicando as mesmas regras de INSS progressivo e IRRF mensal (incluindo comparação entre deduções legais e simplificado + redutor da Lei nº 15.270/2025 sobre o valor bruto do 13º).

---

### 2.5. Tabela Exclusiva de IRRF sobre PLR Anual (2026)
* **Base Legal:** *Lei nº 10.101/2000* (tributação exclusiva na fonte sobre o total anual de PLR; **não incide INSS nem FGTS**, e não há dedução por dependentes nem desconto simplificado):

| Faixa de PLR Bruta Anual (`R$`) | Alíquota | Parcela a Deduzir (`R$`) |
| :--- | :---: | :---: |
| Até `8.214,40` | `0,0%` (Isento) | `0,00` |
| De `8.214,41` até `9.922,28` | `7,5%` | `616,08` |
| De `9.922,29` até `13.167,00` | `15,0%` | `1.360,25` |
| De `13.167,01` até `16.380,38` | `22,5%` | `2.347,78` |
| Acima de `16.380,38` | `27,5%` | `3.166,80` |

* `IRRF_PLR = roundCurrency(max(0, (plrAnualBruta * aliquota) - parcelaADeduzir))`

---

### 2.6. Microempreendedor Individual — MEI (2026)
* **Base Legal:** *Lei Complementar nº 123/2006* (nota: a LC nº 238/2026 altera limites apenas a partir de 2027; para **2026** permanece o limite de R\$ 81.000,00).
* **Teto Anual de Faturamento (`MEI_TETO_ANUAL`):** `R$ 81.000,00` (média de `R$ 6.750,00/mês` em 12 meses).
* **Composição do DAS-MEI Mensal em 2026** (`5%` do salário mínimo `R$ 1.621,00` = `R$ 81,05` de INSS):
  * **Prestação de Serviços (padrão no comparador CLT vs. PJ):** **`R$ 86,05`** (`R$ 81,05` INSS + `R$ 5,00` ISS)
  * **Comércio e Indústria:** `R$ 82,05` (`R$ 81,05` INSS + `R$ 1,00` ICMS)
  * **Comércio e Serviços (Misto):** `R$ 87,05` (`R$ 81,05` INSS + `R$ 1,00` ICMS + `R$ 5,00` ISS)
* **Regras de Alerta Obrigatórias no Motor:**
  1. Se `faturamentoAnualEfetivo > 81000.00`: emitir alerta de **estouro do teto do MEI** recomendando simulação no Simples Nacional.
  2. Sempre que o regime MEI estiver ativo: emitir aviso informativo lembrando que **atividades intelectuais, científicas, consultoria, programação/TI, engenharia, design e marketing estratégico são vedadas no MEI** e exigem Microempresa (Simples Nacional).

---

### 2.7. Simples Nacional — Anexos III e V e Fator R (2026)
* **Base Legal:** *Lei Complementar nº 123/2006* (Anexos III e V).
* **Limite Anual do Simples Nacional:** `R$ 4.800.000,00` (com alerta de sublimite estadual de ISS/ICMS acima de `R$ 3.600.000,00` anuais).
* **Receita Bruta Acumulada em 12 Meses (`RBT12`):** Na simulação em regime estacionário, projeta-se `RBT12 = faturamentoAnualEfetivo` (receita bruta efetivamente faturada no ciclo de 12 meses).
* **Fórmula da Alíquota Efetiva do Simples Nacional:**
  * Para `RBT12 <= 180.000,00` (1ª faixa): `aliquotaEfetiva = aliquotaNominal_1` (`6,00%` no Anexo III; `15,50%` no Anexo V).
  * Para demais faixas: `aliquotaEfetiva = ((RBT12 * aliquotaNominal) - parcelaADeduzir) / RBT12`.

#### Tabela do Anexo III (Serviços gerais ou atividades intelectuais com **Fator R ≥ 28%**)

| Faixa | `RBT12` (`R$`) | Alíquota Nominal | Parcela a Deduzir (`R$`) |
| :---: | :--- | :---: | :---: |
| **1ª** | Até `180.000,00` | `6,00%` | `0,00` |
| **2ª** | De `180.000,01` a `360.000,00` | `11,20%` | `9.360,00` |
| **3ª** | De `360.000,01` a `720.000,00` | `13,50%` | `17.640,00` |
| **4ª** | De `720.000,01` a `1.800.000,00` | `16,00%` | `35.640,00` |
| **5ª** | De `1.800.000,01` a `3.600.000,00` | `21,00%` | `125.640,00` |
| **6ª** | De `3.600.000,01` a `4.800.000,00` | `33,00%` | `648.000,00` |

#### Tabela do Anexo V (Serviços intelectuais/TI/consultoria com **Fator R < 28%**)

| Faixa | `RBT12` (`R$`) | Alíquota Nominal | Parcela a Deduzir (`R$`) |
| :---: | :--- | :---: | :---: |
| **1ª** | Até `180.000,00` | `15,50%` | `0,00` |
| **2ª** | De `180.000,01` a `360.000,00` | `18,00%` | `4.500,00` |
| **3ª** | De `360.000,01` a `720.000,00` | `19,50%` | `9.900,00` |
| **4ª** | De `720.000,01` a `1.800.000,00` | `20,50%` | `17.100,00` |
| **5ª** | De `1.800.000,01` a `3.600.000,00` | `23,00%` | `62.100,00` |
| **6ª** | De `3.600.000,01` a `4.800.000,00` | `30,50%` | `540.000,00` |

#### Regra do Fator R (28%) e Pró-Labore
* **No modo `simples_fator_r` (Anexo III via Fator R ≥ 28%):**
  * A folha anual (pró-labore) deve corresponder a **28% da receita bruta**, respeitando o piso de 1 salário mínimo mensal sempre que houver faturamento:
    * `proLaboreMensal = faturamentoMedioMensal > 0 ? min(faturamentoMedioMensal, max(SALARIO_MINIMO, roundCurrency(faturamentoMedioMensal * 0.28))) : 0`
  * Incide sobre `proLaboreMensal`:
    * `INSS_PRO_LABORE` (`11%` até o teto de `R$ 8.475,55`);
    * `IRRF_PRO_LABORE` (mesma regra oficial da Seção 2.4, incluindo desconto simplificado de `R$ 607,20` vs. deduções legais com dependentes + Redutor da Lei nº 15.270/2025).
* **No modo `simples_anexo_v` (Anexo V sem Fator R):**
  * Considera pró-labore mínimo legal de `1 salário mínimo` (`R$ 1.621,00`, limitado ao faturamento caso este seja menor), com `INSS` de `11%` (`R$ 178,31`) e `IRRF = R$ 0,00`.
* **No modo `personalizado`:**
  * Aplica `aliquotaPersonalizada` (`%`) diretamente sobre o faturamento para apurar os tributos da empresa + pró-labore mínimo de `1 salário mínimo` (com INSS de `11%`) — permitindo simular Lucro Presumido ou orientação específica de contador.

#### Alerta de Alta Renda na Distribuição de Lucros (> R\$ 50.000,00/mês)
* **Base Legal:** *Art. 6º-A da Lei nº 9.250/1995 (incluído pela Lei nº 15.270/2025)* vs. *Art. 14 da LC nº 123/2006*.
* Quando o lucro líquido contábil distribuível ao sócio ultrapassar **`R$ 50.000,00/mês`**, o motor deve emitir um **alerta tributário explícito** informando o valor estimado da retenção de `10%` sobre o total dos dividendos segundo o entendimento da Receita Federal e mencionando a controvérsia jurídica frente à Lei Complementar nº 123/2006 no Simples Nacional.

---

## 3. Fórmulas de Anualização e Comparação Justa (CLT vs. PJ)

Para não enganar o trabalhador comparando apenas o "líquido que cai no mês comum", o **Calcula-justo** calcula duas métricas complementares e usa a **Renda Líquida Real Mensalizada (base anual dividida por 12)** como critério oficial do Veredito.

### 3.1. Decomposição Completa do Lado CLT
Dado `S = salarioBrutoMensal`, `B_livres = beneficiosMensaisLivres`, `P_saude = planoSaudeEmpresa`, `PLR = plrAnualBruta`, `dep = numeroDependentes`, `incluirFgts = boolean`:

1. **Mês Comum de Trabalho (11 meses no ano, pois 1 mês é de férias remuneradas):**
   * `inssMensal = calcularInssClt(S)`
   * `irrfMensal = calcularIrrfMensal(S, inssMensal, dep)`
   * `salarioLiquidoMensalHolerite = S - inssMensal - irrfMensal` *(exibido como "Salário líquido no holerite mensal")*
2. **Mês de Férias Remuneradas (1 mês de salário + 1/3 constitucional = `S_ferias = S * (4 / 3)`):**
   * `inssFerias = calcularInssClt(S_ferias)`
   * `irrfFerias = calcularIrrfMensal(S_ferias, inssFerias, dep)`
   * `liquidoFeriasCompleto = S_ferias - inssFerias - irrfFerias`
   * *(Ganho líquido adicional das férias em relação a um mês comum = `liquidoFeriasCompleto - salarioLiquidoMensalHolerite`)*
3. **13º Salário (Tributação Exclusiva Separada):**
   * `inss13 = calcularInssClt(S)`
   * `irrf13 = calcularIrrfMensal(S, inss13, dep)`
   * `liquido13 = S - inss13 - irrf13`
4. **FGTS Anual Depositado pelo Empregador (`8%` sobre remunerações trabalhistas):**
   * Incide sobre: `11` salários mensais + `1` férias com `1/3` (`1,3333... S`) + `1` 13º salário = `13,333333... * S` no ano.
   * `fgtsMensal = roundCurrency(S * 0.08)`
   * `fgtsAnualTotal = roundCurrency((S * (12 + 1 / 3 + 1)) * 0.08)` (equivale a `13,3333...` meses de `8%`).
   * Se `incluirFgts === true`, soma-se `fgtsAnualTotal` ao pacote anual real; caso `false`, exibe-se na memória de cálculo como informativo não somado.
5. **PLR Anual Líquida:**
   * `irrfPlr = calcularIrrfPlr(PLR)`
   * `plrAnualLiquida = PLR - irrfPlr`
6. **Benefícios Anuais Isentos:**
   * `beneficiosAnuais = (B_livres + P_saude) * 12`
7. **Totais Finais CLT:**
   * `rendaAnualLiquidaRealClt = (11 * salarioLiquidoMensalHolerite) + liquidoFeriasCompleto + liquido13 + beneficiosAnuais + plrAnualLiquida + (incluirFgts ? fgtsAnualTotal : 0)`
   * `liquidoRealMensalizadoClt = roundCurrency(rendaAnualLiquidaRealClt / 12)`

---

### 3.2. Decomposição Completa do Lado PJ / MEI
Dado `F_proposto = faturamentoBrutoMensal`, `regime`, `contabilidadeMensal`, `custosPropriosMensais` (saúde/benefícios pagos do bolso), `diasDescansoAno` (`0` a `60`, padrão `30`), `dep = numeroDependentes`:

1. **Ajuste de Férias / Descanso Não Remunerado no Ano:**
   * `fatorTrabalhoAnual = (360 - clamp(diasDescansoAno, 0, 120)) / 360`
   * `mesesFaturadosNoAno = 12 * fatorTrabalhoAnual` *(ex.: 30 dias → 11,0 meses faturados)*
   * `faturamentoAnualEfetivo = roundCurrency(F_proposto * mesesFaturadosNoAno)`
   * `faturamentoMedioMensal = roundCurrency(faturamentoAnualEfetivo / 12)`
2. **Tributos da Empresa e do Sócio (calculados na média mensal anualizada):**
   * **Se `mei`:**
     * `dasMensal = faturamentoMedioMensal > 0 ? DAS_MEI_SERVICOS : 0` (cobrindo os 12 meses de manutenção do CNPJ ativo)
     * `proLaboreMensal = 0`, `inssSocioMensal = 0` (já incluso no DAS-MEI de 5% do SM), `irrfSocioMensal = 0`.
   * **Se `simples_fator_r`:**
     * `aliquotaEfetiva = calcularAliquotaEfetivaSimples(faturamentoAnualEfetivo, ANEXO_III)`
     * `dasMensal = roundCurrency(faturamentoMedioMensal * aliquotaEfetiva)`
     * `proLaboreMensal = min(faturamentoMedioMensal, max(SALARIO_MINIMO, roundCurrency(faturamentoMedioMensal * 0.28)))` (se `faturamentoMedioMensal > 0`)
     * `inssSocioMensal = calcularInssProLabore(proLaboreMensal)`
     * `irrfSocioMensal = calcularIrrfMensal(proLaboreMensal, inssSocioMensal, dep)`
   * **Se `simples_anexo_v`:**
     * `aliquotaEfetiva = calcularAliquotaEfetivaSimples(faturamentoAnualEfetivo, ANEXO_V)`
     * `dasMensal = roundCurrency(faturamentoMedioMensal * aliquotaEfetiva)`
     * `proLaboreMensal = min(faturamentoMedioMensal, SALARIO_MINIMO)` (se `faturamentoMedioMensal > 0`)
     * `inssSocioMensal = calcularInssProLabore(proLaboreMensal)`
     * `irrfSocioMensal = calcularIrrfMensal(proLaboreMensal, inssSocioMensal, dep)`
   * **Se `personalizado`:**
     * `aliquotaEfetiva = clamp(aliquotaPersonalizadaPercent, 0, 100) / 100`
     * `dasMensal = roundCurrency(faturamentoMedioMensal * aliquotaEfetiva)`
     * `proLaboreMensal = min(faturamentoMedioMensal, SALARIO_MINIMO)` (se `faturamentoMedioMensal > 0`)
     * `inssSocioMensal = calcularInssProLabore(proLaboreMensal)`
     * `irrfSocioMensal = calcularIrrfMensal(proLaboreMensal, inssSocioMensal, dep)`
3. **Custos Operacionais e Pessoais Fixos (pagos nos 12 meses do ano, inclusive nas férias):**
   * `custosFixosMensais = contabilidadeMensal + custosPropriosMensais`
   * `custosFixosAnuais = custosFixosMensais * 12`
4. **Totais Finais PJ:**
   * `impostosTotaisMensaisPj = roundCurrency(dasMensal + inssSocioMensal + irrfSocioMensal)`
   * `impostosTotaisAnuaisPj = roundCurrency(impostosTotaisMensaisPj * 12)`
   * `rendaAnualLiquidaRealPj = faturamentoAnualEfetivo - impostosTotaisAnuaisPj - custosFixosAnuais`
   * `liquidoRealMensalizadoPj = roundCurrency(rendaAnualLiquidaRealPj / 12)`

---

### 3.3. Veredito e Modo Reverso (Equivalência Exata)
* **Veredito (`winner`):**
  * `diferencaMensal = roundCurrency(liquidoRealMensalizadoPj - liquidoRealMensalizadoClt)`
  * `diferencaAnual = roundCurrency(rendaAnualLiquidaRealPj - rendaAnualLiquidaRealClt)`
  * Se `abs(diferencaMensal) < 1.00`: empate técnico (`'tie'`); se `diferencaMensal > 0`: `'pj'`; caso contrário: `'clt'`.
* **Algoritmo do Modo Reverso (`solveEquivalentPjForClt` e `solveEquivalentCltForPj`):**
  * Deve utilizar **Busca Binária (Bisseção)** chamando diretamente `calculateClt` e `calculatePj` (64 iterações no intervalo `[0, limiteSuperiorDinamico]`).
  * **Garantia de Consistência:** Ao pegar o valor bruto equivalente encontrado pelo Modo Reverso e colocá-lo no Modo Comparar com os mesmos parâmetros, a diferença entre `liquidoRealMensalizadoClt` e `liquidoRealMensalizadoPj` deve ser **menor ou igual a `R$ 0,05`**.

---

## 4. Regras de Cálculo das Próximas Calculadoras do Portal (Fase 2)

Todas as calculadoras abaixo **devem reutilizar** as funções puras oficiais de `INSS CLT`, `INSS Pró-Labore (11%)`, `IRRF Mensal 2026` (incluindo Desconto Simplificado e Redutor da Lei nº 15.270/2025) e `Alíquota Efetiva do Simples Nacional` definidas nas Seções 2 e 3.

---

### 4.1. Calculadora de Salário Líquido CLT (`/salario-liquido`)
* **Base Legal:** *CLT*, *Portaria Interministerial MPS/MF nº 13/2026* e *Lei nº 15.270/2025*.
* **Entradas:** `salarioBruto`, `dependentes`, `pensaoAlimenticiaJudicial`, `valeTransporteAtivo` (`boolean`) + `gastoMensalTransporte`, `outrosDescontos` (plano de saúde, empréstimo consignado, sindicato etc.).
* **Fórmulas:**
  1. `inss = calcularInssClt(salarioBruto)`
  2. **IRRF com Pensão Alimentícia Judicial:**
     * Na **Etapa A (Deduções Legais)** do IRRF, soma-se também a pensão alimentícia judicial:
       `deducoesLegais = inss + (dependentes * 189.59) + pensaoAlimenticiaJudicial`
     * Compara-se `max(deducoesLegais, DESCONTO_SIMPLIFICADO_IRRF [607.20])` e aplicam-se normalmente a Tabela Progressiva Mensal e o Redutor da Lei nº 15.270/2025 sobre `salarioBruto`.
  3. **Vale-Transporte (Lei nº 7.418/1985):**
     * Se ativo: `descontoVt = roundCurrency(min(salarioBruto * 0.06, gastoMensalTransporte))` (se o usuário não informar o gasto real, assume-se o teto legal de `6%` do salário bruto).
  4. **Salário Líquido Final:**
     * `salarioLiquido = roundCurrency(max(0, salarioBruto - inss - irrf - descontoVt - pensaoAlimenticiaJudicial - outrosDescontos))`
  5. **Informativo (não descontado):** `fgtsMensal = roundCurrency(salarioBruto * 0.08)`.

---

### 4.2. Calculadora de Férias Líquidas e Abono Pecuniário (`/ferias-clt`)
* **Base Legal:** *CLT, arts. 129 a 145*, *CF/88 art. 7º XVII*, *Lei nº 8.212/1991 art. 28 §9º "e"* e *Súmula 386/STJ* (isenção de INSS e IRRF sobre abono pecuniário).
* **Entradas:** `salarioBruto`, `mediaAdicionais` (horas extras/comissões), `diasGozados` (`10` a `30`, padrão `30`), `venderUmTerco` (`boolean`, converte até `10` dias em abono pecuniário quando `diasGozados <= 20`), `adiantarPrimeiraParcela13` (`boolean`), `dependentes`.
* **Fórmulas:**
  1. `baseMensal = salarioBruto + mediaAdicionais`
  2. **Férias Gozadas (Verba Salarial — incide INSS e IRRF):**
     * `valorFeriasGozadas = roundCurrency((baseMensal / 30) * diasGozados)`
     * `adicionalUmTercoFerias = roundCurrency(valorFeriasGozadas / 3)`
     * `brutoTributavelFerias = roundCurrency(valorFeriasGozadas + adicionalUmTercoFerias)`
     * `inssFerias = calcularInssClt(brutoTributavelFerias)`
     * `irrfFerias = calcularIrrfMensal(brutoTributavelFerias, inssFerias, dependentes)` *(tributado separadamente do salário mensal)*
  3. **Abono Pecuniário — Venda de até 1/3 (Verba Indenizatória — ISENTA de INSS, IRRF e FGTS):**
     * `diasVendidos = venderUmTerco ? min(10, 30 - diasGozados) : 0` *(padrão clássico: 20 dias gozados + 10 dias vendidos)*
     * `valorAbono = roundCurrency((baseMensal / 30) * diasVendidos)`
     * `adicionalUmTercoAbono = roundCurrency(valorAbono / 3)`
     * `totalAbonoIsento = roundCurrency(valorAbono + adicionalUmTercoAbono)`
  4. **Adiantamento da 1ª Parcela do 13º (opcional — sem desconto de INSS/IRRF no adiantamento):**
     * `adiantamento13 = adiantarPrimeiraParcela13 ? roundCurrency(baseMensal * 0.5) : 0`
  5. **Total Líquido a Receber nas Férias:**
     * `liquidoFerias = roundCurrency(brutoTributavelFerias - inssFerias - irrfFerias + totalAbonoIsento + adiantamento13)`

---

### 4.3. Calculadora de Fator R e Pró-Labore Ideal (`/fator-r-simples`)
* **Base Legal:** *Lei Complementar nº 123/2006, art. 18, §§ 5º-J, 5º-K e 5º-M*.
* **Fórmula Oficial do Fator R:**
  * `fatorR = FS12 / RBT12` (Folha de Salários + Pró-Labore + FGTS/CPP dos últimos 12 meses dividido pela Receita Bruta dos últimos 12 meses).
  * Se `fatorR >= 0.28` → enquadramento no **Anexo III**; se `fatorR < 0.28` → enquadramento no **Anexo V**.
* **Modos de Cálculo:**
  1. **Modo Mensal (Regime Estacionário):**
     * Recebe `faturamentoMensal`, `folhaFuncionariosMensal` (padrão `0`) e `dependentes`.
     * `rbt12 = faturamentoMensal * 12`.
     * **Cenário A — Sem Fator R (Anexo V):**
       * `dasAnexoV = roundCurrency(faturamentoMensal * calcularAliquotaEfetivaSimples(rbt12, SIMPLES_ANEXO_V_2026))`
       * `proLaboreMinimo = min(faturamentoMensal, SALARIO_MINIMO_2026)`
       * `inssA = calcularInssProLabore(proLaboreMinimo)`, `irrfA = calcularIrrfMensal(proLaboreMinimo, inssA, dependentes)`
       * `cargaTotalA = roundCurrency(dasAnexoV + inssA + irrfA)`
     * **Cenário B — Com Fator R ≥ 28% (Anexo III):**
       * `proLaboreIdeal = min(faturamentoMensal, max(SALARIO_MINIMO_2026, roundCurrency(faturamentoMensal * 0.28 - folhaFuncionariosMensal)))`
       * `dasAnexoIII = roundCurrency(faturamentoMensal * calcularAliquotaEfetivaSimples(rbt12, SIMPLES_ANEXO_III_2026))`
       * `inssB = calcularInssProLabore(proLaboreIdeal)`, `irrfB = calcularIrrfMensal(proLaboreIdeal, inssB, dependentes)`
       * `cargaTotalB = roundCurrency(dasAnexoIII + inssB + irrfB)`
     * **Economia Mensal / Anual:** `economiaMensal = roundCurrency(cargaTotalA - cargaTotalB)` e `economiaAnual = roundCurrency(economiaMensal * 12)`. *(Se `economiaMensal < 0` em faixas altíssimas onde o IRRF do pró-labore supera o ganho do DAS, o veredito deve sinalizar transparência total recomendando o Anexo V).*
  2. **Modo Ajuste do 12º Mês (Histórico Real — Acordeão Avançado):**
     * Recebe `rbt11` (soma dos 11 meses anteriores), `fs11` (folha dos 11 meses anteriores) e `faturamentoMesAtual`.
     * `proLaboreNecessarioMesAtual = roundCurrency(max(0, 0.28 * (rbt11 + faturamentoMesAtual) - fs11))`.

---

### 4.4. Simulador de Rescisão Trabalhista CLT (`/rescisao-clt`)
* **Base Legal:** *CLT (arts. 477, 484-A, 487)*, *Lei nº 12.506/2011* (aviso prévio proporcional), *Lei nº 8.036/1990* (FGTS e multa rescisória) e *Lei nº 15.270/2025* (IRRF 2026).
* **Entradas:** `salarioBruto`, `dataAdmissao`, `dataDemissao`, `motivoRescisao` (`'sem_justa_causa' | 'pedido_demissao' | 'acordo_mutuo' | 'justa_causa'`), `tipoAvisoPrevio` (`'indenizado' | 'trabalhado' | 'dispensado'`), `possuiFeriasVencidas` (`boolean`), `saldoFgtsAtual`, `dependentes`.
* **Regras de Tempo de Serviço e Aviso Prévio:**
  1. **Aviso Prévio Proporcional (Lei nº 12.506/2011):**
     * `diasAvisoPrevio = 30 + min(60, anosCompletosDeEmpresa * 3)` (mínimo `30`, máximo `90` dias).
     * Na **demissão sem justa causa** com aviso indenizado: paga `100%` dos `diasAvisoPrevio` (`(salarioBruto / 30) * diasAvisoPrevio`) e projeta esses dias na data final para contagem de avos de 13º e férias proporcionais.
     * No **acordo mútuo (Art. 484-A CLT)** com aviso indenizado: paga **50%** do aviso prévio indenizado (`0.5 * (salarioBruto / 30) * diasAvisoPrevio`).
     * No **pedido de demissão** sem cumprimento de aviso (não dispensado): empregador pode descontar até 30 dias (`salarioBruto`).
  2. **Regra dos 15 Dias (Avos de 13º e Férias Proporcionais):**
     * Fração igual ou superior a **15 dias** trabalhados no mês (ou no período aquisitivo) conta como **1/12 avos** completos; inferior a 15 dias é desprezada.
* **Matriz de Direitos por Motivo de Rescisão:**

| Verba Rescisória | Sem Justa Causa | Pedido de Demissão | Acordo Mútuo (Art. 484-A) | Justa Causa | Incidência INSS / IRRF |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Saldo de salário** (`diasTrabalhadosMes / 30 * S`) | Sim | Sim | Sim | Sim | **Tributável** (INSS + IRRF) |
| **Aviso prévio indenizado** | 100% (até 90d) | Não (ou desc. 30d) | 50% (até 90d) | Não | **Isento** (Indenizatório) |
| **13º salário proporcional** (`avos13 / 12 * S`) | Sim | Sim | Sim | Não | **Tributável** (Separado/Exclusivo) |
| **Férias vencidas + 1/3** (se houver) | Sim | Sim | Sim | Sim | **Isento** (Indenizatório) |
| **Férias proporcionais + 1/3** (`avosFerias / 12 * S * 4/3`) | Sim | Sim | Sim | Não | **Isento** (Indenizatório) |
| **Multa do FGTS** (sobre saldo + FGTS da rescisão) | **40%** | 0% | **20%** | 0% | **Isento** (Indenizatório) |
| **Saque do FGTS** | 100% | Não | Até 80% | Não | — |

* **Separação Obrigatória de Tributos na Rescisão:**
  * `inssSaldo = calcularInssClt(saldoSalario)` e `irrfSaldo = calcularIrrfMensal(saldoSalario, inssSaldo, dependentes)`.
  * `inss13 = calcularInssClt(decimoTerceiroProporcional)` e `irrf13 = calcularIrrfMensal(decimoTerceiroProporcional, inss13, dependentes)` *(tributação exclusiva separada — nunca somar saldo de salário com 13º na mesma base de INSS ou IRRF!)*.
  * **Nenhuma retenção de INSS ou IRRF** sobre férias indenizadas + 1/3, aviso prévio indenizado ou multa do FGTS.
  * **FGTS sobre verbas rescisórias (`8%`):** incide sobre `saldoSalario`, `decimoTerceiroProporcional` e `avisoPrevioIndenizado` (Súmula 305/TST) — somado ao `saldoFgtsAtual` para compor a base da multa de `40%` (ou `20%`).

---

### 4.5. Calculadora de 13º Salário Líquido (`/decimo-terceiro`)
* **Base Legal:** *Lei nº 4.090/1962*, *Lei nº 4.749/1965*, *Portaria Interministerial MPS/MF nº 13/2026* e *Lei nº 15.270/2025*.
* **Entradas:** `salarioBruto`, `mediaAdicionais` (horas extras/comissões), `mesesTrabalhados` (`1` a `12` avos com `>= 15` dias no mês), `dependentes`, `pensaoAlimenticiaJudicial`.
* **Fórmulas:**
  1. `remuneracaoBase = roundCurrency(salarioBruto + mediaAdicionais)`
  2. `decimoTerceiroBruto = roundCurrency((remuneracaoBase / 12) * clamp(mesesTrabalhados, 1, 12))`
  3. **1ª Parcela (paga entre fevereiro e 30 de novembro — sem retenção tributária):**
     * `primeiraParcela = roundCurrency(decimoTerceiroBruto * 0.5)`
  4. **Tributação Exclusiva na Fonte (incide integralmente no fechamento da 2ª parcela, até 20 de dezembro):**
     * `inss13 = calcularInssClt(decimoTerceiroBruto)`
     * `irrf13 = calcularIrrfMensal(decimoTerceiroBruto, inss13, dependentes, pensaoAlimenticiaJudicial)` *(inclui comparação entre desconto simplificado de R\$ 607,20 e deduções legais + redutor da Lei nº 15.270/2025 sobre `decimoTerceiroBruto`)*
  5. **2ª Parcela Líquida e Total Anual:**
     * `segundaParcela = roundCurrency(max(0, decimoTerceiroBruto - primeiraParcela - inss13 - irrf13 - pensaoAlimenticiaJudicial))`
     * `totalLiquido13 = roundCurrency(primeiraParcela + segundaParcela)`
     * **Informativo FGTS (`8%`):** `fgtsTotal13 = roundCurrency(decimoTerceiroBruto * 0.08)` (`4%` na 1ª parcela e `4%` na 2ª parcela, depositados pela empresa).

---

### 4.6. Calculadora de Seguro-Desemprego 2026 (`/seguro-desemprego`)
* **Base Legal:** *Lei nº 7.998/1990*, *Lei nº 13.134/2015*, *Lei nº 8.541/1992 art. 48* (isenção de IRRF) e *Tabela Oficial MTE / CODEFAT vigente a partir de 11/01/2026* (reajuste INPC de 3,90%).
* **Entradas:** `salarioMes1`, `salarioMes2`, `salarioMes3` (últimos 3 salários anteriores à dispensa sem justa causa — ou salário médio único preenchido automaticamente nos 3 meses), `mesesTrabalhadosUltimos36` (`1` a `36+`), `numeroSolicitacao` (`1` = 1ª vez, `2` = 2ª vez, `3` = 3ª vez ou mais).
* **Fórmulas do Valor da Parcela (Tabela Oficial 2026):**
  1. **Média Salarial Trimestral:** Considera a média aritmética dos salários informados (`> 0`); se apenas 1 ou 2 meses forem informados (ou todos iguais), divide pela quantidade de meses preenchidos (padrão 3).
  2. **Apuração por Faixa (`M = salarioMedio`):**
     * **Até `R$ 2.222,17`:** `valorCalculado = M * 0.8`
     * **De `R$ 2.222,18` até `R$ 3.703,99`:** `valorCalculado = 1777.74 + ((M - 2222.17) * 0.5)`
     * **Acima de `R$ 3.703,99`:** `valorCalculado = 2518.65` (Teto fixo 2026)
  3. **Garantia do Piso Nacional (`SALARIO_MINIMO_2026 = R$ 1.621,00`):**
     * Se `M > 0`: `valorParcela = roundCurrency(min(2518.65, max(1621.00, valorCalculado)))`.
* **Quantidade de Parcelas (Lei nº 13.134/2015):**
  * **1ª Solicitação** (exige mínimo de `12` meses trabalhados):
    * `< 12 meses` → `0 parcelas` (inelegível por carência);
    * `12 a 23 meses` → `4 parcelas`;
    * `>= 24 meses` → `5 parcelas`.
  * **2ª Solicitação** (exige mínimo de `9` meses trabalhados):
    * `< 9 meses` → `0 parcelas` (inelegível por carência);
    * `9 a 11 meses` → `3 parcelas`;
    * `12 a 23 meses` → `4 parcelas`;
    * `>= 24 meses` → `5 parcelas`.
  * **3ª Solicitação ou mais** (exige mínimo de `6` meses trabalhados):
    * `< 6 meses` → `0 parcelas` (inelegível por carência);
    * `6 a 11 meses` → `3 parcelas`;
    * `12 a 23 meses` → `4 parcelas`;
    * `>= 24 meses` → `5 parcelas`.
  * `totalBeneficio = roundCurrency(valorParcela * quantidadeParcelas)` *(100% isento de IRRF)*.

---

## 5. Regras Gerais para Implementação e Testes das Novas Calculadoras

Ao implementar qualquer calculadora da Fase 2 (`salario-liquido`, `ferias-clt`, `fator-r-simples`, `rescisao-clt`):
1. Extrair as funções puras compartilhadas de `INSS`, `IRRF 2026` e `Simples Nacional` para um módulo central (ex.: `src/lib/tax/br-2026.ts`) reutilizado por todos os motores — nunca duplicar lógica de faixas.
2. Cobrir obrigatoriamente em testes unitários (`*.test.ts`):
   * Piso salarial (1 salário mínimo `R$ 1.621,00`);
   * Fronteiras exatas de mudança de faixa do INSS e teto (`R$ 8.475,55` → `R$ 988,09` CLT / `R$ 932,31` pró-labore);
   * Fronteiras do IRRF 2026: salário até `R$ 5.000,00` (IRRF zero), transição em `R$ 6.000,00` (redutor parcial) e acima de `R$ 7.350,00` (tabela cheia);
   * Isenção total de INSS e IRRF sobre abono pecuniário de férias e verbas indenizatórias da rescisão;
   * Tributação exclusiva separada entre saldo de salário e 13º proporcional na rescisão;
   * Transição do Fator R (Anexo V → Anexo III em 28%) e das faixas do Simples Nacional (`RBT12 > R$ 180.000,00`).
