import type {
  InssSliceDetail,
  IrrfCalculationDetail,
} from '@/lib/calculators/clt-vs-pj/types';

export interface DecimoTerceiroInputs {
  /** Salário bruto mensal registrado na carteira (R$) */
  grossMonthly: number;
  /** Média mensal de horas extras, comissões e adicionais variáveis (R$) */
  averageAdditions: number;
  /** Quantidade de meses trabalhados no ano com >= 15 dias (1 a 12) */
  monthsWorked: number;
  /** Dependentes no IRRF */
  dependents: number;
  /** Pensão alimentícia judicial descontada sobre o 13º (R$) */
  judicialAlimony: number;
}

export interface DecimoTerceiroResult {
  baseCompensation: number;
  monthsWorked: number;
  thirteenthGrossTotal: number;
  /** 1ª parcela (50% sem descontos tributários, paga até 30/11) */
  firstInstallmentNet: number;
  inss: number;
  inssSlices: InssSliceDetail[];
  irrf: number;
  irrfDetail: IrrfCalculationDetail;
  judicialAlimony: number;
  totalDiscounts: number;
  /** 2ª parcela líquida (paga até 20/12 após descontar adiantamento, INSS e IRRF) */
  secondInstallmentNet: number;
  /** Soma líquida total (1ª + 2ª parcelas) */
  totalNetPayout: number;
  /** FGTS depositado pela empresa sobre o 13º (8%) */
  fgtsOnThirteenth: number;
}
