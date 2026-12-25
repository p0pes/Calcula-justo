import { useMemo, useState } from 'react';
import {
  FATOR_R_THRESHOLD,
  IRRF_MONTHLY_PARAMS_2026,
} from '@/config/tax-tables';
import {
  DEFAULT_FATOR_R_INPUTS,
  calculateFatorR,
} from '@/lib/calculators/fator-r-simples/engine';
import type {
  FatorRInputs,
  FatorRMode,
} from '@/lib/calculators/fator-r-simples/types';
import { CurrencyField } from '@/components/calculators/clt-vs-pj/CurrencyField';
import {
  formatBRL,
  formatPercent,
} from '@/components/calculators/clt-vs-pj/formatters';
import { PrintReceiptButton } from '@/components/calculators/shared/PrintReceiptButton';

export function FatorRCalculator() {
  const [inputs, setInputs] = useState<FatorRInputs>(DEFAULT_FATOR_R_INPUTS);
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);

  const result = useMemo(() => calculateFatorR(inputs), [inputs]);

  const update = (patch: Partial<FatorRInputs>) => {
    setInputs((prev) => ({ ...prev, ...patch }));
  };

  const setMode = (mode: FatorRMode) => update({ mode });

  const maxTaxes = Math.max(
    result.anexoV.totalMonthlyTaxes,
    result.anexoIII.totalMonthlyTaxes,
    1,
  );
  const barWidthV = Math.max(
    8,
    Math.round((result.anexoV.totalMonthlyTaxes / maxTaxes) * 100),
  );
  const barWidthIII = Math.max(
    8,
    Math.round((result.anexoIII.totalMonthlyTaxes / maxTaxes) * 100),
  );

  const scrollToReceipt = () => {
    setIsBreakdownOpen(true);
    const el = document.getElementById('fator-r-resultado');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="pb-20 lg:pb-0">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
        {/* Coluna Esquerda */}
        <div className="no-print lg:col-span-7">
          <div className="ledger-card rounded-lg p-6 sm:p-8">
            <div
              role="tablist"
              aria-label="Modo de cálculo do Fator R"
              className="grid grid-cols-2 gap-1.5 rounded-md border border-divider bg-paper p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={inputs.mode === 'monthly'}
                onClick={() => setMode('monthly')}
                className={`cursor-pointer rounded px-3 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                  inputs.mode === 'monthly'
                    ? 'border border-divider bg-surface text-ink shadow-2xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                Planejamento Mensal
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={inputs.mode === 'twelfth_month'}
                onClick={() => setMode('twelfth_month')}
                className={`cursor-pointer rounded px-3 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                  inputs.mode === 'twelfth_month'
                    ? 'border border-divider bg-surface text-ink shadow-2xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                Ajuste do Mês Atual
              </button>
            </div>

            {inputs.mode === 'monthly' ? (
              <div className="mt-7">
                <CurrencyField
                  id="input-fr-monthly-rev"
                  label="Faturamento Bruto Mensal do CNPJ"
                  hint="Média mensal de notas fiscais emitidas"
                  accent="moss"
                  value={inputs.monthlyRevenue}
                  onChange={(val) => update({ monthlyRevenue: val })}
                />
              </div>
            ) : (
              <div className="mt-7 space-y-6">
                <CurrencyField
                  id="input-fr-rbt11"
                  label="Faturamento acumulado nos últimos 11 meses"
                  hint="Soma das notas fiscais dos 11 meses anteriores"
                  accent="navy"
                  value={inputs.rbt11}
                  onChange={(val) => update({ rbt11: val })}
                />
                <CurrencyField
                  id="input-fr-fs11"
                  label="Folha / Pró-labore acumulado nos últimos 11 meses"
                  hint="Soma de pró-labore, salários e FGTS dos 11 meses anteriores"
                  accent="navy"
                  value={inputs.fs11}
                  onChange={(val) => update({ fs11: val })}
                />
                <CurrencyField
                  id="input-fr-current-rev"
                  label="Faturamento previsto neste mês (12º mês)"
                  hint="Total de notas emitidas no mês atual"
                  accent="moss"
                  value={inputs.currentMonthRevenue}
                  onChange={(val) => update({ currentMonthRevenue: val })}
                />
              </div>
            )}
          </div>

          {inputs.mode === 'monthly' && (
            <div className="mt-6 rounded-lg border border-divider bg-surface">
              <button
                type="button"
                aria-expanded={isAdvancedOpen}
                onClick={() => setIsAdvancedOpen((prev) => !prev)}
                className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-paper-muted/40 sm:px-8"
              >
                <div>
                  <span className="text-sm font-semibold text-ink">
                    Funcionários e dependentes no IRRF
                  </span>
                  <p className="mt-1 text-xs text-ink-subtle">
                    Opcional — informe folha de funcionários ou dependentes do
                    sócio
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
                  <CurrencyField
                    id="input-fr-employees"
                    label="Folha mensal de funcionários (se houver)"
                    hint="Reduz o pró-labore necessário do sócio para atingir 28%"
                    accent="moss"
                    value={inputs.otherPayrollMonthly}
                    onChange={(val) => update({ otherPayrollMonthly: val })}
                  />

                  <div className="flex items-center justify-between gap-3 rounded-md border border-divider bg-paper px-4 py-3.5">
                    <div className="min-w-0">
                      <span className="block text-sm font-semibold text-ink">
                        Dependentes do sócio
                      </span>
                      <span className="mt-0.5 block font-mono text-[11px] text-ink-subtle">
                        Dedução de R${' '}
                        {IRRF_MONTHLY_PARAMS_2026.dependentDeduction.toLocaleString(
                          'pt-BR',
                        )}
                        /mês no IRRF do pró-labore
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
          )}
        </div>

        {/* Coluna Direita Sticky */}
        <div
          id="fator-r-resultado"
          className="print-receipt scroll-mt-8 lg:sticky lg:top-6 lg:col-span-5"
        >
          <div className="ledger-card rounded-lg border-t-4 border-t-moss p-6 sm:p-8">
            {inputs.mode === 'monthly' ? (
              <>
                <div className="border-b border-divider pb-6">
                  <span className="inline-flex items-center gap-1.5 rounded bg-moss-soft px-2.5 py-1 font-mono text-xs font-semibold text-moss">
                    <span>●</span>
                    <span>
                      {result.recommended === 'anexo_iii'
                        ? 'Fator R (Anexo III) compensa mais'
                        : 'Anexo V compensa mais nesta faixa'}
                    </span>
                  </span>

                  <p className="mt-3.5 font-serif text-3xl font-bold tracking-tight text-ink">
                    {formatBRL(result.anexoIII.monthlyProLabore)}
                    <span className="ml-1 text-base font-normal text-ink-muted">
                      de pró-labore
                    </span>
                  </p>

                  {result.monthlySavingsWithFatorR >= 0 ? (
                    <p className="mt-2 font-mono text-xs tabular-nums text-ink-muted">
                      Economia de{' '}
                      <strong className="text-moss">
                        {formatBRL(result.monthlySavingsWithFatorR)}/mês
                      </strong>{' '}
                      ({formatBRL(result.annualSavingsWithFatorR)}/ano)
                    </p>
                  ) : (
                    <p className="mt-2 font-mono text-xs tabular-nums text-ink-muted">
                      Nesta faixa alta, o IRRF do pró-labore supera o ganho do
                      DAS em{' '}
                      <strong className="text-terracotta">
                        {formatBRL(Math.abs(result.monthlySavingsWithFatorR))}
                        /mês
                      </strong>
                    </p>
                  )}
                </div>

                {/* Barras de Carga Tributária Total */}
                <div className="space-y-6 border-b border-divider py-6">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-moss">
                        Com Fator R • Anexo III
                      </span>
                      <span className="font-mono text-lg font-bold tabular-nums text-moss">
                        {formatBRL(result.anexoIII.totalMonthlyTaxes)}
                      </span>
                    </div>
                    <div className="mt-2 h-3 w-full overflow-hidden rounded-xs bg-paper-muted">
                      <div
                        className="h-full rounded-xs bg-moss transition-all duration-300"
                        style={{ width: `${barWidthIII}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-ink-subtle">
                      Carga total:{' '}
                      <span className="font-mono tabular-nums text-ink-muted">
                        {formatPercent(
                          result.anexoIII.totalEffectiveTaxLoadRate,
                        )}
                      </span>{' '}
                      (DAS + INSS + IRRF)
                    </p>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
                        Sem Fator R • Anexo V
                      </span>
                      <span className="font-mono text-lg font-bold tabular-nums text-terracotta">
                        {formatBRL(result.anexoV.totalMonthlyTaxes)}
                      </span>
                    </div>
                    <div className="mt-2 h-3 w-full overflow-hidden rounded-xs bg-paper-muted">
                      <div
                        className="h-full rounded-xs bg-terracotta transition-all duration-300"
                        style={{ width: `${barWidthV}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-ink-subtle">
                      Carga total:{' '}
                      <span className="font-mono tabular-nums text-ink-muted">
                        {formatPercent(result.anexoV.totalEffectiveTaxLoadRate)}
                      </span>{' '}
                      (DAS + INSS mínimo)
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="border-b border-divider pb-6">
                <span className="inline-flex items-center gap-1.5 rounded bg-moss-soft px-2.5 py-1 font-mono text-xs font-semibold text-moss">
                  <span>=</span>
                  <span>Folha necessária neste mês</span>
                </span>

                <p className="mt-3.5 font-serif text-3xl font-bold tracking-tight text-ink">
                  {formatBRL(result.twelfthMonth.requiredPayrollThisMonth)}
                </p>

                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  {result.twelfthMonth.alreadyAt28Percent
                    ? 'Sua folha dos 11 meses anteriores já garante Fator R ≥ 28% neste ciclo.'
                    : `Para atingir ${formatPercent(FATOR_R_THRESHOLD, 0)} sobre a receita de 12 meses (${formatBRL(result.twelfthMonth.projectedRbt12)}), sua folha total precisa somar ${formatBRL(result.twelfthMonth.targetFs12For28Percent)}.`}
                </p>

                <div className="mt-4 rounded border border-divider bg-paper px-3.5 py-2.5 font-mono text-xs tabular-nums text-ink-muted">
                  Fator R sem nova folha:{' '}
                  <strong className="text-ink">
                    {formatPercent(
                      result.twelfthMonth.currentFatorRWithoutNewPayroll,
                    )}
                  </strong>
                </div>
              </div>
            )}

            {result.alerts.length > 0 && (
              <div className="space-y-3 border-b border-divider py-5">
                {result.alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="rounded-md border border-terracotta/45 bg-terracotta-soft px-4 py-3 text-xs leading-relaxed text-ink"
                  >
                    <p className="font-semibold text-terracotta">
                      ▲ {alert.title}
                    </p>
                    <p className="mt-1">{alert.message}</p>
                  </div>
                ))}
              </div>
            )}

            {inputs.mode === 'monthly' && (
              <div className="pt-6">
                <button
                  type="button"
                  aria-expanded={isBreakdownOpen}
                  onClick={() => setIsBreakdownOpen((prev) => !prev)}
                  className="no-print flex w-full cursor-pointer items-center justify-between rounded-md border border-divider bg-paper px-4 py-3 text-left font-mono text-xs font-semibold text-ink transition-colors hover:bg-paper-muted"
                >
                  <span>
                    {isBreakdownOpen
                      ? 'Ocultar memória comparativa'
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
                  <div className="mt-4 space-y-5 rounded-md border border-divider bg-paper/70 p-5 font-mono text-[11px] tabular-nums">
                    <div>
                      <h4 className="border-b border-divider pb-1.5 font-bold uppercase text-moss">
                        1. Anexo III (Fator R ≥ 28%)
                      </h4>
                      <div className="mt-2.5 space-y-2">
                        <div className="flex justify-between">
                          <span className="text-ink-muted">
                            Pró-labore mensal
                          </span>
                          <span>
                            {formatBRL(result.anexoIII.monthlyProLabore)}
                          </span>
                        </div>
                        <div className="flex justify-between text-terracotta">
                          <span>
                            DAS Anexo III (
                            {formatPercent(result.anexoIII.effectiveDasRate)})
                          </span>
                          <span>-{formatBRL(result.anexoIII.monthlyDas)}</span>
                        </div>
                        <div className="flex justify-between text-terracotta">
                          <span>INSS sócio (11%)</span>
                          <span>
                            -{formatBRL(result.anexoIII.monthlyPartnerInss)}
                          </span>
                        </div>
                        <div className="flex justify-between text-terracotta">
                          <span>IRRF pró-labore (2026)</span>
                          <span>
                            -{formatBRL(result.anexoIII.monthlyPartnerIrrf)}
                          </span>
                        </div>
                        <div className="flex justify-between border-t border-divider pt-2 font-bold text-moss">
                          <span>Total de tributos</span>
                          <span>
                            {formatBRL(result.anexoIII.totalMonthlyTaxes)}/mês
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-divider pt-4">
                      <h4 className="border-b border-divider pb-1.5 font-bold uppercase text-terracotta">
                        2. Anexo V (Sem Fator R)
                      </h4>
                      <div className="mt-2.5 space-y-2">
                        <div className="flex justify-between">
                          <span className="text-ink-muted">
                            Pró-labore mínimo
                          </span>
                          <span>
                            {formatBRL(result.anexoV.monthlyProLabore)}
                          </span>
                        </div>
                        <div className="flex justify-between text-terracotta">
                          <span>
                            DAS Anexo V (
                            {formatPercent(result.anexoV.effectiveDasRate)})
                          </span>
                          <span>-{formatBRL(result.anexoV.monthlyDas)}</span>
                        </div>
                        <div className="flex justify-between text-terracotta">
                          <span>INSS sócio (11%)</span>
                          <span>
                            -{formatBRL(result.anexoV.monthlyPartnerInss)}
                          </span>
                        </div>
                        <div className="flex justify-between border-t border-divider pt-2 font-bold text-terracotta">
                          <span>Total de tributos</span>
                          <span>
                            {formatBRL(result.anexoV.totalMonthlyTaxes)}/mês
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <PrintReceiptButton
                  onBeforePrint={() => setIsBreakdownOpen(true)}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Barra Mobile */}
      <div className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-divider bg-surface/95 px-4 py-2.5 shadow-lg backdrop-blur-xs lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div>
            <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-moss">
              {inputs.mode === 'monthly'
                ? 'Pró-labore Ideal (28%)'
                : 'Folha necessária no mês'}
            </span>
            <span className="block font-mono text-sm font-bold tabular-nums text-ink">
              {inputs.mode === 'monthly'
                ? formatBRL(result.anexoIII.monthlyProLabore)
                : formatBRL(result.twelfthMonth.requiredPayrollThisMonth)}
            </span>
          </div>
          <button
            type="button"
            onClick={scrollToReceipt}
            className="cursor-pointer rounded-md bg-navy px-3.5 py-2 font-mono text-xs font-semibold text-paper"
          >
            Ver detalhes ▾
          </button>
        </div>
      </div>
    </div>
  );
}
