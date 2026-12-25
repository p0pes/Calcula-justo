import { SEGURO_DESEMPREGO_2026 } from '@/config/tax-tables';
import { roundCurrency, sanitizeNonNegative } from '@/lib/tax/br-2026';
import type {
  SeguroDesempregoInputs,
  SeguroDesempregoResult,
  UnemploymentRequestCount,
} from './types';

export const DEFAULT_SEGURO_DESEMPREGO_INPUTS: SeguroDesempregoInputs = {
  useSingleAverageSalary: true,
  averageSalary: 3200,
  salaryMonth1: 3200,
  salaryMonth2: 3200,
  salaryMonth3: 3200,
  monthsWorked: 18,
  requestCount: 1,
};

function resolveInstallmentsCount(
  requestCount: UnemploymentRequestCount,
  monthsWorked: number,
): { count: number; minRequired: number } {
  const { first, second, thirdPlus } =
    SEGURO_DESEMPREGO_2026.minMonthsByRequest;

  if (requestCount === 1) {
    if (monthsWorked < first) return { count: 0, minRequired: first };
    if (monthsWorked < 24) return { count: 4, minRequired: first };
    return { count: 5, minRequired: first };
  }

  if (requestCount === 2) {
    if (monthsWorked < second) return { count: 0, minRequired: second };
    if (monthsWorked < 12) return { count: 3, minRequired: second };
    if (monthsWorked < 24) return { count: 4, minRequired: second };
    return { count: 5, minRequired: second };
  }

  if (monthsWorked < thirdPlus) return { count: 0, minRequired: thirdPlus };
  if (monthsWorked < 12) return { count: 3, minRequired: thirdPlus };
  if (monthsWorked < 24) return { count: 4, minRequired: thirdPlus };
  return { count: 5, minRequired: thirdPlus };
}

/**
 * Calcula valor e quantidade de parcelas do Seguro-Desemprego 2026 conforme
 * Seção 4.6 de docs/ESPECIFICACAO_REGRAS_DE_CALCULO.md (Tabela MTE 2026).
 */
export function calculateSeguroDesemprego(
  inputs: SeguroDesempregoInputs,
): SeguroDesempregoResult {
  let effectiveAverageSalary = 0;

  if (inputs.useSingleAverageSalary) {
    effectiveAverageSalary = roundCurrency(
      sanitizeNonNegative(inputs.averageSalary),
    );
  } else {
    const salaries = [
      sanitizeNonNegative(inputs.salaryMonth1),
      sanitizeNonNegative(inputs.salaryMonth2),
      sanitizeNonNegative(inputs.salaryMonth3),
    ].filter((v) => v > 0);

    effectiveAverageSalary =
      salaries.length > 0
        ? roundCurrency(
            salaries.reduce((acc, cur) => acc + cur, 0) / salaries.length,
          )
        : 0;
  }

  const monthsWorked = Math.max(0, Math.min(120, Math.round(inputs.monthsWorked || 0)));
  const requestCount: UnemploymentRequestCount =
    inputs.requestCount === 2 || inputs.requestCount === 3
      ? inputs.requestCount
      : 1;

  const {
    floorAmount,
    ceilingAmount,
    bracket1Limit,
    bracket1Multiplier,
    bracket2Limit,
    bracket2BaseAmount,
    bracket2ExcessMultiplier,
  } = SEGURO_DESEMPREGO_2026;

  let rawInstallment = 0;
  let bracketApplied: 1 | 2 | 3 = 1;

  if (effectiveAverageSalary <= 0) {
    rawInstallment = 0;
    bracketApplied = 1;
  } else if (effectiveAverageSalary <= bracket1Limit) {
    bracketApplied = 1;
    rawInstallment = effectiveAverageSalary * bracket1Multiplier;
  } else if (effectiveAverageSalary <= bracket2Limit) {
    bracketApplied = 2;
    rawInstallment =
      bracket2BaseAmount +
      (effectiveAverageSalary - bracket1Limit) * bracket2ExcessMultiplier;
  } else {
    bracketApplied = 3;
    rawInstallment = ceilingAmount;
  }

  const floorApplied =
    effectiveAverageSalary > 0 && rawInstallment < floorAmount;
  const ceilingApplied =
    effectiveAverageSalary > bracket2Limit || rawInstallment >= ceilingAmount;

  const installmentValue =
    effectiveAverageSalary > 0
      ? roundCurrency(
          Math.min(ceilingAmount, Math.max(floorAmount, rawInstallment)),
        )
      : 0;

  const { count: installmentsCount, minRequired } = resolveInstallmentsCount(
    requestCount,
    monthsWorked,
  );
  const isEligible = installmentsCount > 0 && effectiveAverageSalary > 0;

  const requestOrdinalLabel =
    requestCount === 1
      ? '1ª solicitação'
      : requestCount === 2
        ? '2ª solicitação'
        : '3ª solicitação (ou mais)';

  const ineligibilityReason =
    monthsWorked < minRequired
      ? `Na ${requestOrdinalLabel}, a lei exige pelo menos ${minRequired} meses trabalhados com carteira assinada antes da dispensa.`
      : null;

  const totalBenefitValue = isEligible
    ? roundCurrency(installmentValue * installmentsCount)
    : 0;

  return {
    effectiveAverageSalary,
    bracketApplied,
    floorApplied,
    ceilingApplied,
    installmentValue,
    installmentsCount,
    isEligible,
    minMonthsRequired: minRequired,
    ineligibilityReason,
    totalBenefitValue,
  };
}
