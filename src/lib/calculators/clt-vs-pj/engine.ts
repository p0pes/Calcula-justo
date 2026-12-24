import {
  CLT_VACATION_BONUS_FRACTION,
  COMMERCIAL_YEAR_DAYS,
  FATOR_R_THRESHOLD,
  FGTS_RATE,
  HIGH_DIVIDEND_ALERT_2026,
  INSS_CLT_BRACKETS_2026,
  INSS_PRO_LABORE_SIMPLES_RATE,
  IRRF_MONTHLY_PARAMS_2026,
  IRRF_PLR_BRACKETS_2026,
  MEI_PARAMS_2026,
  MONTHS_PER_YEAR,
  SALARIO_MINIMO_2026,
  SIMPLES_ANEXO_III_2026,
  SIMPLES_ANEXO_V_2026,
  SIMPLES_LIMITS_2026,
  TETO_INSS_2026,
  type SimplesBracket,
} from '@/config/tax-tables';
import type {
  CltCalculationResult,
  CltInputs,
  ComparisonInputs,
  ComparisonResult,
  ComparisonWinner,
  InssSliceDetail,
  IrrfCalculationDetail,
  PjCalculationResult,
  PjInputs,
  TaxAlert,
} from './types';

const TIE_THRESHOLD_BRL = 1.0;
const BINARY_SEARCH_ITERATIONS = 64;

/**
 * Arredondamento monetário padrão (2 casas decimais) conforme
 * docs/ESPECIFICACAO_REGRAS_DE_CALCULO.md (Seção 1.3).
 */
export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const sign = value < 0 ? -1 : 1;
  return (sign * Math.round(Math.abs(value) * 100 + 1e-9)) / 100;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(Math.max(value, min), max);
}

function sanitizeNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

/**
 * Valores padrão realistas para inicialização da calculadora e preenchimento
 * do acordeão avançado (Entrada Progressiva).
 */
export const DEFAULT_COMPARISON_INPUTS: ComparisonInputs = {
  mode: 'compare',
  clt: {
    grossMonthly: 8000,
    monthlyTaxFreeBenefits: 800,
    companyHealthPlanValue: 500,
    annualPlrGross: 0,
    dependents: 0,
    includeFgts: true,
  },
  pj: {
    grossMonthly: 12000,
    regime: 'simples_fator_r',
    meiActivity: 'servicos',
    customTaxRatePercent: 10,
    monthlyAccountingCost: 180,
    monthlyPersonalBenefitsCost: 500,
    unpaidRestDaysPerYear: 30,
  },
};

/**
 * Calcula a contribuição previdenciária (INSS) progressiva por fatias para empregado CLT.
 * Portaria Interministerial MPS/MF nº 13/2026.
 */
export function calculateInssClt(grossSalary: number): {
  total: number;
  effectiveRate: number;
  slices: InssSliceDetail[];
} {
  const safeGross = sanitizeNonNegative(grossSalary);
  const cappedSalary = Math.min(safeGross, TETO_INSS_2026);

  let rawSum = 0;
  const slices: InssSliceDetail[] = [];

  for (const bracket of INSS_CLT_BRACKETS_2026) {
    const taxableSlice = Math.max(
      0,
      Math.min(cappedSalary, bracket.upperBound) - bracket.lowerBound,
    );
    const rawContribution = taxableSlice * bracket.rate;
    rawSum += rawContribution;

    slices.push({
      bracketNumber: bracket.bracketNumber,
      lowerBound: bracket.lowerBound,
      upperBound: bracket.upperBound,
      rate: bracket.rate,
      taxableSlice: roundCurrency(taxableSlice),
      contribution: roundCurrency(rawContribution),
    });
  }

  const total = roundCurrency(rawSum);
  const effectiveRate = safeGross > 0 ? total / safeGross : 0;

  return { total, effectiveRate, slices };
}

