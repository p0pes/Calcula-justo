import type {
  InssSliceDetail,
  IrrfCalculationDetail,
} from '@/lib/calculators/clt-vs-pj/types';

export interface SalarioLiquidoInputs {
  /** Salário bruto mensal na carteira (R$) */
  grossMonthly: number;
  /** Número de dependentes legais no IRRF */
  dependents: number;
  /** Pensão alimentícia judicial descontada em folha (dedutível da base legal do IRRF) */
  judicialAlimony: number;
  /** Se o trabalhador optou por Vale-Transporte (desconto legal limitado a 6% do salário bruto) */
  hasTransportVoucher: boolean;
  /** Gasto mensal real com transporte (R$). Se 0 com VT ativo, aplica o teto legal de 6% */
  monthlyTransportCost: number;
  /** Outros descontos mensais em folha (plano de saúde, odontológico, consignado, sindicato etc.) */
  otherDiscounts: number;
}

export interface SalarioLiquidoResult {
  grossMonthly: number;
  inss: number;
  inssEffectiveRate: number;
  inssSlices: InssSliceDetail[];
  irrf: number;
  irrfDetail: IrrfCalculationDetail;
  transportVoucherDiscount: number;
  judicialAlimony: number;
  otherDiscounts: number;
  totalDiscounts: number;
  totalDiscountRate: number;
  netMonthly: number;
  netAnnualEstimate: number;
  /** Informativo depositado pela empresa (8% sobre o bruto — não descontado do salário) */
  fgtsMonthly: number;
}
