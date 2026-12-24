import { describe, expect, it } from 'vitest';
import {
  MEI_PARAMS_2026,
  SALARIO_MINIMO_2026,
  SIMPLES_ANEXO_III_2026,
  TETO_INSS_2026,
} from '@/config/tax-tables';
import {
  DEFAULT_COMPARISON_INPUTS,
  calculateClt,
  calculateInssClt,
  calculateInssProLabore,
  calculateIrrfMonthly,
  calculateIrrfPlr,
  calculatePj,
  calculateSimplesEffectiveRate,
  compareCltVsPj,
} from './engine';
import {
  parseInputsFromSearchParams,
  serializeInputsToSearchParams,
} from './url-state';
import type { ComparisonInputs } from './types';

describe('INSS CLT 2026 — Portaria Interministerial MPS/MF nº 13/2026', () => {
  it('retorna zero para salário nulo ou negativo', () => {
    expect(calculateInssClt(0).total).toBe(0);
    expect(calculateInssClt(-500).total).toBe(0);
  });

  it('calcula 7,5% exatos sobre 1 salário mínimo (R$ 1.621,00 -> R$ 121,58)', () => {
    const res = calculateInssClt(SALARIO_MINIMO_2026);
    expect(res.total).toBe(121.58);
    expect(res.slices[0].contribution).toBe(121.58);
    expect(res.slices[1].taxableSlice).toBe(0);
  });

  it('calcula progressivamente por fatias na 2ª e 3ª faixas', () => {
    // R$ 2.500,00: 1621*0.075 (121.575) + (2500 - 1621)*0.09 (79.11) = 200.685 -> 200.69
    expect(calculateInssClt(2500).total).toBe(200.69);

    // R$ 4.000,00: 121.575 + 115.3656 + (4000 - 2902.84)*0.12 (131.6592) = 368.5998 -> 368.60
    expect(calculateInssClt(4000).total).toBe(368.6);
  });

  it('trava exatamente em R$ 988,09 no teto previdenciário (R$ 8.475,55) e acima dele', () => {
    expect(calculateInssClt(TETO_INSS_2026).total).toBe(988.09);
    expect(calculateInssClt(15000).total).toBe(988.09);
    expect(calculateInssClt(35000).total).toBe(988.09);
  });
});

describe('INSS Pró-Labore Simples Nacional — 11% Linear até o Teto', () => {
  it('calcula 11% sobre 1 salário mínimo (R$ 1.621,00 -> R$ 178,31)', () => {
    expect(calculateInssProLabore(SALARIO_MINIMO_2026).total).toBe(178.31);
  });

  it('trava em R$ 932,31 para pró-labore igual ou superior ao teto de R$ 8.475,55', () => {
    expect(calculateInssProLabore(TETO_INSS_2026).total).toBe(932.31);
    expect(calculateInssProLabore(20000).total).toBe(932.31);
  });
});

describe('IRRF Mensal 2026 — Desconto Simplificado + Redutor da Lei nº 15.270/2025', () => {
  it('garante isenção total (R$ 0,00) para rendimentos brutos de até R$ 5.000,00', () => {
    const at3500 = calculateIrrfMonthly(3500, calculateInssClt(3500).total, 0);
    expect(at3500.finalTax).toBe(0);

    const at5000 = calculateIrrfMonthly(5000, calculateInssClt(5000).total, 0);
    // Com desconto simplificado de R$ 607,20 (maior que INSS de R$ 509,00 em R$ 5.000):
    // Base = 4.392,80 -> 4392,80 * 22,5% - 675,49 = 312,89 -> zerado pelo redutor máximo de R$ 312,89!
    expect(at5000.deductionMethod).toBe('simplificado');
    expect(at5000.grossTaxBeforeReducer).toBe(312.89);
    expect(at5000.law15270Reducer).toBe(312.89);
    expect(at5000.finalTax).toBe(0);
  });

  it('aplica redução linear gradual entre R$ 5.000,01 e R$ 7.350,00', () => {
    // Salário R$ 6.000,00: INSS = 6000 * 14% - 198,49 = 641,51 (> 607,20 -> dedução legal)
    const inss6000 = calculateInssClt(6000).total;
    expect(inss6000).toBe(641.51);

    const irrf6000 = calculateIrrfMonthly(6000, inss6000, 0);
    expect(irrf6000.deductionMethod).toBe('legal');
    // Base = 5.358,49 -> 5358,49 * 0,275 - 908,73 = 1473,58475 - 908,73 = 564,85
    // Redutor Lei 15.270 = 978,62 - (0,133145 * 6000) = 978,62 - 798,87 = 179,75
    // IRRF final = 564,85 - 179,75 = 385,10
    expect(irrf6000.grossTaxBeforeReducer).toBe(564.85);
    expect(irrf6000.law15270Reducer).toBe(179.75);
    expect(irrf6000.finalTax).toBe(385.1);
  });

  it('aplica tabela progressiva integral sem redutor acima de R$ 7.350,00 e deduz dependentes', () => {
    const inss10k = calculateInssClt(10000).total; // 988.09
    const withoutDeps = calculateIrrfMonthly(10000, inss10k, 0);
    const withTwoDeps = calculateIrrfMonthly(10000, inss10k, 2);

    expect(withoutDeps.law15270Reducer).toBe(0);
    // Base sem dependentes = 10000 - 988,09 = 9011,91 -> * 0,275 - 908,73 = 1569,55
    expect(withoutDeps.finalTax).toBe(1569.55);

    // 2 dependentes reduzem a base em 2 * 189,59 = 379,18 -> economia de 379,18 * 0,275 = 104,27
    expect(withTwoDeps.finalTax).toBeCloseTo(1569.55 - 104.27, 1);
  });
});

