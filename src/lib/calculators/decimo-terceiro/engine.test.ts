import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DECIMO_TERCEIRO_INPUTS,
  calculateDecimoTerceiro,
} from './engine';

describe('Calculadora de 13º Salário Líquido (2026)', () => {
  it('paga 50% sem descontos na 1ª parcela e desconta INSS (com IRRF isento até R$ 5 mil) na 2ª parcela', () => {
    const res = calculateDecimoTerceiro({
      ...DEFAULT_DECIMO_TERCEIRO_INPUTS,
      grossMonthly: 5000,
      monthsWorked: 12,
    });

    expect(res.thirteenthGrossTotal).toBe(5000);
    expect(res.firstInstallmentNet).toBe(2500);
    expect(res.inss).toBe(501.51);
    expect(res.irrf).toBe(0);
    expect(res.secondInstallmentNet).toBe(1998.49); // 2500 - 501,51
    expect(res.totalNetPayout).toBe(4498.49);
  });

  it('calcula proporcionalmente por meses trabalhados (ex.: 6/12 avos)', () => {
    const res = calculateDecimoTerceiro({
      ...DEFAULT_DECIMO_TERCEIRO_INPUTS,
      grossMonthly: 6000,
      monthsWorked: 6,
    });

    expect(res.thirteenthGrossTotal).toBe(3000);
    expect(res.firstInstallmentNet).toBe(1500);
    expect(res.irrf).toBe(0);
  });
});
