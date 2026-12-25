import { describe, expect, it } from 'vitest';
import { SALARIO_MINIMO_2026 } from '@/config/tax-tables';
import { DEFAULT_FATOR_R_INPUTS, calculateFatorR } from './engine';

describe('Calculadora de Fator R e Pró-Labore Ideal (2026)', () => {
  it('calcula pró-labore de 28% e economia real no Anexo III para R$ 10.000/mês', () => {
    const res = calculateFatorR({
      ...DEFAULT_FATOR_R_INPUTS,
      monthlyRevenue: 10000,
    });

    // Anexo V: DAS 15,5% (R$ 1.550) + INSS sobre 1 SM (R$ 178,31) + IRRF 0 = R$ 1.728,31
    expect(res.anexoV.monthlyDas).toBe(1550);
    expect(res.anexoV.monthlyProLabore).toBe(SALARIO_MINIMO_2026);
    expect(res.anexoV.monthlyPartnerInss).toBe(178.31);
    expect(res.anexoV.totalMonthlyTaxes).toBe(1728.31);

    // Anexo III c/ Fator R: DAS 6% (R$ 600) + pró-labore 28% (R$ 2.800) -> INSS 11% (R$ 308) + IRRF 0 (isento até R$ 5 mil!) = R$ 908,00
    expect(res.anexoIII.monthlyProLabore).toBe(2800);
    expect(res.anexoIII.monthlyDas).toBe(600);
    expect(res.anexoIII.monthlyPartnerInss).toBe(308);
    expect(res.anexoIII.monthlyPartnerIrrf).toBe(0);
    expect(res.anexoIII.totalMonthlyTaxes).toBe(908);

    // Economia mensal = 1.728,31 - 908,00 = R$ 820,31/mês (R$ 9.843,72/ano)
    expect(res.recommended).toBe('anexo_iii');
    expect(res.monthlySavingsWithFatorR).toBe(820.31);
    expect(res.annualSavingsWithFatorR).toBe(9843.72);
  });

  it('respeita o piso de 1 salário mínimo no pró-labore quando 28% é inferior ao mínimo', () => {
    const res = calculateFatorR({
      ...DEFAULT_FATOR_R_INPUTS,
      monthlyRevenue: 4000, // 28% = R$ 1.120 < R$ 1.621
    });

    expect(res.anexoIII.monthlyProLabore).toBe(SALARIO_MINIMO_2026);
  });

  it('calcula alíquota efetiva da 2ª faixa do Simples para RBT12 > R$ 180.000', () => {
    const res = calculateFatorR({
      ...DEFAULT_FATOR_R_INPUTS,
      monthlyRevenue: 20000, // RBT12 = R$ 240.000
    });

    // Anexo III em R$ 240k: (240000*0.112 - 9360)/240000 = 7,30% -> DAS = R$ 1.460,00
    expect(res.anexoIII.bracketNumber).toBe(2);
    expect(res.anexoIII.effectiveDasRate).toBeCloseTo(0.073, 5);
    expect(res.anexoIII.monthlyDas).toBe(1460);
  });

  it('calcula exatamente a folha necessária no 12º mês para fechar 28% no acumulado', () => {
    const res = calculateFatorR({
      ...DEFAULT_FATOR_R_INPUTS,
      mode: 'twelfth_month',
      rbt11: 110000,
      fs11: 30000,
      currentMonthRevenue: 10000,
    });

    // RBT12 projetado = 120.000 -> 28% = 33.600 -> faltam R$ 3.600 neste mês
    expect(res.twelfthMonth.projectedRbt12).toBe(120000);
    expect(res.twelfthMonth.targetFs12For28Percent).toBe(33600);
    expect(res.twelfthMonth.requiredPayrollThisMonth).toBe(3600);
  });
});
