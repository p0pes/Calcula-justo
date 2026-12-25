import { useMemo, useState } from 'react';
import { IRRF_MONTHLY_PARAMS_2026 } from '@/config/tax-tables';
import {
  DEFAULT_RESCISAO_CLT_INPUTS,
  calculateRescisaoClt,
} from '@/lib/calculators/rescisao-clt/engine';
import type {
  NoticePeriodType,
  RescisaoCltInputs,
  TerminationReason,
} from '@/lib/calculators/rescisao-clt/types';
import { CurrencyField } from '@/components/calculators/clt-vs-pj/CurrencyField';
import {
  formatBRL,
  formatPercent,
} from '@/components/calculators/clt-vs-pj/formatters';
import { PrintReceiptButton } from '@/components/calculators/shared/PrintReceiptButton';

const REASON_OPTIONS: {
  id: TerminationReason;
  title: string;
  tag: string;
  description: string;
}[] = [
  {
    id: 'sem_justa_causa',
    title: 'Demissão sem justa causa',
    tag: 'Multa 40%',
    description:
      'Recebe todas as verbas, aviso prévio proporcional (até 90d), multa de 40% e saque total do FGTS.',
  },
  {
    id: 'pedido_demissao',
    title: 'Pedido de demissão',
    tag: 'Sem multa',
    description:
      'Recebe saldo de salário, 13º e férias vencidas/proporcionais, sem multa nem saque imediato do FGTS.',
  },
  {
    id: 'acordo_mutuo',
    title: 'Acordo mútuo (Art. 484-A)',
    tag: 'Multa 20%',
    description:
      'Paga 50% do aviso indenizado, multa de 20% do FGTS e libera saque de até 80% da conta FGTS.',
  },
  {
    id: 'justa_causa',
    title: 'Demissão por justa causa',
    tag: 'Básico',
    description:
      'Recebe apenas saldo de salário dos dias trabalhados e eventuais férias vencidas + 1/3.',
  },
];

