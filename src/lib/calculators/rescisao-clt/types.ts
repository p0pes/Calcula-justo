export type TerminationReason =
  | 'sem_justa_causa'
  | 'pedido_demissao'
  | 'acordo_mutuo'
  | 'justa_causa';

export type NoticePeriodType = 'indenizado' | 'trabalhado' | 'dispensado';

export interface RescisaoCltInputs {
  /** Salário bruto mensal registrado na carteira (R$) */
  grossMonthly: number;
  /** Data de admissão no formato YYYY-MM-DD */
  hireDate: string;
  /** Data do último dia / desligamento no formato YYYY-MM-DD */
  terminationDate: string;
  /** Motivo do desligamento */
  reason: TerminationReason;
  /** Modalidade do aviso prévio */
  noticeType: NoticePeriodType;
  /** Possui 1 período completo (30 dias) de férias vencidas ainda não gozadas? */
  hasExpiredVacation: boolean;
  /** Estimar saldo anterior do FGTS automaticamente pelos meses trabalhados? */
  autoEstimateFgtsBalance: boolean;
  /** Saldo atual na conta do FGTS informado manualmente quando autoEstimateFgtsBalance = false (R$) */
  existingFgtsBalance: number;
  /** Dependentes no IRRF */
  dependents: number;
}

export interface RescisaoCltResult {
  grossMonthly: number;
  reason: TerminationReason;
  noticeType: NoticePeriodType;
  fullYearsWorked: number;
  workedDaysInTerminationMonth: number;
  /** Total de dias de aviso prévio pela Lei nº 12.506/2011 (30 a 90 dias) */
  proportionalNoticeDays: number;
  /** Verbas rescisórias brutas */
  salaryBalanceGross: number;
  indemnifiedNoticeGross: number;
  thirteenthAvos: number;
  thirteenthProportionalGross: number;
  proportionalVacationAvos: number;
  proportionalVacationBase: number;
  proportionalVacationThird: number;
  proportionalVacationTotal: number;
  expiredVacationTotal: number;
  totalGrossSeverance: number;
  /** Descontos (tributos separados + eventual desconto de aviso não cumprido) */
  inssSalaryBalance: number;
  irrfSalaryBalance: number;
  inssThirteenth: number;
  irrfThirteenth: number;
  unworkedNoticeDeduction: number;
  totalDeductions: number;
  /** Líquido pago diretamente pela empresa na rescisão (TRCT) */
  netTerminationPay: number;
  /** FGTS e Multa Rescisória */
  effectivePriorFgtsBalance: number;
  terminationFgtsDeposit: number;
  totalFgtsBeforeFine: number;
  fgtsFineRate: number;
  fgtsFineAmount: number;
  totalFgtsAccountWithFine: number;
  /** Valor do FGTS liberado para saque imediato (100% sem justa causa, 80% no acordo, 0 nos demais) */
  fgtsImmediateWithdrawal: number;
  /** Saldo que permanece retido na conta do FGTS */
  fgtsRetainedBalance: number;
  /** Soma total em mãos (Acerto líquido na conta + Saque imediato do FGTS) */
  totalCashInHand: number;
}
