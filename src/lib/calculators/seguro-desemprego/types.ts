export type UnemploymentRequestCount = 1 | 2 | 3;

export interface SeguroDesempregoInputs {
  /** Usar um único salário médio em vez de digitar os 3 últimos salários separados */
  useSingleAverageSalary: boolean;
  /** Salário médio (ou último salário) quando useSingleAverageSalary = true (R$) */
  averageSalary: number;
  /** Antepenúltimo salário bruto (R$) */
  salaryMonth1: number;
  /** Penúltimo salário bruto (R$) */
  salaryMonth2: number;
  /** Último salário bruto (R$) */
  salaryMonth3: number;
  /** Quantidade de meses trabalhados com carteira assinada nos últimos 36 meses */
  monthsWorked: number;
  /** Quantas vezes está solicitando o benefício (1 = 1ª vez, 2 = 2ª vez, 3 = 3ª vez ou mais) */
  requestCount: UnemploymentRequestCount;
}

export interface SeguroDesempregoResult {
  effectiveAverageSalary: number;
  bracketApplied: 1 | 2 | 3;
  floorApplied: boolean;
  ceilingApplied: boolean;
  installmentValue: number;
  installmentsCount: number;
  isEligible: boolean;
  minMonthsRequired: number;
  ineligibilityReason: string | null;
  totalBenefitValue: number;
}