/**
 * Calcula o INSS do contribuinte individual (sócio com pró-labore) no Simples Nacional (Anexos III e V):
 * 11% lineares limitados ao teto previdenciário (R$ 8.475,55 -> máx. R$ 932,31 em 2026).
 */
export function calculateInssProLabore(proLabore: number): {
  total: number;
  cappedBase: number;
  rate: number;
} {
  const safeProLabore = sanitizeNonNegative(proLabore);
  const cappedBase = Math.min(safeProLabore, TETO_INSS_2026);
  const total = roundCurrency(cappedBase * INSS_PRO_LABORE_SIMPLES_RATE);

  return {
    total,
    cappedBase: roundCurrency(cappedBase),
    rate: INSS_PRO_LABORE_SIMPLES_RATE,
  };
}

/**
 * Calcula o IRRF Mensal 2026 em 3 etapas oficiais:
 * 1. Maior desconto entre Deduções Legais (INSS + dependentes) e Desconto Simplificado (R$ 607,20);
 * 2. Tabela Progressiva Mensal Tradicional;
 * 3. Redutor Mensal da Lei nº 15.270/2025 (isenção até R$ 5.000,00 brutos e transição linear até R$ 7.350,00).
 */
export function calculateIrrfMonthly(
  grossTaxable: number,
  inssDeduction: number,
  dependents = 0,
): IrrfCalculationDetail {
  const safeGross = sanitizeNonNegative(grossTaxable);
  const safeInss = sanitizeNonNegative(inssDeduction);
  const safeDependents = Math.max(0, Math.floor(dependents));

  const legalDeductions = roundCurrency(
    safeInss + safeDependents * IRRF_MONTHLY_PARAMS_2026.dependentDeduction,
  );
  const simplifiedDiscount = IRRF_MONTHLY_PARAMS_2026.simplifiedDiscount;

  const useSimplified = simplifiedDiscount >= legalDeductions;
  const appliedDeduction = useSimplified ? simplifiedDiscount : legalDeductions;
  const deductionMethod = useSimplified ? 'simplificado' : 'legal';

  const taxBase = roundCurrency(Math.max(0, safeGross - appliedDeduction));

  const matchedBracket =
    IRRF_MONTHLY_PARAMS_2026.brackets.find((b) => taxBase <= b.upTo) ??
    IRRF_MONTHLY_PARAMS_2026.brackets[
      IRRF_MONTHLY_PARAMS_2026.brackets.length - 1
    ];

  const grossTaxBeforeReducer = roundCurrency(
    Math.max(0, taxBase * matchedBracket.rate - matchedBracket.deduction),
  );

  const {
    fullExemptionGrossLimit,
    maxFullExemptionReducer,
    phaseOutGrossLimit,
    linearIntercept,
    linearSlope,
  } = IRRF_MONTHLY_PARAMS_2026.reducer;

  let rawReducer = 0;
  if (safeGross <= fullExemptionGrossLimit) {
    // Na faixa até R$ 5.000,00 brutos, o redutor legal (até R$ 312,89) garante imposto final zero.
    rawReducer = Math.max(maxFullExemptionReducer, grossTaxBeforeReducer);
  } else if (safeGross <= phaseOutGrossLimit) {
    rawReducer = Math.max(0, linearIntercept - linearSlope * safeGross);
  } else {
    rawReducer = 0;
  }

  const law15270Reducer = roundCurrency(
    Math.min(grossTaxBeforeReducer, rawReducer),
  );
  const finalTax = roundCurrency(
    Math.max(0, grossTaxBeforeReducer - law15270Reducer),
  );
  const effectiveRate = safeGross > 0 ? finalTax / safeGross : 0;

  return {
    grossTaxable: roundCurrency(safeGross),
    legalDeductions,
    simplifiedDiscount,
    appliedDeduction,
    deductionMethod,
    taxBase,
    bracketRate: matchedBracket.rate,
    bracketDeduction: matchedBracket.deduction,
    grossTaxBeforeReducer,
    law15270Reducer,
    finalTax,
    effectiveRate,
  };
}