describe('IRRF Exclusivo sobre PLR Anual', () => {
  it('isenta PLR anual até R$ 8.214,40 e tributa faixas superiores sem INSS', () => {
    expect(calculateIrrfPlr(8214.4).tax).toBe(0);
    expect(calculateIrrfPlr(20000).tax).toBe(2333.2);
    expect(calculateIrrfPlr(20000).net).toBe(17666.8);
  });
});

describe('Pacote CLT Anualizado (`calculateClt`)', () => {
  it('contabiliza 11 salários + férias com 1/3 + 13º + benefícios + opção de FGTS', () => {
    const withFgts = calculateClt({
      grossMonthly: 5000,
      monthlyTaxFreeBenefits: 1000,
      companyHealthPlanValue: 500,
      annualPlrGross: 5000,
      dependents: 0,
      includeFgts: true,
    });

    const withoutFgts = calculateClt({
      grossMonthly: 5000,
      monthlyTaxFreeBenefits: 1000,
      companyHealthPlanValue: 500,
      annualPlrGross: 5000,
      dependents: 0,
      includeFgts: false,
    });

    // Em R$ 5.000: INSS = 5000*14% - 198,49 = 501,51; IRRF = 0,00 -> Líquido holerite = 4.498,49
    expect(withFgts.monthlyInss).toBe(501.51);
    expect(withFgts.monthlyIrrf).toBe(0);
    expect(withFgts.monthlyPayslipNet).toBe(4498.49);

    // FGTS anual sobre 13,3333... salários de R$ 5.000 = 66.666,67 * 8% = R$ 5.333,33
    expect(withFgts.annualFgtsTotal).toBe(5333.33);
    expect(withFgts.annualNetReal - withoutFgts.annualNetReal).toBeCloseTo(
      5333.33,
      2,
    );
  });
});

describe('Pacote PJ / MEI e Simples Nacional (`calculatePj`)', () => {
  it('calcula MEI Serviços com DAS de R$ 86,05 e alerta quando ultrapassa R$ 81.000/ano', () => {
    const meiOk = calculatePj({
      grossMonthly: 6000,
      regime: 'mei',
      meiActivity: 'servicos',
      customTaxRatePercent: 0,
      monthlyAccountingCost: 0,
      monthlyPersonalBenefitsCost: 0,
      unpaidRestDaysPerYear: 0,
    });

    expect(meiOk.monthlyCompanyTax).toBe(MEI_PARAMS_2026.dasByActivity.servicos);
    expect(
      meiOk.alerts.some((a) => a.id === 'mei-ceiling-exceeded'),
    ).toBe(false);

    const meiExceeded = calculatePj({
      grossMonthly: 7500, // R$ 90.000/ano
      regime: 'mei',
      meiActivity: 'servicos',
      customTaxRatePercent: 0,
      monthlyAccountingCost: 0,
      monthlyPersonalBenefitsCost: 0,
      unpaidRestDaysPerYear: 0,
    });

    expect(
      meiExceeded.alerts.some((a) => a.id === 'mei-ceiling-exceeded'),
    ).toBe(true);
  });

  it('calcula Simples Nacional Fator R (Anexo III 1ª e 2ª faixas) vs Anexo V', () => {
    // 1ª faixa (R$ 10.000/mês, 0 dias descanso -> RBT12 = R$ 120.000 <= 180.000 -> 6%)
    const fatorR10k = calculatePj({
      grossMonthly: 10000,
      regime: 'simples_fator_r',
      meiActivity: 'servicos',
      customTaxRatePercent: 0,
      monthlyAccountingCost: 200,
      monthlyPersonalBenefitsCost: 0,
      unpaidRestDaysPerYear: 0,
    });

    expect(fatorR10k.companyEffectiveTaxRate).toBeCloseTo(0.06, 6);
    expect(fatorR10k.monthlyCompanyTax).toBe(600);
    expect(fatorR10k.monthlyProLabore).toBe(2800); // 28% de 10.000
    expect(fatorR10k.monthlyPartnerInss).toBe(308); // 11% de 2.800
    expect(fatorR10k.monthlyPartnerIrrf).toBe(0); // isento até R$ 5.000

    // 2ª faixa Anexo III (RBT12 = R$ 240.000 -> (240000*0.112 - 9360)/240000 = 7,30%)
    const rate240k = calculateSimplesEffectiveRate(
      240000,
      SIMPLES_ANEXO_III_2026,
    );
    expect(rate240k.effectiveRate).toBeCloseTo(0.073, 6);

    // Comparando com Anexo V (15,5% na 1ª faixa): Fator R deixa mais líquido no bolso
    const anexoV10k = calculatePj({
      grossMonthly: 10000,
      regime: 'simples_anexo_v',
      meiActivity: 'servicos',
      customTaxRatePercent: 0,
      monthlyAccountingCost: 200,
      monthlyPersonalBenefitsCost: 0,
      unpaidRestDaysPerYear: 0,
    });
    expect(fatorR10k.monthlyNetReal).toBeGreaterThan(anexoV10k.monthlyNetReal);
  });

  it('dilui 30 dias de descanso não remunerados para 11 meses faturados mantendo 12 meses de custos fixos', () => {
    const pjWithRest = calculatePj({
      grossMonthly: 12000,
      regime: 'simples_fator_r',
      meiActivity: 'servicos',
      customTaxRatePercent: 0,
      monthlyAccountingCost: 200,
      monthlyPersonalBenefitsCost: 500,
      unpaidRestDaysPerYear: 30,
    });

    expect(pjWithRest.billedMonthsPerYear).toBe(11);
    expect(pjWithRest.annualGrossEffective).toBe(132000);
    expect(pjWithRest.averageMonthlyGross).toBe(11000);
    expect(pjWithRest.annualFixedCostsTotal).toBe(700 * 12);
  });

  it('emite alerta da Lei nº 15.270/2025 quando o lucro mensal distribuível supera R$ 50.000', () => {
    const highEarnerPj = calculatePj({
      grossMonthly: 90000,
      regime: 'simples_fator_r',
      meiActivity: 'servicos',
      customTaxRatePercent: 0,
      monthlyAccountingCost: 500,
      monthlyPersonalBenefitsCost: 1000,
      unpaidRestDaysPerYear: 0,
    });

    expect(
      highEarnerPj.alerts.some((a) => a.id === 'high-dividend-law-15270'),
    ).toBe(true);
  });
});

