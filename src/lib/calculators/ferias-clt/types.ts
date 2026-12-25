import type {
  InssSliceDetail,
  IrrfCalculationDetail,
} from '@/lib/calculators/clt-vs-pj/types';

export interface FeriasCltInputs {
  /** Salário bruto mensal registrado na carteira (R$) */
  grossMonthly: number;
  /** Média mensal de horas extras, comissões, adicional noturno etc. (R$) */
  averageAdditions: number;
  /** Dias de férias efetivamente descansados (10 a 30) */
  vacationDays: number;
  /** Converter 1/3 (até 10 dias) em dinheiro (abono pecuniário isento de INSS e IRRF) */
  sellOneThird: boolean;
  /** Adiantar a 1ª parcela (50%) do 13º salário junto com as férias */
  advanceThirteenthFirstInstallment: boolean;
  /** Número de dependentes para dedução no IRRF */
  dependents: number;
}

export interface FeriasCltResult {
  baseSalary: number;
  vacationDays: number;
  soldDays: number;
  /** Valor bruto referente aos dias efetivamente gozados */
  vacationDaysGross: number;
  /** 1/3 constitucional sobre os dias gozados */
  vacationConstitutionalThird: number;
  /** Base bruta tributável das férias (gozadas + 1/3) */
  taxableVacationGross: number;
  inss: number;
  inssSlices: InssSliceDetail[];
  irrf: number;
  irrfDetail: IrrfCalculationDetail;
  /** Líquido apenas das férias gozadas (sem abono e sem 13º) */
  netVacationOnly: number;
  /** Abono pecuniário (dias vendidos) — ISENTO de INSS e IRRF */
  abonoGross: number;
  /** 1/3 constitucional sobre o abono pecuniário — ISENTO de INSS e IRRF */
  abonoConstitutionalThird: number;
  /** Soma total isenta do abono pecuniário */
  abonoTotalTaxFree: number;
  /** Adiantamento de 50% do 13º salário (sem retenção no adiantamento) */
  thirteenthAdvance: number;
  /** Soma bruta total creditada no recibo de férias */
  totalGrossCredits: number;
  /** Total de descontos (INSS + IRRF sobre férias gozadas) */
  totalDiscounts: number;
  /** Valor líquido total que cai na conta antes de sair de férias */
  totalNetPayout: number;
  /** Diferença líquida entre vender 10 dias (20d + 10d abono) vs tirar 30 dias */
  netGainFromSelling10Days: number;
}