/**
 * Calcula o IRRF exclusivo na fonte sobre PLR anual (Lei nº 10.101/2000).
 * Isento de INSS e FGTS; não admite dedução por dependentes nem desconto simplificado.
 */
export function calculateIrrfPlr(annualGrossPlr: number): {
  tax: number;
  net: number;
  rate: number;
  deduction: number;
} {
  const safePlr = sanitizeNonNegative(annualGrossPlr);
  if (safePlr === 0) {
    return { tax: 0, net: 0, rate: 0, deduction: 0 };
  }

  const bracket =
    IRRF_PLR_BRACKETS_2026.find((b) => safePlr <= b.upTo) ??
    IRRF_PLR_BRACKETS_2026[IRRF_PLR_BRACKETS_2026.length - 1];

  const tax = roundCurrency(
    Math.max(0, safePlr * bracket.rate - bracket.deduction),
  );
  const net = roundCurrency(safePlr - tax);

  return {
    tax,
    net,
    rate: bracket.rate,
    deduction: bracket.deduction,
  };
}

/**
 * Calcula a Alíquota Efetiva do Simples Nacional a partir da RBT12 (Receita Bruta em 12 meses).
 * Fórmula LC 123/2006: ((RBT12 * Alíquota Nominal) - Parcela a Deduzir) / RBT12.
 */
export function calculateSimplesEffectiveRate(
  rbt12: number,
  table: readonly SimplesBracket[],
): {
  effectiveRate: number;
  nominalRate: number;
  deduction: number;
  bracketNumber: number;
} {
  const safeRbt12 = sanitizeNonNegative(rbt12);
  const firstBracket = table[0];

  if (safeRbt12 <= firstBracket.upToRbt12) {
    return {
      effectiveRate: firstBracket.nominalRate,
      nominalRate: firstBracket.nominalRate,
      deduction: firstBracket.deduction,
      bracketNumber: firstBracket.bracketNumber,
    };
  }

  const matchedBracket =
    table.find((b) => safeRbt12 <= b.upToRbt12) ?? table[table.length - 1];

  const effectiveRate = Math.max(
    0,
    (safeRbt12 * matchedBracket.nominalRate - matchedBracket.deduction) /
      safeRbt12,
  );

  return {
    effectiveRate,
    nominalRate: matchedBracket.nominalRate,
    deduction: matchedBracket.deduction,
    bracketNumber: matchedBracket.bracketNumber,
  };
}

/**
 * Calcula todo o pacote anual e mensalizado do regime CLT conforme Seção 3.1 da especificação.
 */
