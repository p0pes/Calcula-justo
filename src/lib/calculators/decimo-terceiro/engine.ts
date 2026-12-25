import {
  CLT_THIRTEENTH_ADVANCE_RATE,
  FGTS_RATE,
  MONTHS_PER_YEAR,
} from '@/config/tax-tables';
import {
  calculateInssClt,
  calculateIrrfMonthly,
  roundCurrency,
  sanitizeNonNegative,
} from '@/lib/tax/br-2026';
import type { DecimoTerceiroInputs, DecimoTerceiroResult } from './types';

export const DEFAULT_DECIMO_TERCEIRO_INPUTS: DecimoTerceiroInputs = {
  grossMonthly: 5500,
  averageAdditions: 0,
  monthsWorked: 12,
  dependents: 0,
  judicialAlimony: 0,
};

/**
 * Calcula o 13º Salário Líquido (1ª e 2ª parcelas) conforme Seção 4.5 de
 * docs/ESPECIFICACAO_REGRAS_DE_CALCULO.md.
 */
export function calculateDecimoTerceiro(
  inputs: DecimoTerceiroInputs,
): DecimoTerceiroResult {
  const grossMonthly = roundCurrency(sanitizeNonNegative(inputs.grossMonthly));
  const averageAdditions = roundCurrency(
    sanitizeNonNegative(inputs.averageAdditions),
  );
  const baseCompensation = roundCurrency(grossMonthly + averageAdditions);
  const monthsWorked = Math.min(
    MONTHS_PER_YEAR,
    Math.max(1, Math.round(inputs.monthsWorked || MONTHS_PER_YEAR)),
  );
  const dependents = Math.max(0, Math.floor(inputs.dependents || 0));
  const judicialAlimony = roundCurrency(
    sanitizeNonNegative(inputs.judicialAlimony),
  );

  const thirteenthGrossTotal = roundCurrency(
    (baseCompensation / MONTHS_PER_YEAR) * monthsWorked,
  );
  const firstInstallmentNet = roundCurrency(
    thirteenthGrossTotal * CLT_THIRTEENTH_ADVANCE_RATE,
  );

  const inssCalc = calculateInssClt(thirteenthGrossTotal);
  const irrfDetail = calculateIrrfMonthly(
    thirteenthGrossTotal,
    inssCalc.total,
    dependents,
    judicialAlimony,
  );

  const totalDiscounts = roundCurrency(
    inssCalc.total + irrfDetail.finalTax + judicialAlimony,
  );

  const secondInstallmentNet = roundCurrency(
    Math.max(
      0,
      thirteenthGrossTotal - firstInstallmentNet - totalDiscounts,
    ),
  );

  const totalNetPayout = roundCurrency(
    firstInstallmentNet + secondInstallmentNet,
  );
  const fgtsOnThirteenth = roundCurrency(thirteenthGrossTotal * FGTS_RATE);

  return {
    baseCompensation,
    monthsWorked,
    thirteenthGrossTotal,
    firstInstallmentNet,
    inss: inssCalc.total,
    inssSlices: inssCalc.slices,
    irrf: irrfDetail.finalTax,
    irrfDetail,
    judicialAlimony,
    totalDiscounts,
    secondInstallmentNet,
    totalNetPayout,
    fgtsOnThirteenth,
  };
}
