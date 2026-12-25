import {
  FATOR_R_THRESHOLD,
  MONTHS_PER_YEAR,
  SALARIO_MINIMO_2026,
  SIMPLES_ANEXO_III_2026,
  SIMPLES_ANEXO_V_2026,
  SIMPLES_LIMITS_2026,
} from '@/config/tax-tables';
import type { TaxAlert } from '@/lib/calculators/clt-vs-pj/types';
import {
  calculateInssProLabore,
  calculateIrrfMonthly,
  calculateSimplesEffectiveRate,
  roundCurrency,
  sanitizeNonNegative,
} from '@/lib/tax/br-2026';
import type {
  FatorRInputs,
  FatorRResult,
  SimplesScenarioBreakdown,
} from './types';

export const DEFAULT_FATOR_R_INPUTS: FatorRInputs = {
  mode: 'monthly',
  monthlyRevenue: 12000,
  otherPayrollMonthly: 0,
  dependents: 0,
  rbt11: 110000,
  fs11: 30000,
  currentMonthRevenue: 10000,
};

/**
 * Calcula o Fator R (28%), Pró-Labore Ideal e comparativo Anexo III vs Anexo V
 * conforme Seção 4.3 de docs/ESPECIFICACAO_REGRAS_DE_CALCULO.md.
 */