export function calculateClt(inputs: CltInputs): CltCalculationResult {
  const grossMonthly = roundCurrency(sanitizeNonNegative(inputs.grossMonthly));
  const monthlyTaxFreeBenefits = roundCurrency(
    sanitizeNonNegative(inputs.monthlyTaxFreeBenefits),
  );
  const companyHealthPlanValue = roundCurrency(
    sanitizeNonNegative(inputs.companyHealthPlanValue),
  );
  const annualPlrGross = roundCurrency(
    sanitizeNonNegative(inputs.annualPlrGross),
  );
  const dependents = Math.max(0, Math.floor(inputs.dependents || 0));
  const includeFgts = Boolean(inputs.includeFgts);

  // 1. Mês comum (11 meses no ano)
  const inssRegular = calculateInssClt(grossMonthly);
  const irrfRegular = calculateIrrfMonthly(
    grossMonthly,
    inssRegular.total,
    dependents,
  );
  const monthlyPayslipNet = roundCurrency(
    Math.max(0, grossMonthly - inssRegular.total - irrfRegular.finalTax),
  );

  // 2. Mês de férias remuneradas (1 salário + 1/3 constitucional)
  const vacationMonthGross = roundCurrency(
    grossMonthly * (1 + CLT_VACATION_BONUS_FRACTION),
  );
  const inssVacation = calculateInssClt(vacationMonthGross);
  const irrfVacation = calculateIrrfMonthly(
    vacationMonthGross,
    inssVacation.total,
    dependents,
  );
  const vacationMonthNet = roundCurrency(
    Math.max(
      0,
      vacationMonthGross - inssVacation.total - irrfVacation.finalTax,
    ),
  );
  const vacationNetBonusOverRegularMonth = roundCurrency(
    vacationMonthNet - monthlyPayslipNet,
  );

  // 3. 13º salário (tributação exclusiva separada)
  const thirteenthGross = grossMonthly;
  const inssThirteenth = calculateInssClt(thirteenthGross);
  const irrfThirteenth = calculateIrrfMonthly(
    thirteenthGross,
    inssThirteenth.total,
    dependents,
  );
  const thirteenthNet = roundCurrency(
    Math.max(
      0,
      thirteenthGross - inssThirteenth.total - irrfThirteenth.finalTax,
    ),
  );

  // 4. FGTS (8% sobre 11 meses + férias com 1/3 + 13º = 13,3333... salários)
  const monthlyFgts = roundCurrency(grossMonthly * FGTS_RATE);
  const annualFgtsBase =
    grossMonthly * (MONTHS_PER_YEAR + CLT_VACATION_BONUS_FRACTION + 1);
  const annualFgtsTotal = roundCurrency(annualFgtsBase * FGTS_RATE);

  // 5. PLR anual
  const plrResult = calculateIrrfPlr(annualPlrGross);

  // 6. Benefícios livres de impostos (12 meses)
  const monthlyBenefitsTotal = roundCurrency(
    monthlyTaxFreeBenefits + companyHealthPlanValue,
  );
  const annualBenefitsTotal = roundCurrency(
    monthlyBenefitsTotal * MONTHS_PER_YEAR,
  );

  // 7. Consolidação anual e mensalizada
  const regularMonthsCount = MONTHS_PER_YEAR - 1; // 11 meses comuns + 1 mês de férias
  const annualTaxesTotal = roundCurrency(
    regularMonthsCount * (inssRegular.total + irrfRegular.finalTax) +
      (inssVacation.total + irrfVacation.finalTax) +
      (inssThirteenth.total + irrfThirteenth.finalTax) +
      plrResult.tax,
  );

  const annualGrossPackage = roundCurrency(
    regularMonthsCount * grossMonthly +
      vacationMonthGross +
      thirteenthGross +
      annualBenefitsTotal +
      annualPlrGross +
      (includeFgts ? annualFgtsTotal : 0),
  );

  const annualNetReal = roundCurrency(
    regularMonthsCount * monthlyPayslipNet +
      vacationMonthNet +
      thirteenthNet +
      annualBenefitsTotal +
      plrResult.net +
      (includeFgts ? annualFgtsTotal : 0),
  );

  const monthlyNetReal = roundCurrency(annualNetReal / MONTHS_PER_YEAR);

  return {
    grossMonthly,
    monthlyInss: inssRegular.total,
    monthlyInssSlices: inssRegular.slices,
    monthlyIrrf: irrfRegular.finalTax,
    monthlyIrrfDetail: irrfRegular,
    monthlyPayslipNet,
    vacationMonthGross,
    vacationMonthInss: inssVacation.total,
    vacationMonthIrrf: irrfVacation.finalTax,
    vacationMonthNet,
    vacationNetBonusOverRegularMonth,
    thirteenthGross,
    thirteenthInss: inssThirteenth.total,
    thirteenthIrrf: irrfThirteenth.finalTax,
    thirteenthNet,
    monthlyFgts,
    annualFgtsTotal,
    fgtsIncludedInNet: includeFgts,
    annualPlrGross,
    annualPlrIrrf: plrResult.tax,
    annualPlrNet: plrResult.net,
    monthlyBenefitsTotal,
    annualBenefitsTotal,
    annualTaxesTotal,
    annualGrossPackage,
    annualNetReal,
    monthlyNetReal,
  };
}