export function RescisaoCltCalculator() {
  const [inputs, setInputs] = useState<RescisaoCltInputs>(
    DEFAULT_RESCISAO_CLT_INPUTS,
  );
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);

  const result = useMemo(() => calculateRescisaoClt(inputs), [inputs]);

  const update = (patch: Partial<RescisaoCltInputs>) => {
    setInputs((prev) => ({ ...prev, ...patch }));
  };

  const handleReasonChange = (nextReason: TerminationReason) => {
    setInputs((prev) => ({
      ...prev,
      reason: nextReason,
      noticeType:
        nextReason === 'pedido_demissao' && prev.noticeType === 'indenizado'
          ? 'trabalhado'
          : prev.noticeType,
    }));
  };

  const activeReason =
    REASON_OPTIONS.find((r) => r.id === inputs.reason) ?? REASON_OPTIONS[0];

  const noticeOptions: { id: NoticePeriodType; label: string }[] =
    inputs.reason === 'pedido_demissao'
      ? [
          { id: 'trabalhado', label: 'Trabalhado (30d)' },
          { id: 'dispensado', label: 'Dispensado' },
          { id: 'indenizado', label: 'Não cumprido (-30d)' },
        ]
      : [
          { id: 'indenizado', label: 'Indenizado' },
          { id: 'trabalhado', label: 'Trabalhado' },
          { id: 'dispensado', label: 'Dispensado' },
        ];

  const scrollToReceipt = () => {
    setIsBreakdownOpen(true);
    const el = document.getElementById('rescisao-resultado');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="pb-20 lg:pb-0">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
        {/* Coluna Esquerda */}
        <div className="no-print lg:col-span-7">
          <div className="ledger-card rounded-lg p-6 sm:p-8">
            <CurrencyField
              id="input-resc-gross"
              label="Salário Bruto Mensal (CLT)"
              hint="Último salário bruto registrado na carteira"
              accent="navy"
              value={inputs.grossMonthly}
              onChange={(val) => update({ grossMonthly: val })}
            />

            {/* Datas de Admissão e Saída */}
            <div className="mt-7 grid gap-6 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="input-resc-hire"
                  className="block text-sm font-semibold text-ink"
                >
                  Data de Admissão
                </label>
                <input
                  id="input-resc-hire"
                  type="date"
                  value={inputs.hireDate}
                  onChange={(e) => update({ hireDate: e.target.value })}
                  className="mt-2 w-full rounded-md border border-divider bg-surface px-3.5 py-2.5 font-mono text-sm font-medium text-ink focus:border-navy focus:ring-1 focus:ring-navy focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="input-resc-term"
                  className="block text-sm font-semibold text-ink"
                >
                  Data de Saída
                </label>
                <input
                  id="input-resc-term"
                  type="date"
                  value={inputs.terminationDate}
                  onChange={(e) => update({ terminationDate: e.target.value })}
                  className="mt-2 w-full rounded-md border border-divider bg-surface px-3.5 py-2.5 font-mono text-sm font-medium text-ink focus:border-navy focus:ring-1 focus:ring-navy focus:outline-none"
                />
              </div>
            </div>

            {/* Motivo da Rescisão */}
            <div className="mt-8 border-t border-divider pt-6">
              <span className="block text-sm font-semibold text-ink">
                Motivo do Desligamento
              </span>

              <div
                role="radiogroup"
                aria-label="Motivo da rescisão"
                className="mt-3 grid gap-3 sm:grid-cols-2"
              >
                {REASON_OPTIONS.map((opt) => {
                  const isSelected = inputs.reason === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => handleReasonChange(opt.id)}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-md border px-4 py-3.5 text-left transition-all ${
                        isSelected
                          ? 'border-navy bg-navy-soft/55 ring-1 ring-navy'
                          : 'border-divider bg-paper/50 hover:border-divider-strong hover:bg-paper-muted/60'
                      }`}
                    >
                      <span className="text-xs font-semibold text-ink sm:text-sm">
                        {opt.title}
                      </span>
                      <span
                        className={`shrink-0 rounded px-2 py-0.5 font-mono text-[10px] font-medium ${
                          isSelected
                            ? 'bg-navy text-paper'
                            : 'border border-divider bg-surface text-ink-muted'
                        }`}
                      >
                        {opt.tag}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                {activeReason.description}
              </p>

              {/* Aviso Prévio */}
              {inputs.reason !== 'justa_causa' && (
                <div className="mt-5">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Aviso Prévio ({result.proportionalNoticeDays} dias pela Lei
                    12.506)
                  </span>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {noticeOptions.map((opt) => {
                      const isSelected = inputs.noticeType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => update({ noticeType: opt.id })}
                          className={`cursor-pointer rounded border px-2.5 py-2 font-mono text-xs font-medium transition-colors ${
                            isSelected
                              ? 'border-navy bg-navy text-paper'
                              : 'border-divider bg-paper text-ink-muted hover:text-ink'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Acordeão Avançado: Férias Vencidas, Saldo FGTS e Dependentes */}
          <div className="mt-6 rounded-lg border border-divider bg-surface">
            <button
              type="button"
              aria-expanded={isAdvancedOpen}
              onClick={() => setIsAdvancedOpen((prev) => !prev)}
              className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-paper-muted/40 sm:px-8"
            >
              <div>
                <span className="text-sm font-semibold text-ink">
                  Férias vencidas, saldo do FGTS e dependentes
                </span>
                <p className="mt-1 text-xs text-ink-subtle">
                  Saldo do FGTS estimado automaticamente em{' '}
                  {formatBRL(result.effectivePriorFgtsBalance)} — clique para
                  ajustar
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded border border-divider bg-paper px-3 py-1.5 font-mono text-xs font-medium text-ink">
                <span>{isAdvancedOpen ? 'Fechar' : 'Ajustar'}</span>
                <span
                  aria-hidden="true"
                  className={`inline-block transition-transform ${
                    isAdvancedOpen ? 'rotate-180' : ''
                  }`}
                >
                  ▾
                </span>
              </span>
            </button>

            {isAdvancedOpen && (
              <div className="space-y-6 border-t border-divider px-6 py-7 sm:px-8">
                <label className="flex cursor-pointer items-start gap-3 rounded-md border border-divider bg-paper px-4 py-3.5">
                  <input
                    type="checkbox"
                    checked={inputs.hasExpiredVacation}
                    onChange={(e) =>
                      update({ hasExpiredVacation: e.target.checked })
                    }
                    className="mt-0.5 h-4 w-4 accent-navy"
                  />
                  <span className="text-xs leading-relaxed">
                    <strong className="block text-sm text-ink">
                      Possuo férias vencidas ainda não tiradas (30 dias)
                    </strong>
                    <span className="mt-0.5 block text-ink-muted">
                      Adiciona 1 salário integral + 1/3 constitucional isentos
                      de impostos na rescisão.
                    </span>
                  </span>
                </label>

                <div className="rounded-md border border-divider bg-paper p-4">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={inputs.autoEstimateFgtsBalance}
                      onChange={(e) =>
                        update({ autoEstimateFgtsBalance: e.target.checked })
                      }
                      className="mt-0.5 h-4 w-4 accent-moss"
                    />
                    <span className="text-xs leading-relaxed">
                      <strong className="block text-sm text-ink">
                        Estimar saldo do FGTS pelo tempo de empresa
                      </strong>
                      <span className="mt-0.5 block text-ink-muted">
                        Desmarque se você já souber o saldo exato no aplicativo
                        do FGTS.
                      </span>
                    </span>
                  </label>

                  {!inputs.autoEstimateFgtsBalance && (
                    <div className="mt-4 border-t border-divider/70 pt-4">
                      <CurrencyField
                        id="input-resc-fgts-manual"
                        label="Saldo atual no extrato do FGTS"
                        hint="Base para cálculo da multa de 40% ou 20%"
                        accent="moss"
                        value={inputs.existingFgtsBalance}
                        onChange={(val) =>
                          update({ existingFgtsBalance: val })
                        }
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 rounded-md border border-divider bg-paper px-4 py-3.5">
                  <div className="min-w-0">
                    <span className="block text-sm font-semibold text-ink">
                      Dependentes
                    </span>
                    <span className="mt-0.5 block font-mono text-[11px] text-ink-subtle">
                      Dedução de R${' '}
                      {IRRF_MONTHLY_PARAMS_2026.dependentDeduction.toLocaleString(
                        'pt-BR',
                      )}
                      /mês
                    </span>
                  </div>
                  <div className="inline-flex shrink-0 items-center rounded border border-divider bg-surface">
                    <button
                      type="button"
                      aria-label="Diminuir dependentes"
                      onClick={() =>
                        update({
                          dependents: Math.max(0, inputs.dependents - 1),
                        })
                      }
                      className="cursor-pointer px-3 py-1.5 font-mono text-sm font-bold text-ink-muted hover:bg-paper-muted hover:text-ink"
                    >
                      −
                    </button>
                    <span className="min-w-9 text-center font-mono text-sm font-semibold tabular-nums text-ink">
                      {inputs.dependents}
                    </span>
                    <button
                      type="button"
                      aria-label="Aumentar dependentes"
                      onClick={() =>
                        update({
                          dependents: Math.min(20, inputs.dependents + 1),
                        })
                      }
                      className="cursor-pointer px-3 py-1.5 font-mono text-sm font-bold text-ink-muted hover:bg-paper-muted hover:text-ink"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Coluna Direita Sticky: Recibo Rescisório (TRCT) */}
        <div
          id="rescisao-resultado"
          className="print-receipt scroll-mt-8 lg:sticky lg:top-6 lg:col-span-5"
        >
          <div className="ledger-card rounded-lg border-t-4 border-t-navy p-6 sm:p-8">
            <div className="border-b border-divider pb-6">
              <span className="inline-flex items-center gap-1.5 rounded bg-navy-soft px-2.5 py-1 font-mono text-xs font-semibold text-navy">
                <span>●</span>
                <span>Total Líquido + FGTS Liberado</span>
              </span>

              <p className="mt-3.5 font-serif text-3xl font-bold tracking-tight text-ink">
                {formatBRL(result.totalCashInHand)}
              </p>

              <p className="mt-2 font-mono text-xs tabular-nums text-ink-muted">
                Tempo de casa: {result.fullYearsWorked} ano(s) completo(s)
              </p>
            </div>

            {/* Separação clara: Acerto na Conta vs Saque FGTS */}
            <div className="space-y-4 border-b border-divider py-6 font-mono text-xs tabular-nums">
              <div className="rounded-md border border-divider bg-paper p-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase text-navy">
                    1. Acerto líquido (pago pela empresa)
                  </span>
                  <span className="text-base font-bold text-navy">
                    {formatBRL(result.netTerminationPay)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-ink-subtle">
                  Bruto: {formatBRL(result.totalGrossSeverance)} • Descontos: -
                  {formatBRL(result.totalDeductions)}
                </p>
              </div>

              <div className="rounded-md border border-divider bg-paper p-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase text-moss">
                    2. Saque liberado do FGTS
                  </span>
                  <span className="text-base font-bold text-moss">
                    {formatBRL(result.fgtsImmediateWithdrawal)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-ink-subtle">
                  {result.fgtsFineAmount > 0
                    ? `Inclui multa de ${formatPercent(result.fgtsFineRate, 0)} (+${formatBRL(result.fgtsFineAmount)})`
                    : `Saldo retido na Caixa: ${formatBRL(result.fgtsRetainedBalance)}`}
                </p>
              </div>
            </div>

            {/* Memória Passo a Passo */}
            <div className="pt-6">
              <button
                type="button"
                aria-expanded={isBreakdownOpen}
                onClick={() => setIsBreakdownOpen((prev) => !prev)}
                className="no-print flex w-full cursor-pointer items-center justify-between rounded-md border border-divider bg-paper px-4 py-3 text-left font-mono text-xs font-semibold text-ink transition-colors hover:bg-paper-muted"
              >
                <span>
                  {isBreakdownOpen
                    ? 'Ocultar demonstrativo TRCT'
                    : 'Ver verbas passo a passo'}
                </span>
                <span
                  aria-hidden="true"
                  className={`transition-transform ${
                    isBreakdownOpen ? 'rotate-180' : ''
                  }`}
                >
                  ▾
                </span>
              </button>

              {isBreakdownOpen && (
                <div className="mt-4 space-y-2.5 rounded-md border border-divider bg-paper/70 p-5 font-mono text-[11px] tabular-nums">
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-muted">
                      Saldo de salário ({result.workedDaysInTerminationMonth}d)
                    </span>
                    <span>{formatBRL(result.salaryBalanceGross)}</span>
                  </div>

                  {result.indemnifiedNoticeGross > 0 && (
                    <div className="flex justify-between gap-2 text-moss">
                      <span>(+) Aviso prévio indenizado (isento)</span>
                      <span>{formatBRL(result.indemnifiedNoticeGross)}</span>
                    </div>
                  )}

                  {result.thirteenthProportionalGross > 0 && (
                    <div className="flex justify-between gap-2">
                      <span className="text-ink-muted">
                        (+) 13º proporcional ({result.thirteenthAvos}/12)
                      </span>
                      <span>{formatBRL(result.thirteenthProportionalGross)}</span>
                    </div>
                  )}

                  {result.proportionalVacationTotal > 0 && (
                    <div className="flex justify-between gap-2 text-moss">
                      <span>
                        (+) Férias prop. ({result.proportionalVacationAvos}/12)
                        + 1/3
                      </span>
                      <span>{formatBRL(result.proportionalVacationTotal)}</span>
                    </div>
                  )}

                  {result.expiredVacationTotal > 0 && (
                    <div className="flex justify-between gap-2 text-moss">
                      <span>(+) Férias vencidas + 1/3 (isento)</span>
                      <span>{formatBRL(result.expiredVacationTotal)}</span>
                    </div>
                  )}

                  <div className="border-t border-dashed border-divider pt-2 text-terracotta">
                    <div className="flex justify-between gap-2">
                      <span>(-) INSS + IRRF sobre saldo salário</span>
                      <span>
                        -
                        {formatBRL(
                          result.inssSalaryBalance + result.irrfSalaryBalance,
                        )}
                      </span>
                    </div>
                    {result.inssThirteenth + result.irrfThirteenth > 0 && (
                      <div className="mt-1.5 flex justify-between gap-2">
                        <span>(-) INSS + IRRF sobre 13º (exclusivo)</span>
                        <span>
                          -
                          {formatBRL(
                            result.inssThirteenth + result.irrfThirteenth,
                          )}
                        </span>
                      </div>
                    )}
                    {result.unworkedNoticeDeduction > 0 && (
                      <div className="mt-1.5 flex justify-between gap-2">
                        <span>(-) Desconto de aviso não cumprido</span>
                        <span>
                          -{formatBRL(result.unworkedNoticeDeduction)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-between gap-2 border-t border-divider pt-2.5 text-xs font-bold text-navy">
                    <span>(=) Acerto Líquido na Conta</span>
                    <span>{formatBRL(result.netTerminationPay)}</span>
                  </div>

                  <div className="space-y-1.5 border-t border-divider pt-2.5 text-[10px] text-ink-muted">
                    <div className="flex justify-between">
                      <span>Saldo FGTS + depósito rescisão</span>
                      <span>{formatBRL(result.totalFgtsBeforeFine)}</span>
                    </div>
                    {result.fgtsFineAmount > 0 && (
                      <div className="flex justify-between text-moss">
                        <span>
                          (+) Multa FGTS ({formatPercent(result.fgtsFineRate, 0)})
                        </span>
                        <span>{formatBRL(result.fgtsFineAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-moss">
                      <span>Saque liberado na Caixa</span>
                      <span>{formatBRL(result.fgtsImmediateWithdrawal)}</span>
                    </div>
                  </div>
                </div>
              )}

              <PrintReceiptButton
                onBeforePrint={() => setIsBreakdownOpen(true)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Barra Mobile */}
      <div className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-divider bg-surface/95 px-4 py-2.5 shadow-lg backdrop-blur-xs lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div>
            <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-navy">
              Total Rescisão + FGTS
            </span>
            <span className="block font-mono text-sm font-bold tabular-nums text-ink">
              {formatBRL(result.totalCashInHand)}
            </span>
          </div>
          <button
            type="button"
            onClick={scrollToReceipt}
            className="cursor-pointer rounded-md bg-navy px-3.5 py-2 font-mono text-xs font-semibold text-paper"
          >
            Ver verbas ▾
          </button>
        </div>
      </div>
    </div>
  );
}