describe('Modo Reverso Bidirecional e Estado de URL', () => {
  it('encontra faturamento PJ equivalente ao CLT com diferença líquida <= R$ 0,05', () => {
    for (const salary of [3000, 6500, 12000, 25000]) {
      const reverseRes = compareCltVsPj({
        ...DEFAULT_COMPARISON_INPUTS,
        mode: 'reverse_clt_to_pj',
        clt: {
          ...DEFAULT_COMPARISON_INPUTS.clt,
          grossMonthly: salary,
        },
      });

      expect(
        Math.abs(reverseRes.pj.monthlyNetReal - reverseRes.clt.monthlyNetReal),
      ).toBeLessThanOrEqual(0.05);
    }
  });

  it('encontra salário CLT equivalente ao PJ com diferença líquida <= R$ 0,05', () => {
    for (const pjBilling of [5000, 10000, 18000, 35000]) {
      const reverseRes = compareCltVsPj({
        ...DEFAULT_COMPARISON_INPUTS,
        mode: 'reverse_pj_to_clt',
        pj: {
          ...DEFAULT_COMPARISON_INPUTS.pj,
          grossMonthly: pjBilling,
        },
      });

      expect(
        Math.abs(reverseRes.pj.monthlyNetReal - reverseRes.clt.monthlyNetReal),
      ).toBeLessThanOrEqual(0.05);
    }
  });

  it('serializa e reconstrói todos os parâmetros via URL query string com segurança', () => {
    const customInputs: ComparisonInputs = {
      mode: 'compare',
      clt: {
        grossMonthly: 9500,
        monthlyTaxFreeBenefits: 1250,
        companyHealthPlanValue: 650,
        annualPlrGross: 15000,
        dependents: 2,
        includeFgts: false,
      },
      pj: {
        grossMonthly: 15500,
        regime: 'personalizado',
        meiActivity: 'misto',
        customTaxRatePercent: 13.5,
        monthlyAccountingCost: 350,
        monthlyPersonalBenefitsCost: 700,
        unpaidRestDaysPerYear: 20,
      },
    };

    const query = serializeInputsToSearchParams(customInputs).toString();
    const restored = parseInputsFromSearchParams(query);

    expect(restored).toEqual(customInputs);

    // Resiliência contra parâmetros inválidos
    const malformed = parseInputsFromSearchParams(
      'clt=-999&pj=abc&modo=invalido&reg=xyz&dep=-4',
    );
    expect(malformed.clt.grossMonthly).toBe(
      DEFAULT_COMPARISON_INPUTS.clt.grossMonthly,
    );
    expect(malformed.pj.grossMonthly).toBe(
      DEFAULT_COMPARISON_INPUTS.pj.grossMonthly,
    );
    expect(malformed.mode).toBe('compare');
    expect(malformed.pj.regime).toBe('simples_fator_r');
  });
});