export function calculateFatorR(inputs: FatorRInputs): FatorRResult {
  const monthlyRevenue = roundCurrency(
    sanitizeNonNegative(inputs.monthlyRevenue),
  );
  const otherPayrollMonthly = roundCurrency(
    sanitizeNonNegative(inputs.otherPayrollMonthly),
  );
  const dependents = Math.max(0, Math.floor(inputs.dependents || 0));

  const rbt12 = roundCurrency(monthlyRevenue * MONTHS_PER_YEAR);

  // Cenário A — Sem Fator R (Anexo V + pró-labore mínimo)
  const simplesV = calculateSimplesEffectiveRate(rbt12, SIMPLES_ANEXO_V_2026);
  const monthlyDasV = roundCurrency(monthlyRevenue * simplesV.effectiveRate);
  const proLaboreV =
    monthlyRevenue > 0 ? Math.min(monthlyRevenue, SALARIO_MINIMO_2026) : 0;
  const inssV = calculateInssProLabore(proLaboreV).total;
  const irrfDetailV = calculateIrrfMonthly(proLaboreV, inssV, dependents);
  const totalTaxesV = roundCurrency(
    monthlyDasV + inssV + irrfDetailV.finalTax,
  );

  const anexoV: SimplesScenarioBreakdown = {
    anexoLabel: 'Anexo V (s/ Fator R)',
    bracketNumber: simplesV.bracketNumber,
    nominalDasRate: simplesV.nominalRate,
    effectiveDasRate: simplesV.effectiveRate,
    monthlyDas: monthlyDasV,
    monthlyProLabore: proLaboreV,
    monthlyPartnerInss: inssV,
    monthlyPartnerIrrf: irrfDetailV.finalTax,
    partnerIrrfDetail: irrfDetailV,
    totalMonthlyTaxes: totalTaxesV,
    totalEffectiveTaxLoadRate:
      monthlyRevenue > 0 ? totalTaxesV / monthlyRevenue : 0,
    netAfterTaxes: roundCurrency(Math.max(0, monthlyRevenue - totalTaxesV)),
  };

  // Cenário B — Com Fator R >= 28% (Anexo III)
  const targetMonthlyPayroll = roundCurrency(
    monthlyRevenue * FATOR_R_THRESHOLD,
  );
  const proLaboreIII =
    monthlyRevenue > 0
      ? Math.min(
          monthlyRevenue,
          Math.max(
            SALARIO_MINIMO_2026,
            roundCurrency(targetMonthlyPayroll - otherPayrollMonthly),
          ),
        )
      : 0;

  const simplesIII = calculateSimplesEffectiveRate(
    rbt12,
    SIMPLES_ANEXO_III_2026,
  );
  const monthlyDasIII = roundCurrency(
    monthlyRevenue * simplesIII.effectiveRate,
  );
  const inssIII = calculateInssProLabore(proLaboreIII).total;
  const irrfDetailIII = calculateIrrfMonthly(
    proLaboreIII,
    inssIII,
    dependents,
  );
  const totalTaxesIII = roundCurrency(
    monthlyDasIII + inssIII + irrfDetailIII.finalTax,
  );

  const anexoIII: SimplesScenarioBreakdown = {
    anexoLabel: 'Anexo III (c/ Fator R)',
    bracketNumber: simplesIII.bracketNumber,
    nominalDasRate: simplesIII.nominalRate,
    effectiveDasRate: simplesIII.effectiveRate,
    monthlyDas: monthlyDasIII,
    monthlyProLabore: proLaboreIII,
    monthlyPartnerInss: inssIII,
    monthlyPartnerIrrf: irrfDetailIII.finalTax,
    partnerIrrfDetail: irrfDetailIII,
    totalMonthlyTaxes: totalTaxesIII,
    totalEffectiveTaxLoadRate:
      monthlyRevenue > 0 ? totalTaxesIII / monthlyRevenue : 0,
    netAfterTaxes: roundCurrency(Math.max(0, monthlyRevenue - totalTaxesIII)),
  };

  const monthlySavingsWithFatorR = roundCurrency(
    totalTaxesV - totalTaxesIII,
  );
  const annualSavingsWithFatorR = roundCurrency(
    monthlySavingsWithFatorR * MONTHS_PER_YEAR,
  );
  const recommended =
    monthlySavingsWithFatorR >= 0 ? 'anexo_iii' : 'anexo_v';

  // Modo Ajuste do 12º Mês
  const rbt11 = roundCurrency(sanitizeNonNegative(inputs.rbt11));
  const fs11 = roundCurrency(sanitizeNonNegative(inputs.fs11));
  const currentMonthRevenue = roundCurrency(
    sanitizeNonNegative(inputs.currentMonthRevenue),
  );
  const projectedRbt12 = roundCurrency(rbt11 + currentMonthRevenue);
  const targetFs12For28Percent = roundCurrency(
    projectedRbt12 * FATOR_R_THRESHOLD,
  );
  const currentFatorRWithoutNewPayroll =
    projectedRbt12 > 0 ? fs11 / projectedRbt12 : 0;
  const requiredPayrollThisMonth = roundCurrency(
    Math.max(0, targetFs12For28Percent - fs11),
  );
  const alreadyAt28Percent = fs11 >= targetFs12For28Percent && projectedRbt12 > 0;
  const exceedsCurrentMonthRevenue =
    currentMonthRevenue > 0 && requiredPayrollThisMonth > currentMonthRevenue;

  const alerts: TaxAlert[] = [];
  const activeRbt12 = inputs.mode === 'monthly' ? rbt12 : projectedRbt12;

  if (activeRbt12 > SIMPLES_LIMITS_2026.annualCeiling) {
    alerts.push({
      id: 'simples-ceiling',
      severity: 'critical',
      title: 'Receita acima do teto do Simples Nacional (R$ 4,8 milhões/ano)',
      message:
        'Com RBT12 superior a R$ 4,8 milhões, a empresa desenquadra do Simples Nacional e deve avaliar Lucro Presumido ou Lucro Real.',
    });
  }

  if (inputs.mode === 'twelfth_month' && exceedsCurrentMonthRevenue) {
    alerts.push({
      id: 'payroll-exceeds-month-revenue',
      severity: 'warning',
      title: 'Folha necessária supera o faturamento deste mês',
      message:
        'Como a folha acumulada nos 11 meses anteriores foi baixa, atingir 28% neste único mês exigiria um pró-labore maior que a nota emitida no mês. Alinhe com seu contador a viabilidade contábil.',
    });
  }

  return {
    mode: inputs.mode,
    monthlyRevenue,
    rbt12,
    anexoV,
    anexoIII,
    recommended,
    monthlySavingsWithFatorR,
    annualSavingsWithFatorR,
    twelfthMonth: {
      projectedRbt12,
      targetFs12For28Percent,
      currentFatorRWithoutNewPayroll,
      requiredPayrollThisMonth,
      alreadyAt28Percent,
      exceedsCurrentMonthRevenue,
    },
    alerts,
  };
}
