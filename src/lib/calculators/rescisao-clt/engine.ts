import {
  CLT_MIN_DAYS_FOR_AVO,
  CLT_MUTUAL_AGREEMENT_NOTICE_FRACTION,
  CLT_NOTICE_BASE_DAYS,
  CLT_NOTICE_EXTRA_DAYS_PER_YEAR,
  CLT_NOTICE_MAX_EXTRA_DAYS,
  CLT_VACATION_BONUS_FRACTION,
  COMMERCIAL_MONTH_DAYS,
  FGTS_FINE_MUTUAL_AGREEMENT_RATE,
  FGTS_FINE_UNFAIR_DISMISSAL_RATE,
  FGTS_RATE,
  FGTS_WITHDRAWAL_MUTUAL_AGREEMENT_RATE,
  MONTHS_PER_YEAR,
} from '@/config/tax-tables';
import {
  calculateInssClt,
  calculateIrrfMonthly,
  roundCurrency,
  sanitizeNonNegative,
} from '@/lib/tax/br-2026';
import type { RescisaoCltInputs, RescisaoCltResult } from './types';

const MS_PER_DAY = 86_400_000;

export const DEFAULT_RESCISAO_CLT_INPUTS: RescisaoCltInputs = {
  grossMonthly: 5500,
  hireDate: '2024-03-10',
  terminationDate: '2026-11-20',
  reason: 'sem_justa_causa',
  noticeType: 'indenizado',
  hasExpiredVacation: false,
  autoEstimateFgtsBalance: true,
  existingFgtsBalance: 0,
  dependents: 0,
};

interface CalendarDate {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  utcMs: number;
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function parseIsoDate(raw: string, fallback: string): CalendarDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((raw || '').trim());
  const source = match ? raw.trim() : fallback;
  const parts = source.split('-').map((n) => Number.parseInt(n, 10));
  const year = Math.min(Math.max(parts[0] || 2026, 1970), 2100);
  const month = Math.min(Math.max(parts[1] || 1, 1), 12);
  const maxDay = daysInMonth(year, month);
  const day = Math.min(Math.max(parts[2] || 1, 1), maxDay);

  return {
    year,
    month,
    day,
    utcMs: Date.UTC(year, month - 1, day),
  };
}

function fromUtcMs(utcMs: number): CalendarDate {
  const d = new Date(utcMs);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    utcMs,
  };
}

function addMonthsClamped(base: CalendarDate, monthsToAdd: number): CalendarDate {
  const totalMonths = base.year * 12 + (base.month - 1) + monthsToAdd;
  const year = Math.floor(totalMonths / 12);
  const month = (totalMonths % 12) + 1;
  const day = Math.min(base.day, daysInMonth(year, month));
  return {
    year,
    month,
    day,
    utcMs: Date.UTC(year, month - 1, day),
  };
}

/**
 * Conta avos de 13º no ano da rescisão (incluindo projeção do aviso prévio indenizado),
 * considerando 1/12 para cada mês civil com >= 15 dias ativos.
 */
function countThirteenthAvos(
  hire: CalendarDate,
  terminationYear: number,
  projectedEnd: CalendarDate,
): number {
  const jan1Utc = Date.UTC(terminationYear, 0, 1);
  const start = hire.utcMs > jan1Utc ? hire : fromUtcMs(jan1Utc);
  if (projectedEnd.utcMs < start.utcMs) return 0;

  let avos = 0;
  let curY = start.year;
  let curM = start.month;

  while (
    curY < projectedEnd.year ||
    (curY === projectedEnd.year && curM <= projectedEnd.month)
  ) {
    const firstActiveDay =
      curY === start.year && curM === start.month ? start.day : 1;
    const lastActiveDay =
      curY === projectedEnd.year && curM === projectedEnd.month
        ? projectedEnd.day
        : daysInMonth(curY, curM);

    const activeDays = lastActiveDay - firstActiveDay + 1;
    if (activeDays >= CLT_MIN_DAYS_FOR_AVO) {
      avos += 1;
    }

    curM += 1;
    if (curM > 12) {
      curM = 1;
      curY += 1;
    }
  }

  // Se o aviso projetado não virou o ano, limita a 12/12; se virou o ano, permite o avo projetado do novo ano
  const maxAllowed =
    projectedEnd.year > terminationYear ? MONTHS_PER_YEAR + 3 : MONTHS_PER_YEAR;
  return Math.min(avos, maxAllowed);
}