/**
 * Calcula todo o pacote anual e mensalizado do regime PJ / MEI conforme Seção 3.2 da especificação.
 */
export function calculatePj(
  inputs: PjInputs,
  dependents = 0,
): PjCalculationResult {
  const proposedGrossMonthly = roundCurrency(
    sanitizeNonNegative(inputs.grossMonthly),
  );
  const unpaidRestDaysPerYear = clamp(
    Math.round(inputs.unpaidRestDaysPerYear || 0),
    0,
    120,
  );
  const monthlyAccountingCost = roundCurrency(
    sanitizeNonNegative(inputs.monthlyAccountingCost),
  );
  const monthlyPersonalBenefitsCost = roundCurrency(
    sanitizeNonNegative(inputs.monthlyPersonalBenefitsCost),
  );
  const safeDependents = Math.max(0, Math.floor(dependents || 0));

  const workFactor =
    (COMMERCIAL_YEAR_DAYS - unpaidRestDaysPerYear) / COMMERCIAL_YEAR_DAYS;
  const billedMonthsPerYear = MONTHS_PER_YEAR * workFactor;
  const annualGrossEffective = roundCurrency(
    proposedGrossMonthly * billedMonthsPerYear,
  );
  const averageMonthlyGross = roundCurrency(
    annualGrossEffective / MONTHS_PER_YEAR,
  );

  const alerts: TaxAlert[] = [];

  let companyEffectiveTaxRate = 0;
  let companyNominalTaxRate = 0;
  let simplesBracketNumber: number | null = null;
  let monthlyCompanyTax = 0;
  let monthlyProLabore = 0;
  let monthlyPartnerInss = 0;
  let monthlyPartnerIrrfDetail = calculateIrrfMonthly(0, 0, safeDependents);

  if (inputs.regime === 'mei') {
    const dasFixed =
      MEI_PARAMS_2026.dasByActivity[inputs.meiActivity] ??
      MEI_PARAMS_2026.dasByActivity.servicos;

    monthlyCompanyTax = averageMonthlyGross > 0 ? dasFixed : 0;
    companyEffectiveTaxRate =
      averageMonthlyGross > 0 ? monthlyCompanyTax / averageMonthlyGross : 0;
    companyNominalTaxRate = companyEffectiveTaxRate;

    alerts.push({
      id: 'mei-restricted-activities',
      severity: 'info',
      title: 'Atenção aos CNAEs permitidos no MEI',
      message:
        'Atividades intelectuais, tecnologia/programação, engenharia, design, marketing estratégico e consultoria não são permitidas no MEI — nesses casos, compare usando Simples Nacional (Fator R).',
    });

    if (annualGrossEffective > MEI_PARAMS_2026.annualCeiling) {
      alerts.push({
        id: 'mei-ceiling-exceeded',
        severity: 'critical',
        title: 'Faturamento acima do teto legal do MEI (R$ 81.000/ano)',
        message: `O faturamento anual projetado de R$ ${annualGrossEffective.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} ultrapassa o limite de R$ 81.000,00 do MEI em 2026, exigindo migração para Microempresa (Simples Nacional).`,
      });
    }
  } else if (inputs.regime === 'simples_fator_r') {
    const simples = calculateSimplesEffectiveRate(
      annualGrossEffective,
      SIMPLES_ANEXO_III_2026,
    );
    companyEffectiveTaxRate = simples.effectiveRate;
    companyNominalTaxRate = simples.nominalRate;
    simplesBracketNumber = simples.bracketNumber;
    monthlyCompanyTax = roundCurrency(
      averageMonthlyGross * companyEffectiveTaxRate,
    );

    if (averageMonthlyGross > 0) {
      monthlyProLabore = Math.min(
        averageMonthlyGross,
        Math.max(
          SALARIO_MINIMO_2026,
          roundCurrency(averageMonthlyGross * FATOR_R_THRESHOLD),
        ),
      );
      monthlyPartnerInss = calculateInssProLabore(monthlyProLabore).total;
      monthlyPartnerIrrfDetail = calculateIrrfMonthly(
        monthlyProLabore,
        monthlyPartnerInss,
        safeDependents,
      );
    }
  } else if (inputs.regime === 'simples_anexo_v') {
    const simples = calculateSimplesEffectiveRate(
      annualGrossEffective,
      SIMPLES_ANEXO_V_2026,
    );
    companyEffectiveTaxRate = simples.effectiveRate;
    companyNominalTaxRate = simples.nominalRate;
    simplesBracketNumber = simples.bracketNumber;
    monthlyCompanyTax = roundCurrency(
      averageMonthlyGross * companyEffectiveTaxRate,
    );

    if (averageMonthlyGross > 0) {
      monthlyProLabore = Math.min(averageMonthlyGross, SALARIO_MINIMO_2026);
      monthlyPartnerInss = calculateInssProLabore(monthlyProLabore).total;
      monthlyPartnerIrrfDetail = calculateIrrfMonthly(
        monthlyProLabore,
        monthlyPartnerInss,
        safeDependents,
      );
    }
  } else {
    // Regime personalizado
    const customRate = clamp(inputs.customTaxRatePercent || 0, 0, 100) / 100;
    companyEffectiveTaxRate = customRate;
    companyNominalTaxRate = customRate;
    monthlyCompanyTax = roundCurrency(averageMonthlyGross * customRate);

    if (averageMonthlyGross > 0) {
      monthlyProLabore = Math.min(averageMonthlyGross, SALARIO_MINIMO_2026);
      monthlyPartnerInss = calculateInssProLabore(monthlyProLabore).total;
      monthlyPartnerIrrfDetail = calculateIrrfMonthly(
        monthlyProLabore,
        monthlyPartnerInss,
        safeDependents,
      );
    }
  }

  // Alertas de sublimite e teto do Simples Nacional
  if (
    (inputs.regime === 'simples_fator_r' ||
      inputs.regime === 'simples_anexo_v') &&
    annualGrossEffective > SIMPLES_LIMITS_2026.annualCeiling
  ) {
    alerts.push({
      id: 'simples-ceiling-exceeded',
      severity: 'critical',
      title: 'Acima do teto do Simples Nacional (R$ 4,8 milhões/ano)',
      message:
        'A receita anual projetada supera o limite do Simples Nacional. Utilize o regime Personalizado para simular Lucro Presumido ou Lucro Real.',
    });
  } else if (
    (inputs.regime === 'simples_fator_r' ||
      inputs.regime === 'simples_anexo_v') &&
    annualGrossEffective > SIMPLES_LIMITS_2026.sublimitAnnual
  ) {
    alerts.push({
      id: 'simples-sublimit-warning',
      severity: 'warning',
      title: 'Acima do sublimite estadual/municipal (R$ 3,6 milhões/ano)',
      message:
        'Acima de R$ 3,6 milhões anuais, o ISS/ICMS passa a ser recolhido fora do DAS conforme regras municipais/estaduais.',
    });
  }

  const monthlyPartnerIrrf = monthlyPartnerIrrfDetail.finalTax;
  const monthlyTaxesTotal = roundCurrency(
    monthlyCompanyTax + monthlyPartnerInss + monthlyPartnerIrrf,
  );
  const annualTaxesTotal = roundCurrency(monthlyTaxesTotal * MONTHS_PER_YEAR);

  const monthlyFixedCostsTotal = roundCurrency(
    monthlyAccountingCost + monthlyPersonalBenefitsCost,
  );
  const annualFixedCostsTotal = roundCurrency(
    monthlyFixedCostsTotal * MONTHS_PER_YEAR,
  );

  // Estimativa do lucro contábil mensal distribuído ao sócio (após DAS, pró-labore bruto e contabilidade)
  const estimatedMonthlyProfitDistribution = roundCurrency(
    Math.max(
      0,
      averageMonthlyGross -
        monthlyCompanyTax -
        monthlyProLabore -
        monthlyAccountingCost,
    ),
  );

  if (
    estimatedMonthlyProfitDistribution >
    HIGH_DIVIDEND_ALERT_2026.monthlyExemptionLimit
  ) {
    const potentialDividendWithholding = roundCurrency(
      estimatedMonthlyProfitDistribution *
        HIGH_DIVIDEND_ALERT_2026.withholdingRate,
    );
    alerts.push({
      id: 'high-dividend-law-15270',
      severity: 'warning',
      title: 'Distribuição mensal de lucros acima de R$ 50.000 (Lei nº 15.270/2025)',
      message: `O lucro mensal estimado (R$ ${estimatedMonthlyProfitDistribution.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}) supera R$ 50.000,00. Pela interpretação da Receita Federal sobre a Lei nº 15.270/2025, haveria retenção de 10% sobre o total distribuído (R$ ${potentialDividendWithholding.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}/mês), ponto em disputa jurídica frente à LC nº 123/2006 no Simples Nacional. Consulte seu contador.`,
    });
  }

  const annualNetReal = roundCurrency(
    annualGrossEffective - annualTaxesTotal - annualFixedCostsTotal,
  );
  const monthlyNetReal = roundCurrency(annualNetReal / MONTHS_PER_YEAR);

  return {
    proposedGrossMonthly,
    regime: inputs.regime,
    unpaidRestDaysPerYear,
    billedMonthsPerYear,
    annualGrossEffective,
    averageMonthlyGross,
    companyEffectiveTaxRate,
    companyNominalTaxRate,
    simplesBracketNumber,
    monthlyCompanyTax,
    monthlyProLabore,
    monthlyPartnerInss,
    monthlyPartnerIrrf,
    monthlyPartnerIrrfDetail,
    monthlyTaxesTotal,
    annualTaxesTotal,
    monthlyAccountingCost,
    monthlyPersonalBenefitsCost,
    monthlyFixedCostsTotal,
    annualFixedCostsTotal,
    estimatedMonthlyProfitDistribution,
    annualNetReal,
    monthlyNetReal,
    alerts,
  };
}

