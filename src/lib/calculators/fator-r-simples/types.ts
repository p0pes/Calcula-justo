import type {
  IrrfCalculationDetail,
  TaxAlert,
} from '@/lib/calculators/clt-vs-pj/types';

export type FatorRMode = 'monthly' | 'twelfth_month';

export interface FatorRInputs {
  mode: FatorRMode;
  /** Faturamento bruto mensal médio no modo de planejamento mensal (R$) */
  monthlyRevenue: number;
  /** Outras despesas mensais de folha / salários de funcionários + encargos (R$) */
  otherPayrollMonthly: number;
  /** Dependentes no IRRF do sócio */
  dependents: number;
  /** Modo ajuste do 12º mês: receita bruta acumulada nos 11 meses anteriores (R$) */
  rbt11: number;
  /** Modo ajuste do 12º mês: folha + pró-labore acumulados nos 11 meses anteriores (R$) */
  fs11: number;
  /** Modo ajuste do 12º mês: faturamento previsto/emitido no mês atual (R$) */
  currentMonthRevenue: number;
}

export interface SimplesScenarioBreakdown {
  anexoLabel: 'Anexo III (c/ Fator R)' | 'Anexo V (s/ Fator R)';
  bracketNumber: number;
  nominalDasRate: number;
  effectiveDasRate: number;
  monthlyDas: number;
  monthlyProLabore: number;
  monthlyPartnerInss: number;
  monthlyPartnerIrrf: number;
  partnerIrrfDetail: IrrfCalculationDetail;
  totalMonthlyTaxes: number;
  totalEffectiveTaxLoadRate: number;
  netAfterTaxes: number;
}

export interface TwelfthMonthAdjustmentResult {
  projectedRbt12: number;
  targetFs12For28Percent: number;
  currentFatorRWithoutNewPayroll: number;
  requiredPayrollThisMonth: number;
  alreadyAt28Percent: boolean;
  exceedsCurrentMonthRevenue: boolean;
}

export interface FatorRResult {
  mode: FatorRMode;
  monthlyRevenue: number;
  rbt12: number;
  anexoV: SimplesScenarioBreakdown;
  anexoIII: SimplesScenarioBreakdown;
  recommended: 'anexo_iii' | 'anexo_v';
  /** Economia mensal ao usar Anexo III c/ Fator R em vez do Anexo V (negativo se Anexo V for melhor) */
  monthlySavingsWithFatorR: number;
  annualSavingsWithFatorR: number;
  twelfthMonth: TwelfthMonthAdjustmentResult;
  alerts: TaxAlert[];
}
