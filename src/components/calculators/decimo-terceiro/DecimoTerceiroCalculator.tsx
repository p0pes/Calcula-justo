import { useMemo, useState } from 'react';
import { FGTS_RATE, IRRF_MONTHLY_PARAMS_2026 } from '@/config/tax-tables';
import {
  DEFAULT_DECIMO_TERCEIRO_INPUTS,
  calculateDecimoTerceiro,
} from '@/lib/calculators/decimo-terceiro/engine';
import type { DecimoTerceiroInputs } from '@/lib/calculators/decimo-terceiro/types';
import { CurrencyField } from '@/components/calculators/clt-vs-pj/CurrencyField';
import {
  formatBRL,
  formatPercent,
} from '@/components/calculators/clt-vs-pj/formatters';
import { PrintReceiptButton } from '@/components/calculators/shared/PrintReceiptButton';

export function DecimoTerceiroCalculator() {
  const [inputs, setInputs] = useState<DecimoTerceiroInputs>(
    DEFAULT_DECIMO_TERCEIRO_INPUTS,
  );
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);

  const result = useMemo(() => calculateDecimoTerceiro(inputs), [inputs]);

  const update = (patch: Partial<DecimoTerceiroInputs>) => {
    setInputs((prev) => ({ ...prev, ...patch }));
  };

  const scrollToReceipt = () => {
    setIsBreakdownOpen(true);
    const el = document.getElementById('decimo-resultado');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="pb-20 lg:pb-0">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
        {/* Coluna Esquerda */}
        <div className="no-print lg:col-span-7">
          <div className="ledger-card rounded-lg p-6 sm:p-8">
            <CurrencyField
              id="input-13-gross"
              label="Salário Bruto Mensal (CLT)"
              hint="Valor na carteira (sem somar VR/VA)"
              accent="navy"
              value={inputs.grossMonthly}
              onChange={(val) => update({ grossMonthly: val })}
            />

            {/* Meses trabalhados no ano */}
            <div className="mt-7 border-t border-divider pt-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="block text-sm font-semibold text-ink">
                    Meses trabalhados no ano
                  </span>
                  <span className="mt-0.5 block text-xs text-ink-subtle">
                    Conta cada mês com 15 dias ou mais trabalhados
                  </span>
                </div>

                <div className="inline-flex shrink-0 items-center rounded border border-divider bg-surface">
                  <button
                    type="button"
                    aria-label="Diminuir meses"
                    onClick={() =>
                      update({
                        monthsWorked: Math.max(1, inputs.monthsWorked - 1),
                      })
                    }
                    className="cursor-pointer px-3 py-1.5 font-mono text-sm font-bold text-ink-muted hover:bg-paper-muted hover:text-ink"
                  >
                    −
                  </button>
                  <span className="min-w-14 text-center font-mono text-sm font-semibold tabular-nums text-ink">
                    {inputs.monthsWorked}/12
                  </span>
                  <button
                    type="button"
                    aria-label="Aumentar meses"
                    onClick={() =>
                      update({
                        monthsWorked: Math.min(12, inputs.monthsWorked + 1),
                      })
                    }
                    className="cursor-pointer px-3 py-1.5 font-mono text-sm font-bold text-ink-muted hover:bg-paper-muted hover:text-ink"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Acordeão Avançado */}
          <div className="mt-6 rounded-lg border border-divider bg-surface">
            <button
              type="button"
              aria-expanded={isAdvancedOpen}
              onClick={() => setIsAdvancedOpen((prev) => !prev)}
              className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-paper-muted/40 sm:px-8"
            >
              <div>
                <span className="text-sm font-semibold text-ink">
                  Horas extras, dependentes e pensão judicial
                </span>
                <p className="mt-1 text-xs text-ink-subtle">
                  Opcional — adicione médias variáveis ou deduções de IRRF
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
                <div className="grid gap-6 sm:grid-cols-2">
                  <CurrencyField
                    id="input-13-additions"
                    label="Média de horas extras / comissões"
                    hint="Integra a base do 13º salário"
                    accent="navy"
                    value={inputs.averageAdditions}
                    onChange={(val) => update({ averageAdditions: val })}
                  />

                  <CurrencyField
                    id="input-13-alimony"
                    label="Pensão alimentícia sobre 13º"
                    hint="Deduzida na 2ª parcela"
                    accent="navy"
                    value={inputs.judicialAlimony}
                    onChange={(val) => update({ judicialAlimony: val })}
                  />
                </div>

                <div className="flex items-center justify-between gap-3 rounded-md border border-divider bg-paper px-4 py-3.5">
                  <div className="min-w-0">
                    <span className="block text-sm font-semibold text-ink">
                      Dependentes no IRRF
                    </span>
                    <span className="mt-0.5 block font-mono text-[11px] text-ink-subtle">
                      Dedução de R${' '}
                      {IRRF_MONTHLY_PARAMS_2026.dependentDeduction.toLocaleString(
                        'pt-BR',
                      )}
                      /dependente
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

        {/* Coluna Direita Sticky */}
        <div
          id="decimo-resultado"
          className="print-receipt scroll-mt-8 lg:sticky lg:top-6 lg:col-span-5"
        >
          <div className="ledger-card rounded-lg border-t-4 border-t-moss p-6 sm:p-8">
            <div className="border-b border-divider pb-6">
              <span className="inline-flex items-center gap-1.5 rounded bg-moss-soft px-2.5 py-1 font-mono text-xs font-semibold text-moss">
                <span>●</span>
                <span>13º Líquido Total ({result.monthsWorked}/12 avos)</span>
              </span>

              <p className="mt-3.5 font-serif text-3xl font-bold tracking-tight text-ink">
                {formatBRL(result.totalNetPayout)}
              </p>

              <p className="mt-2 font-mono text-xs tabular-nums text-ink-muted">
                Bruto: {formatBRL(result.thirteenthGrossTotal)} • Descontos:{' '}
                <span className="text-terracotta">
                  -{formatBRL(result.totalDiscounts)}
                </span>
              </p>
            </div>

            {/* 1ª e 2ª Parcelas Separadas */}
            <div className="space-y-4 border-b border-divider py-6 font-mono text-xs tabular-nums">
              <div className="rounded-md border border-divider bg-paper p-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase text-moss">
                    1ª Parcela (até 30/11)
                  </span>
                  <span className="text-base font-bold text-moss">
                    {formatBRL(result.firstInstallmentNet)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-ink-subtle">
                  50% adiantado sem desconto de INSS ou IRRF
                </p>
              </div>

              <div className="rounded-md border border-divider bg-paper p-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase text-navy">
                    2ª Parcela (até 20/12)
                  </span>
                  <span className="text-base font-bold text-navy">
                    {formatBRL(result.secondInstallmentNet)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-ink-subtle">
                  Saldo após descontar INSS (-{formatBRL(result.inss)}) e IRRF (
                  {result.irrf === 0 ? 'isento' : `-${formatBRL(result.irrf)}`})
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
                    ? 'Ocultar memória do 13º'
                    : 'Ver conta passo a passo'}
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
                      13º bruto ({result.monthsWorked}/12 de{' '}
                      {formatBRL(result.baseCompensation)})
                    </span>
                    <span>{formatBRL(result.thirteenthGrossTotal)}</span>
                  </div>
                  <div className="flex justify-between gap-2 text-moss">
                    <span>1ª parcela paga até 30/11 (50%)</span>
                    <span>{formatBRL(result.firstInstallmentNet)}</span>
                  </div>
                  <div className="flex justify-between gap-2 border-t border-dashed border-divider pt-2 text-terracotta">
                    <span>(-) INSS sobre o total do 13º</span>
                    <span>-{formatBRL(result.inss)}</span>
                  </div>
                  <div className="flex justify-between gap-2 text-terracotta">
                    <span>
                      (-) IRRF exclusivo (
                      {result.irrfDetail.deductionMethod === 'simplificado'
                        ? 'simplificado'
                        : 'legal'}
                      )
                    </span>
                    <span>-{formatBRL(result.irrf)}</span>
                  </div>
                  {result.irrfDetail.law15270Reducer > 0 && (
                    <div className="flex justify-between gap-2 text-[10px] text-moss">
                      <span className="pl-2">↳ Redutor Lei 15.270/2025</span>
                      <span>-{formatBRL(result.irrfDetail.law15270Reducer)}</span>
                    </div>
                  )}
                  {result.judicialAlimony > 0 && (
                    <div className="flex justify-between gap-2 text-terracotta">
                      <span>(-) Pensão alimentícia</span>
                      <span>-{formatBRL(result.judicialAlimony)}</span>
                    </div>
                  )}
                  <div className="flex justify-between gap-2 border-t border-divider pt-2 font-bold text-navy">
                    <span>(=) 2ª parcela líquida até 20/12</span>
                    <span>{formatBRL(result.secondInstallmentNet)}</span>
                  </div>
                  <div className="flex justify-between gap-2 border-t border-dashed border-divider pt-2 text-[10px] text-ink-subtle">
                    <span>
                      FGTS depositado sobre o 13º ({formatPercent(FGTS_RATE, 0)})
                    </span>
                    <span className="text-moss">
                      +{formatBRL(result.fgtsOnThirteenth)}
                    </span>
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
            <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-moss">
              13º Líquido Total
            </span>
            <span className="block font-mono text-sm font-bold tabular-nums text-ink">
              {formatBRL(result.totalNetPayout)}
            </span>
          </div>
          <button
            type="button"
            onClick={scrollToReceipt}
            className="cursor-pointer rounded-md bg-navy px-3.5 py-2 font-mono text-xs font-semibold text-paper"
          >
            Ver parcelas ▾
          </button>
        </div>
      </div>
    </div>
  );
}
