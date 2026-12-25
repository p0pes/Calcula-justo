import {
  FGTS_RATE,
  MONTHS_PER_YEAR,
  VALE_TRANSPORTE_MAX_RATE,
} from '@/config/tax-tables';
import {
  calculateInssClt,
  calculateIrrfMonthly,
  roundCurrency,
  sanitizeNonNegative,
} from '@/lib/tax/br-2026';
import type { SalarioLiquidoInputs, SalarioLiquidoResult } from './types';

export const DEFAULT_SALARIO_LIQUIDO_INPUTS: SalarioLiquidoInputs = {
  grossMonthly: 5500,
  dependents: 0,
  judicialAlimony: 0,
  hasTransportVoucher: false,
  monthlyTransportCost: 0,
  otherDiscounts: 0,
};

/**
 * Calcula o Salário Líquido CLT 2026 conforme Seção 4.1 de
 * docs/ESPECIFICACAO_REGRAS_DE_CALCULO.md.
 */
export function calculateSalarioLiquido(
  inputs: SalarioLiquidoInputs,
): SalarioLiquidoResult {
  const grossMonthly = roundCurrency(sanitizeNonNegative(inputs.grossMonthly));
  const dependents = Math.max(0, Math.floor(inputs.dependents || 0));
  const judicialAlimony = roundCurrency(
    sanitizeNonNegative(inputs.judicialAlimony),
  );
  const otherDiscounts = roundCurrency(
    sanitizeNonNegative(inputs.otherDiscounts),
  );
  const monthlyTransportCost = roundCurrency(
    sanitizeNonNegative(inputs.monthlyTransportCost),
  );

  // 1. INSS progressivo 2026
  const inssCalc = calculateInssClt(grossMonthly);

  // 2. IRRF 2026 (deduções legais com pensão judicial vs desconto simplificado + redutor Lei 15.270/2025)
  const irrfDetail = calculateIrrfMonthly(
    grossMonthly,
    inssCalc.total,
    dependents,
    judicialAlimony,
  );

  // 3. Vale-Transporte (Lei nº 7.418/1985 — limitado a 6% do salário bruto)
  let transportVoucherDiscount = 0;
  if (inputs.hasTransportVoucher && grossMonthly > 0) {
    const legalCap = roundCurrency(grossMonthly * VALE_TRANSPORTE_MAX_RATE);
    transportVoucherDiscount =
      monthlyTransportCost > 0
        ? roundCurrency(Math.min(legalCap, monthlyTransportCost))
        : legalCap;
  }

  // 4. Consolidação final do holerite
  const totalDiscounts = roundCurrency(
    inssCalc.total +
      irrfDetail.finalTax +
      transportVoucherDiscount +
      judicialAlimony +
      otherDiscounts,
  );

  const netMonthly = roundCurrency(Math.max(0, grossMonthly - totalDiscounts));
  const totalDiscountRate =
    grossMonthly > 0 ? Math.min(1, totalDiscounts / grossMonthly) : 0;

  const fgtsMonthly = roundCurrency(grossMonthly * FGTS_RATE);

  return {
    grossMonthly,
    inss: inssCalc.total,
    inssEffectiveRate: inssCalc.effectiveRate,
    inssSlices: inssCalc.slices,
    irrf: irrfDetail.finalTax,
    irrfDetail,
    transportVoucherDiscount,
    judicialAlimony,
    otherDiscounts,
    totalDiscounts,
    totalDiscountRate,
    netMonthly,
    netAnnualEstimate: roundCurrency(netMonthly * MONTHS_PER_YEAR),
    fgtsMonthly,
  };
}