/**
 * Conta avos de férias proporcionais por ciclos mensais a partir do último aniversário
 * de admissão <= data de desligamento até a data projetada pelo aviso prévio.
 */
function countProportionalVacationAvos(
  hire: CalendarDate,
  termination: CalendarDate,
  projectedEnd: CalendarDate,
): number {
  const hasHadAnniversaryThisYear =
    termination.month > hire.month ||
    (termination.month === hire.month && termination.day >= hire.day);

  const annivYear = Math.max(
    hire.year,
    hasHadAnniversaryThisYear ? termination.year : termination.year - 1,
  );
  const annivDay = Math.min(hire.day, daysInMonth(annivYear, hire.month));
  const lastAnniv: CalendarDate = {
    year: annivYear,
    month: hire.month,
    day: annivDay,
    utcMs: Date.UTC(annivYear, hire.month - 1, annivDay),
  };

  const cycleAnchor = lastAnniv.utcMs < hire.utcMs ? hire : lastAnniv;
  if (projectedEnd.utcMs < cycleAnchor.utcMs) return 0;

  let avos = 0;
  let k = 0;

  while (k < 24) {
    const cycleStart = addMonthsClamped(cycleAnchor, k);
    if (cycleStart.utcMs > projectedEnd.utcMs) break;

    const nextCycleStart = addMonthsClamped(cycleAnchor, k + 1);
    const cycleEndUtc = nextCycleStart.utcMs - MS_PER_DAY;

    if (projectedEnd.utcMs >= cycleEndUtc) {
      avos += 1;
    } else {
      const remainingDays =
        Math.floor((projectedEnd.utcMs - cycleStart.utcMs) / MS_PER_DAY) + 1;
      if (remainingDays >= CLT_MIN_DAYS_FOR_AVO) {
        avos += 1;
      }
      break;
    }
    k += 1;
  }

  return avos;
}

/**
 * Simulador de Rescisão Trabalhista CLT conforme Seção 4.4 de
 * docs/ESPECIFICACAO_REGRAS_DE_CALCULO.md.
 */
