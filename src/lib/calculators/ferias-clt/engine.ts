import {
  CLT_MAX_ABONO_DAYS,
  CLT_THIRTEENTH_ADVANCE_RATE,
  CLT_VACATION_BONUS_FRACTION,
  COMMERCIAL_MONTH_DAYS,
} from '@/config/tax-tables';
import {
  calculateInssClt,
  calculateIrrfMonthly,
  roundCurrency,
  sanitizeNonNegative,
} from '@/lib/tax/br-2026';
import type { FeriasCltInputs, FeriasCltResult } from './types';

export const DEFAULT_FERIAS_CLT_INPUTS: FeriasCltInputs = {
  grossMonthly: 5500,
  averageAdditions: 0,
  vacationDays: 30,
  sellOneThird: false,
  advanceThirteenthFirstInstallment: false,
  dependents: 0,
};

function computeCoreVacation(
  baseSalary: number,
  vacationDays: number,
  soldDays: number,
  advance13: boolean,
  dependents: number,
) {
  const dailyRate = baseSalary / COMMERCIAL_MONTH_DAYS;

  // 1. Férias gozadas (tributáveis)
  const vacationDaysGross = roundCurrency(dailyRate * vacationDays);
  const vacationConstitutionalThird = roundCurrency(
    vacationDaysGross * CLT_VACATION_BONUS_FRACTION,
  );
  const taxableVacationGross = roundCurrency(
    vacationDaysGross + vacationConstitutionalThird,
  );

  const inssCalc = calculateInssClt(taxableVacationGross);
  const irrfDetail = calculateIrrfMonthly(
    taxableVacationGross,
    inssCalc.total,
    dependents,
  );

  const totalDiscounts = roundCurrency(inssCalc.total + irrfDetail.finalTax);
  const netVacationOnly = roundCurrency(
    Math.max(0, taxableVacationGross - totalDiscounts),
  );

  // 2. Abono pecuniário (isento de INSS, IRRF e FGTS — Art. 28 §9º "e" Lei 8.212/91 e Súmula 386/STJ)
  const abonoGross = roundCurrency(dailyRate * soldDays);
  const abonoConstitutionalThird = roundCurrency(
    abonoGross * CLT_VACATION_BONUS_FRACTION,
  );
  const abonoTotalTaxFree = roundCurrency(
    abonoGross + abonoConstitutionalThird,
  );

  // 3. Adiantamento da 1ª parcela do 13º (sem desconto no adiantamento)
  const thirteenthAdvance = advance13
    ? roundCurrency(baseSalary * CLT_THIRTEENTH_ADVANCE_RATE)
    : 0;

  const totalGrossCredits = roundCurrency(
    taxableVacationGross + abonoTotalTaxFree + thirteenthAdvance,
  );
  const totalNetPayout = roundCurrency(
    netVacationOnly + abonoTotalTaxFree + thirteenthAdvance,
  );

  return {
    vacationDaysGross,
    vacationConstitutionalThird,
    taxableVacationGross,
    inss: inssCalc.total,
    inssSlices: inssCalc.slices,
    irrf: irrfDetail.finalTax,
    irrfDetail,
    netVacationOnly,
    abonoGross,
    abonoConstitutionalThird,
    abonoTotalTaxFree,
    thirteenthAdvance,
    totalGrossCredits,
    totalDiscounts,
    totalNetPayout,
  };
}

/**
 * Calcula Férias Líquidas CLT e Abono Pecuniário conforme Seção 4.2 de
 * docs/ESPECIFICACAO_REGRAS_DE_CALCULO.md.
 */
export function calculateFeriasClt(inputs: FeriasCltInputs): FeriasCltResult {
  const grossMonthly = roundCurrency(sanitizeNonNegative(inputs.grossMonthly));
  const averageAdditions = roundCurrency(
    sanitizeNonNegative(inputs.averageAdditions),
  );
  const baseSalary = roundCurrency(grossMonthly + averageAdditions);
  const dependents = Math.max(0, Math.floor(inputs.dependents || 0));

  const maxRestDaysWhenSelling = COMMERCIAL_MONTH_DAYS - CLT_MAX_ABONO_DAYS; // 20 dias
  const rawVacationDays = Math.round(inputs.vacationDays || 30);
  const clampedVacationDays = inputs.sellOneThird
    ? Math.min(Math.max(rawVacationDays, 10), maxRestDaysWhenSelling)
    : Math.min(Math.max(rawVacationDays, 10), COMMERCIAL_MONTH_DAYS);

  const soldDays = inputs.sellOneThird
    ? Math.min(
        CLT_MAX_ABONO_DAYS,
        Math.max(0, COMMERCIAL_MONTH_DAYS - clampedVacationDays),
      )
    : 0;

  const main = computeCoreVacation(
    baseSalary,
    clampedVacationDays,
    soldDays,
    Boolean(inputs.advanceThirteenthFirstInstallment),
    dependents,
  );

  // Comparativo de referência: 20 dias + 10 vendidos vs 30 dias descansados (sem 13º p/ isolar efeito do abono)
  const ref30 = computeCoreVacation(baseSalary, 30, 0, false, dependents);
  const ref20Plus10 = computeCoreVacation(baseSalary, 20, 10, false, dependents);
  const netGainFromSelling10Days = roundCurrency(
    ref20Plus10.totalNetPayout - ref30.totalNetPayout,
  );

  return {
    baseSalary,
    vacationDays: clampedVacationDays,
    soldDays,
    ...main,
    netGainFromSelling10Days,
  };
}