/**
 * Modo Reverso (CLT -> PJ): encontra por busca binária o faturamento bruto mensal PJ
 * necessário para igualar a Renda Anual Líquida Real (e mensalizada) de um pacote CLT.
 */
export function solveEquivalentPjGrossForClt(
  targetAnnualNetRealClt: number,
  pjTemplate: Omit<PjInputs, 'grossMonthly'>,
  dependents = 0,
): number {
  if (targetAnnualNetRealClt <= 0) return 0;

  let low = 0;
  let high = Math.max(10000, (targetAnnualNetRealClt / MONTHS_PER_YEAR) * 3);

  while (
    calculatePj({ ...pjTemplate, grossMonthly: high }, dependents)
      .annualNetReal < targetAnnualNetRealClt &&
    high < 10_000_000
  ) {
    high *= 2;
  }

  for (let i = 0; i < BINARY_SEARCH_ITERATIONS; i++) {
    const mid = (low + high) / 2;
    const candidateAnnualNet = calculatePj(
      { ...pjTemplate, grossMonthly: mid },
      dependents,
    ).annualNetReal;

    if (candidateAnnualNet < targetAnnualNetRealClt) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return roundCurrency((low + high) / 2);
}

/**
 * Modo Reverso (PJ -> CLT): encontra por busca binária o salário bruto mensal CLT
 * necessário para igualar a Renda Anual Líquida Real de uma proposta PJ.
 */
export function solveEquivalentCltGrossForPj(
  targetAnnualNetRealPj: number,
  cltTemplate: Omit<CltInputs, 'grossMonthly'>,
): number {
  const zeroSalaryAnnualNet = calculateClt({
    ...cltTemplate,
    grossMonthly: 0,
  }).annualNetReal;

  if (targetAnnualNetRealPj <= zeroSalaryAnnualNet) return 0;

  let low = 0;
  let high = Math.max(10000, (targetAnnualNetRealPj / MONTHS_PER_YEAR) * 3);

  while (
    calculateClt({ ...cltTemplate, grossMonthly: high }).annualNetReal <
      targetAnnualNetRealPj &&
    high < 10_000_000
  ) {
    high *= 2;
  }

  for (let i = 0; i < BINARY_SEARCH_ITERATIONS; i++) {
    const mid = (low + high) / 2;
    const candidateAnnualNet = calculateClt({
      ...cltTemplate,
      grossMonthly: mid,
    }).annualNetReal;

    if (candidateAnnualNet < targetAnnualNetRealPj) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return roundCurrency((low + high) / 2);
}

/**
 * Função orquestradora principal do Comparador CLT vs. PJ / MEI.
 * Suporta tanto o Modo Comparar ('compare') quanto o Modo Reverso bidirecional.
 */
export function compareCltVsPj(inputs: ComparisonInputs): ComparisonResult {
  let effectiveCltInputs: CltInputs = { ...inputs.clt };
  let effectivePjInputs: PjInputs = { ...inputs.pj };

  if (inputs.mode === 'reverse_clt_to_pj') {
    const baseClt = calculateClt(effectiveCltInputs);
    const equivalentPjGross = solveEquivalentPjGrossForClt(
      baseClt.annualNetReal,
      effectivePjInputs,
      effectiveCltInputs.dependents,
    );
    effectivePjInputs = {
      ...effectivePjInputs,
      grossMonthly: equivalentPjGross,
    };
  } else if (inputs.mode === 'reverse_pj_to_clt') {
    const basePj = calculatePj(
      effectivePjInputs,
      effectiveCltInputs.dependents,
    );
    const equivalentCltGross = solveEquivalentCltGrossForPj(
      basePj.annualNetReal,
      effectiveCltInputs,
    );
    effectiveCltInputs = {
      ...effectiveCltInputs,
      grossMonthly: equivalentCltGross,
    };
  }

  const clt = calculateClt(effectiveCltInputs);
  const pj = calculatePj(effectivePjInputs, effectiveCltInputs.dependents);

  const monthlyDifferencePjMinusClt = roundCurrency(
    pj.monthlyNetReal - clt.monthlyNetReal,
  );
  const annualDifferencePjMinusClt = roundCurrency(
    pj.annualNetReal - clt.annualNetReal,
  );

  let winner: ComparisonWinner = 'tie';
  if (Math.abs(monthlyDifferencePjMinusClt) >= TIE_THRESHOLD_BRL) {
    winner = monthlyDifferencePjMinusClt > 0 ? 'pj' : 'clt';
  }

  const runnerUpNet = Math.min(clt.monthlyNetReal, pj.monthlyNetReal);
  const advantagePercentage =
    runnerUpNet > 0
      ? roundCurrency((Math.abs(monthlyDifferencePjMinusClt) / runnerUpNet) * 100)
      : 0;

  const pjToCltGrossMultiplier =
    clt.grossMonthly > 0
      ? roundCurrency(pj.proposedGrossMonthly / clt.grossMonthly)
      : 0;

  return {
    mode: inputs.mode,
    effectiveInputs: {
      mode: inputs.mode,
      clt: effectiveCltInputs,
      pj: effectivePjInputs,
    },
    clt,
    pj,
    winner,
    monthlyDifferencePjMinusClt,
    annualDifferencePjMinusClt,
    advantagePercentage,
    pjToCltGrossMultiplier,
  };
}