export function calculateRescisaoClt(
  inputs: RescisaoCltInputs,
): RescisaoCltResult {
  const grossMonthly = roundCurrency(sanitizeNonNegative(inputs.grossMonthly));
  const dependents = Math.max(0, Math.floor(inputs.dependents || 0));

  const hire = parseIsoDate(
    inputs.hireDate,
    DEFAULT_RESCISAO_CLT_INPUTS.hireDate,
  );
  const rawTerm = parseIsoDate(
    inputs.terminationDate,
    DEFAULT_RESCISAO_CLT_INPUTS.terminationDate,
  );
  const termination = rawTerm.utcMs >= hire.utcMs ? rawTerm : hire;

  // 1. Tempo de casa em anos completos e aviso prévio proporcional (Lei nº 12.506/2011)
  let years = termination.year - hire.year;
  if (
    termination.month < hire.month ||
    (termination.month === hire.month && termination.day < hire.day)
  ) {
    years -= 1;
  }
  const fullYearsWorked = Math.max(0, years);

  const proportionalNoticeDays =
    CLT_NOTICE_BASE_DAYS +
    Math.min(
      CLT_NOTICE_MAX_EXTRA_DAYS,
      fullYearsWorked * CLT_NOTICE_EXTRA_DAYS_PER_YEAR,
    );

  // 2. Saldo de salário no mês do desligamento
  const maxDayOfTermMonth = daysInMonth(termination.year, termination.month);
  let workedDaysInTerminationMonth = termination.day;
  if (hire.year === termination.year && hire.month === termination.month) {
    workedDaysInTerminationMonth = termination.day - hire.day + 1;
  } else if (termination.day === maxDayOfTermMonth) {
    workedDaysInTerminationMonth = COMMERCIAL_MONTH_DAYS;
  }
  workedDaysInTerminationMonth = Math.min(
    COMMERCIAL_MONTH_DAYS,
    Math.max(0, workedDaysInTerminationMonth),
  );

  const dailySalary = grossMonthly / COMMERCIAL_MONTH_DAYS;
  const salaryBalanceGross = roundCurrency(
    dailySalary * workedDaysInTerminationMonth,
  );

  // 3. Aviso prévio indenizado / trabalhado / descontado + projeção no contrato
  let indemnifiedNoticeGross = 0;
  let unworkedNoticeDeduction = 0;
  let projectedDays = 0;

  if (inputs.reason === 'sem_justa_causa') {
    if (inputs.noticeType === 'indenizado') {
      indemnifiedNoticeGross = roundCurrency(
        dailySalary * proportionalNoticeDays,
      );
      projectedDays = proportionalNoticeDays;
    } else if (inputs.noticeType === 'trabalhado') {
      // Nota Técnica MTE 184/2012: 30 dias trabalhados e dias adicionais por ano indenizados
      const extraDays = Math.max(
        0,
        proportionalNoticeDays - CLT_NOTICE_BASE_DAYS,
      );
      indemnifiedNoticeGross = roundCurrency(dailySalary * extraDays);
      projectedDays = extraDays;
    }
  } else if (inputs.reason === 'acordo_mutuo') {
    if (inputs.noticeType === 'indenizado') {
      indemnifiedNoticeGross = roundCurrency(
        CLT_MUTUAL_AGREEMENT_NOTICE_FRACTION *
          dailySalary *
          proportionalNoticeDays,
      );
      projectedDays = proportionalNoticeDays;
    }
  } else if (inputs.reason === 'pedido_demissao') {
    if (inputs.noticeType === 'indenizado') {
      // No pedido de demissão, aviso não trabalhado e não dispensado permite desconto de 30 dias
      unworkedNoticeDeduction = grossMonthly;
    }
  }

  const projectedEnd = fromUtcMs(
    termination.utcMs + projectedDays * MS_PER_DAY,
  );

  // 4. 13º proporcional e Férias vencidas / proporcionais
  const thirteenthAvos =
    inputs.reason === 'justa_causa'
      ? 0
      : countThirteenthAvos(hire, termination.year, projectedEnd);
  const thirteenthProportionalGross = roundCurrency(
    (grossMonthly / MONTHS_PER_YEAR) * thirteenthAvos,
  );

  const proportionalVacationAvos =
    inputs.reason === 'justa_causa'
      ? 0
      : countProportionalVacationAvos(hire, termination, projectedEnd);
  const proportionalVacationBase = roundCurrency(
    (grossMonthly / MONTHS_PER_YEAR) * proportionalVacationAvos,
  );
  const proportionalVacationThird = roundCurrency(
    proportionalVacationBase * CLT_VACATION_BONUS_FRACTION,
  );
  const proportionalVacationTotal = roundCurrency(
    proportionalVacationBase + proportionalVacationThird,
  );

  const expiredVacationTotal = inputs.hasExpiredVacation
    ? roundCurrency(grossMonthly * (1 + CLT_VACATION_BONUS_FRACTION))
    : 0;

  const totalGrossSeverance = roundCurrency(
    salaryBalanceGross +
      indemnifiedNoticeGross +
      thirteenthProportionalGross +
      proportionalVacationTotal +
      expiredVacationTotal,
  );

  // 5. Tributação estritamente separada (Saldo de Salário vs. 13º; isenção nas indenizatórias!)
  const inssSalaryBalance = calculateInssClt(salaryBalanceGross).total;
  const irrfSalaryBalance = calculateIrrfMonthly(
    salaryBalanceGross,
    inssSalaryBalance,
    dependents,
  ).finalTax;

  const inssThirteenth = calculateInssClt(thirteenthProportionalGross).total;
  const irrfThirteenth = calculateIrrfMonthly(
    thirteenthProportionalGross,
    inssThirteenth,
    dependents,
  ).finalTax;

  const totalDeductions = roundCurrency(
    inssSalaryBalance +
      irrfSalaryBalance +
      inssThirteenth +
      irrfThirteenth +
      unworkedNoticeDeduction,
  );

  const netTerminationPay = roundCurrency(
    Math.max(0, totalGrossSeverance - totalDeductions),
  );

  // 6. FGTS + Multa Rescisória (40% ou 20%) + Saque Liberado
  const approximateMonthsWorked = Math.max(
    0,
    Math.floor((termination.utcMs - hire.utcMs) / (30 * MS_PER_DAY)),
  );
  const effectivePriorFgtsBalance = inputs.autoEstimateFgtsBalance
    ? roundCurrency(approximateMonthsWorked * grossMonthly * FGTS_RATE)
    : roundCurrency(sanitizeNonNegative(inputs.existingFgtsBalance));

  const terminationFgtsDeposit = roundCurrency(
    (salaryBalanceGross +
      thirteenthProportionalGross +
      indemnifiedNoticeGross) *
      FGTS_RATE,
  );
  const totalFgtsBeforeFine = roundCurrency(
    effectivePriorFgtsBalance + terminationFgtsDeposit,
  );

  const fgtsFineRate =
    inputs.reason === 'sem_justa_causa'
      ? FGTS_FINE_UNFAIR_DISMISSAL_RATE
      : inputs.reason === 'acordo_mutuo'
        ? FGTS_FINE_MUTUAL_AGREEMENT_RATE
        : 0;

  const fgtsFineAmount = roundCurrency(totalFgtsBeforeFine * fgtsFineRate);
  const totalFgtsAccountWithFine = roundCurrency(
    totalFgtsBeforeFine + fgtsFineAmount,
  );

  const fgtsImmediateWithdrawal =
    inputs.reason === 'sem_justa_causa'
      ? totalFgtsAccountWithFine
      : inputs.reason === 'acordo_mutuo'
        ? roundCurrency(
            totalFgtsAccountWithFine * FGTS_WITHDRAWAL_MUTUAL_AGREEMENT_RATE,
          )
        : 0;

  const fgtsRetainedBalance = roundCurrency(
    totalFgtsAccountWithFine - fgtsImmediateWithdrawal,
  );

  const totalCashInHand = roundCurrency(
    netTerminationPay + fgtsImmediateWithdrawal,
  );

  return {
    grossMonthly,
    reason: inputs.reason,
    noticeType: inputs.noticeType,
    fullYearsWorked,
    workedDaysInTerminationMonth,
    proportionalNoticeDays,
    salaryBalanceGross,
    indemnifiedNoticeGross,
    thirteenthAvos,
    thirteenthProportionalGross,
    proportionalVacationAvos,
    proportionalVacationBase,
    proportionalVacationThird,
    proportionalVacationTotal,
    expiredVacationTotal,
    totalGrossSeverance,
    inssSalaryBalance,
    irrfSalaryBalance,
    inssThirteenth,
    irrfThirteenth,
    unworkedNoticeDeduction,
    totalDeductions,
    netTerminationPay,
    effectivePriorFgtsBalance,
    terminationFgtsDeposit,
    totalFgtsBeforeFine,
    fgtsFineRate,
    fgtsFineAmount,
    totalFgtsAccountWithFine,
    fgtsImmediateWithdrawal,
    fgtsRetainedBalance,
    totalCashInHand,
  };
}
