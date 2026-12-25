import { describe, expect, it } from 'vitest';
import { SALARIO_MINIMO_2026 } from '@/config/tax-tables';
import { DEFAULT_FERIAS_CLT_INPUTS, calculateFeriasClt } from './engine';

describe('Calculadora de Férias Líquidas CLT e Abono Pecuniário (2026)', () => {
  it('calcula 30 dias de férias sobre 1 salário mínimo com 1/3 constitucional e IRRF isento', () => {
    const res = calculateFeriasClt({
      ...DEFAULT_FERIAS_CLT_INPUTS,
      grossMonthly: SALARIO_MINIMO_2026,
      vacationDays: 30,
      sellOneThird: false,
    });

    // 1621 + 540,33 = 2.161,33 brutos (< R$ 5.000 -> IRRF zero)
    expect(res.vacationDaysGross).toBe(1621);
    expect(res.vacationConstitutionalThird).toBe(540.33);
    expect(res.taxableVacationGross).toBe(2161.33);
    expect(res.irrf).toBe(0);
    expect(res.abonoTotalTaxFree).toBe(0);
    expect(res.totalNetPayout).toBe(
      Number((res.taxableVacationGross - res.inss).toFixed(2)),
    );
  });

  it('isenta integralmente de INSS e IRRF o abono pecuniário (venda de 10 dias + 1/3)', () => {
    const full30 = calculateFeriasClt({
      ...DEFAULT_FERIAS_CLT_INPUTS,
      grossMonthly: 6000,
      vacationDays: 30,
      sellOneThird: false,
    });

    const sell10 = calculateFeriasClt({
      ...DEFAULT_FERIAS_CLT_INPUTS,
      grossMonthly: 6000,
      vacationDays: 20,
      sellOneThird: true,
    });

    // Em sell10: férias gozadas = 4.000 + 1.333,33 = 5.333,33 (base menor de INSS/IRRF que os 8.000 de 30 dias!)
    // Abono isento = 2.000 + 666,67 = 2.666,67 livres de imposto!
    expect(sell10.vacationDays).toBe(20);
    expect(sell10.soldDays).toBe(10);
    expect(sell10.abonoGross).toBe(2000);
    expect(sell10.abonoConstitutionalThird).toBe(666.67);
    expect(sell10.abonoTotalTaxFree).toBe(2666.67);
    expect(sell10.inss).toBeLessThan(full30.inss);
    expect(sell10.irrf).toBeLessThan(full30.irrf);
    expect(sell10.totalNetPayout).toBeGreaterThan(full30.totalNetPayout);
  });

  it('soma corretamente o adiantamento de 50% do 13º sem descontar INSS/IRRF no adiantamento', () => {
    const without13 = calculateFeriasClt({
      ...DEFAULT_FERIAS_CLT_INPUTS,
      grossMonthly: 5000,
      advanceThirteenthFirstInstallment: false,
    });
    const with13 = calculateFeriasClt({
      ...DEFAULT_FERIAS_CLT_INPUTS,
      grossMonthly: 5000,
      advanceThirteenthFirstInstallment: true,
    });

    expect(with13.thirteenthAdvance).toBe(2500);
    expect(with13.totalDiscounts).toBe(without13.totalDiscounts);
    expect(with13.totalNetPayout - without13.totalNetPayout).toBe(2500);
  });
});
