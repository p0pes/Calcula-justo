import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RESCISAO_CLT_INPUTS,
  calculateRescisaoClt,
} from './engine';

describe('Simulador de Rescisão Trabalhista CLT (2026)', () => {
  it('calcula aviso prévio proporcional (Lei 12.506/2011) e multa de 40% na demissão sem justa causa', () => {
    // 2 anos completos (10/03/2024 a 20/11/2026) -> 30 + 6 = 36 dias de aviso prévio
    const res = calculateRescisaoClt({
      ...DEFAULT_RESCISAO_CLT_INPUTS,
      grossMonthly: 6000,
      hireDate: '2024-03-10',
      terminationDate: '2026-11-20',
      reason: 'sem_justa_causa',
      noticeType: 'indenizado',
      autoEstimateFgtsBalance: false,
      existingFgtsBalance: 10000,
    });

    expect(res.fullYearsWorked).toBe(2);
    expect(res.proportionalNoticeDays).toBe(36);
    expect(res.workedDaysInTerminationMonth).toBe(20);
    expect(res.salaryBalanceGross).toBe(4000); // 20/30 * 6000
    expect(res.indemnifiedNoticeGross).toBe(7200); // 36/30 * 6000
    expect(res.fgtsFineRate).toBe(0.4);
    expect(res.fgtsImmediateWithdrawal).toBe(res.totalFgtsAccountWithFine);
    expect(res.fgtsRetainedBalance).toBe(0);
  });

  it('paga 50% do aviso indenizado, multa de 20% e libera saque de 80% do FGTS no acordo mútuo (Art. 484-A)', () => {
    const res = calculateRescisaoClt({
      ...DEFAULT_RESCISAO_CLT_INPUTS,
      grossMonthly: 6000,
      hireDate: '2024-03-10',
      terminationDate: '2026-11-20',
      reason: 'acordo_mutuo',
      noticeType: 'indenizado',
      autoEstimateFgtsBalance: false,
      existingFgtsBalance: 10000,
    });

    expect(res.indemnifiedNoticeGross).toBe(3600); // 50% de R$ 7.200
    expect(res.fgtsFineRate).toBe(0.2);
    expect(res.fgtsImmediateWithdrawal).toBeCloseTo(
      res.totalFgtsAccountWithFine * 0.8,
      2,
    );
  });

  it('zera 13º proporcional, férias proporcionais, aviso e saque do FGTS na justa causa (mantendo férias vencidas)', () => {
    const res = calculateRescisaoClt({
      ...DEFAULT_RESCISAO_CLT_INPUTS,
      grossMonthly: 4500,
      reason: 'justa_causa',
      hasExpiredVacation: true,
    });

    expect(res.thirteenthProportionalGross).toBe(0);
    expect(res.proportionalVacationTotal).toBe(0);
    expect(res.indemnifiedNoticeGross).toBe(0);
    expect(res.expiredVacationTotal).toBe(6000); // 4500 + 1500 (1/3)
    expect(res.fgtsFineAmount).toBe(0);
    expect(res.fgtsImmediateWithdrawal).toBe(0);
  });

  it('tributa separadamente saldo de salário e 13º e isenta integralmente férias indenizadas e aviso', () => {
    // Salário R$ 4.500 -> saldo de salário <= R$ 4.500 (isento de IRRF até R$ 5k) e 13º <= R$ 4.500 (isento de IRRF até R$ 5k!),
    // mesmo que a soma total das verbas passe de R$ 15.000!
    const res = calculateRescisaoClt({
      ...DEFAULT_RESCISAO_CLT_INPUTS,
      grossMonthly: 4500,
      hireDate: '2025-01-02',
      terminationDate: '2026-10-30',
      reason: 'sem_justa_causa',
      noticeType: 'indenizado',
      hasExpiredVacation: true,
    });

    expect(res.totalGrossSeverance).toBeGreaterThan(15000);
    expect(res.irrfSalaryBalance).toBe(0);
    expect(res.irrfThirteenth).toBe(0);
  });
});
