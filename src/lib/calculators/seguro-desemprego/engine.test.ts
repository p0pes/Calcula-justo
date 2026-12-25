import { describe, expect, it } from 'vitest';
import {
  SALARIO_MINIMO_2026,
  SEGURO_DESEMPREGO_2026,
} from '@/config/tax-tables';
import {
  DEFAULT_SEGURO_DESEMPREGO_INPUTS,
  calculateSeguroDesemprego,
} from './engine';

describe('Calculadora de Seguro-Desemprego 2026 (Tabela Oficial MTE)', () => {
  it('garante o piso de 1 salário mínimo (R$ 1.621,00) na 1ª faixa quando 80% fica abaixo do mínimo', () => {
    const res = calculateSeguroDesemprego({
      ...DEFAULT_SEGURO_DESEMPREGO_INPUTS,
      averageSalary: 1800, // 80% = R$ 1.440 < R$ 1.621
    });

    expect(res.floorApplied).toBe(true);
    expect(res.installmentValue).toBe(SALARIO_MINIMO_2026);
  });

  it('calcula a 2ª faixa (R$ 1.777,74 + 50% do excedente acima de R$ 2.222,17)', () => {
    const res = calculateSeguroDesemprego({
      ...DEFAULT_SEGURO_DESEMPREGO_INPUTS,
      averageSalary: 3000,
    });

    // 1777,74 + (3000 - 2222,17)*0,5 = 1777,74 + 388,915 = 2.166,66
    expect(res.bracketApplied).toBe(2);
    expect(res.installmentValue).toBe(2166.66);
  });

  it('trava no teto oficial de R$ 2.518,65 acima de R$ 3.703,99', () => {
    const res = calculateSeguroDesemprego({
      ...DEFAULT_SEGURO_DESEMPREGO_INPUTS,
      averageSalary: 7000,
      monthsWorked: 26,
      requestCount: 1,
    });

    expect(res.ceilingApplied).toBe(true);
    expect(res.installmentValue).toBe(SEGURO_DESEMPREGO_2026.ceilingAmount);
    expect(res.installmentsCount).toBe(5);
    expect(res.totalBenefitValue).toBe(12593.25);
  });

  it('valida carências de 12, 9 e 6 meses conforme 1ª, 2ª e 3ª solicitação (Lei 13.134/2015)', () => {
    const ineligibleFirst = calculateSeguroDesemprego({
      ...DEFAULT_SEGURO_DESEMPREGO_INPUTS,
      requestCount: 1,
      monthsWorked: 10,
    });
    expect(ineligibleFirst.isEligible).toBe(false);
    expect(ineligibleFirst.installmentsCount).toBe(0);

    const eligibleSecond = calculateSeguroDesemprego({
      ...DEFAULT_SEGURO_DESEMPREGO_INPUTS,
      requestCount: 2,
      monthsWorked: 10,
    });
    expect(eligibleSecond.isEligible).toBe(true);
    expect(eligibleSecond.installmentsCount).toBe(3);

    const eligibleThird = calculateSeguroDesemprego({
      ...DEFAULT_SEGURO_DESEMPREGO_INPUTS,
      requestCount: 3,
      monthsWorked: 6,
    });
    expect(eligibleThird.isEligible).toBe(true);
    expect(eligibleThird.installmentsCount).toBe(3);
  });
});
