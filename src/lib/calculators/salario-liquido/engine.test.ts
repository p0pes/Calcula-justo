import { describe, expect, it } from 'vitest';
import { SALARIO_MINIMO_2026, TETO_INSS_2026 } from '@/config/tax-tables';
import {
  DEFAULT_SALARIO_LIQUIDO_INPUTS,
  calculateSalarioLiquido,
} from './engine';

describe('Calculadora de Salário Líquido CLT 2026', () => {
  it('calcula corretamente 1 salário mínimo (R$ 1.621,00) com isenção de IRRF', () => {
    const res = calculateSalarioLiquido({
      ...DEFAULT_SALARIO_LIQUIDO_INPUTS,
      grossMonthly: SALARIO_MINIMO_2026,
    });

    expect(res.inss).toBe(121.58);
    expect(res.irrf).toBe(0);
    expect(res.netMonthly).toBe(1499.42);
    expect(res.fgtsMonthly).toBe(129.68);
  });

  it('zera o IRRF em R$ 5.000,00 brutos pela Lei nº 15.270/2025', () => {
    const res = calculateSalarioLiquido({
      ...DEFAULT_SALARIO_LIQUIDO_INPUTS,
      grossMonthly: 5000,
    });

    expect(res.inss).toBe(501.51);
    expect(res.irrf).toBe(0);
    expect(res.irrfDetail.law15270Reducer).toBe(312.89);
    expect(res.netMonthly).toBe(4498.49);
  });

  it('aplica o redutor parcial em R$ 6.000,00 brutos', () => {
    const res = calculateSalarioLiquido({
      ...DEFAULT_SALARIO_LIQUIDO_INPUTS,
      grossMonthly: 6000,
    });

    expect(res.inss).toBe(641.51);
    expect(res.irrfDetail.law15270Reducer).toBe(179.75);
    expect(res.irrf).toBe(385.1);
    expect(res.netMonthly).toBe(4973.39);
  });

  it('trava INSS no teto (R$ 988,09) e aplica tabela cheia de IRRF acima de R$ 7.350', () => {
    const res = calculateSalarioLiquido({
      ...DEFAULT_SALARIO_LIQUIDO_INPUTS,
      grossMonthly: 10000,
    });

    expect(res.inss).toBe(988.09);
    expect(res.irrfDetail.law15270Reducer).toBe(0);
    expect(res.irrf).toBe(1569.55);
    expect(res.netMonthly).toBe(7442.36);

    const atCeiling = calculateSalarioLiquido({
      ...DEFAULT_SALARIO_LIQUIDO_INPUTS,
      grossMonthly: TETO_INSS_2026,
    });
    expect(atCeiling.inss).toBe(988.09);
  });

  it('deduz pensão alimentícia judicial da base legal do IRRF e reduz imposto devido', () => {
    const withoutAlimony = calculateSalarioLiquido({
      ...DEFAULT_SALARIO_LIQUIDO_INPUTS,
      grossMonthly: 10000,
      judicialAlimony: 0,
    });

    const withAlimony = calculateSalarioLiquido({
      ...DEFAULT_SALARIO_LIQUIDO_INPUTS,
      grossMonthly: 10000,
      judicialAlimony: 1500,
    });

    // R$ 1.500 de pensão na faixa de 27,5% economizam exatos R$ 412,50 de IRRF
    expect(withAlimony.irrfDetail.deductionMethod).toBe('legal');
    expect(withoutAlimony.irrf - withAlimony.irrf).toBeCloseTo(412.5, 2);
    expect(withAlimony.netMonthly).toBe(
      Number(
        (
          10000 -
          withAlimony.inss -
          withAlimony.irrf -
          1500
        ).toFixed(2),
      ),
    );
  });

  it('limita vale-transporte a 6% do salário bruto ou ao gasto real se menor', () => {
    const capApplied = calculateSalarioLiquido({
      ...DEFAULT_SALARIO_LIQUIDO_INPUTS,
      grossMonthly: 5000,
      hasTransportVoucher: true,
      monthlyTransportCost: 450, // maior que 6% (R$ 300)
    });
    expect(capApplied.transportVoucherDiscount).toBe(300);

    const lowerSpend = calculateSalarioLiquido({
      ...DEFAULT_SALARIO_LIQUIDO_INPUTS,
      grossMonthly: 5000,
      hasTransportVoucher: true,
      monthlyTransportCost: 180, // menor que 6% (R$ 300)
    });
    expect(lowerSpend.transportVoucherDiscount).toBe(180);

    const defaultCapWhenZeroSpend = calculateSalarioLiquido({
      ...DEFAULT_SALARIO_LIQUIDO_INPUTS,
      grossMonthly: 5000,
      hasTransportVoucher: true,
      monthlyTransportCost: 0,
    });
    expect(defaultCapWhenZeroSpend.transportVoucherDiscount).toBe(300);
  });
});
