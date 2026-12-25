import {
  INSS_CLT_BRACKETS_2026,
  INSS_PRO_LABORE_SIMPLES_RATE,
  IRRF_MONTHLY_PARAMS_2026,
  IRRF_PLR_BRACKETS_2026,
  TETO_INSS_2026,
  type SimplesBracket,
} from '@/config/tax-tables';
import type {
  InssSliceDetail,
  IrrfCalculationDetail,
} from '@/lib/calculators/clt-vs-pj/types';

/**
 * Arredondamento monetário padrão (2 casas decimais) conforme
 * docs/ESPECIFICACAO_REGRAS_DE_CALCULO.md (Seção 1.3).
 */
export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const sign = value < 0 ? -1 : 1;
  return (sign * Math.round(Math.abs(value) * 100 + 1e-9)) / 100;
}

export function sanitizeNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

/**
 * INSS progressivo por fatias para empregado CLT (Portaria Interministerial MPS/MF nº 13/2026).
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
 * INSS do sócio (contribuinte individual) no Simples Nacional: 11% lineares até o teto.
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
 * IRRF Mensal 2026 em 3 etapas oficiais (Lei nº 9.250/1995 + Lei nº 15.270/2025):
 * 1. Maior desconto entre Deduções Legais (INSS + dependentes + pensão judicial) e Desconto Simplificado;
 * 2. Tabela Progressiva Mensal Tradicional;
 * 3. Redutor Mensal (isenção até R$ 5.000,00 brutos e transição linear até R$ 7.350,00).
 */
export function calculateIrrfMonthly(
  grossTaxable: number,
  inssDeduction: number,
  dependents = 0,
  judicialAlimony = 0,
): IrrfCalculationDetail {
  const safeGross = sanitizeNonNegative(grossTaxable);
  const safeInss = sanitizeNonNegative(inssDeduction);
  const safeDependents = Math.max(0, Math.floor(dependents));
  const safeAlimony = sanitizeNonNegative(judicialAlimony);

  const legalDeductions = roundCurrency(
    safeInss +
      safeDependents * IRRF_MONTHLY_PARAMS_2026.dependentDeduction +
      safeAlimony,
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
 * IRRF exclusivo na fonte sobre PLR anual (Lei nº 10.101/2000).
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
 * Alíquota Efetiva do Simples Nacional a partir da RBT12 (LC nº 123/2006).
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
