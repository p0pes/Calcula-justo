import { useMemo, useState } from 'react';
import {
  FGTS_RATE,
  IRRF_MONTHLY_PARAMS_2026,
  VALE_TRANSPORTE_MAX_RATE,
} from '@/config/tax-tables';
import {
  DEFAULT_SALARIO_LIQUIDO_INPUTS,
  calculateSalarioLiquido,
} from '@/lib/calculators/salario-liquido/engine';
import type { SalarioLiquidoInputs } from '@/lib/calculators/salario-liquido/types';
import { CurrencyField } from '@/components/calculators/clt-vs-pj/CurrencyField';
import {
  formatBRL,
  formatPercent,
} from '@/components/calculators/clt-vs-pj/formatters';
import { PrintReceiptButton } from '@/components/calculators/shared/PrintReceiptButton';

interface SalarioLiquidoCalculatorProps {
  initialGross?: number;
}

export function SalarioLiquidoCalculator({
  initialGross,
}: SalarioLiquidoCalculatorProps = {}) {
  const [inputs, setInputs] = useState<SalarioLiquidoInputs>(() =>
    initialGross !== undefined
      ? { ...DEFAULT_SALARIO_LIQUIDO_INPUTS, grossMonthly: initialGross }
      : DEFAULT_SALARIO_LIQUIDO_INPUTS,
  );
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);

  const result = useMemo(() => calculateSalarioLiquido(inputs), [inputs]);

  const update = (patch: Partial<SalarioLiquidoInputs>) => {
    setInputs((prev) => ({ ...prev, ...patch }));
  };

  const hasCustomAdvanced =
    inputs.judicialAlimony > 0 ||
    inputs.hasTransportVoucher ||
    inputs.otherDiscounts > 0;

  const netPercent =
    result.grossMonthly > 0
      ? Math.max(0, Math.min(100, (result.netMonthly / result.grossMonthly) * 100))
      : 0;

  const scrollToReceipt = () => {
    setIsBreakdownOpen(true);
    const el = document.getElementById('holerite-resultado');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="pb-20 lg:pb-0">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
        {/* Coluna Esquerda: Entradas Essenciais + Acordeão Avançado */}
        <div className="no-print lg:col-span-7">
          <div className="ledger-card rounded-lg p-6 sm:p-8">
            <CurrencyField
              id="input-sl-gross"
              label="Salário Bruto Mensal (CLT)"
              hint="Valor registrado na carteira antes dos descontos"
              accent="navy"
              value={inputs.grossMonthly}
              onChange={(val) => update({ grossMonthly: val })}
            />

            {/* Dependentes */}
            <div className="mt-7 flex items-center justify-between gap-3 rounded-md border border-divider bg-paper px-4 py-3.5">
              <div className="min-w-0">
                <span className="block text-sm font-semibold text-ink">
                  Dependentes no IRRF
                </span>
                <span className="mt-0.5 block font-mono text-[11px] text-ink-subtle">
                  Dedução legal de R${' '}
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
                    update({ dependents: Math.max(0, inputs.dependents - 1) })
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
                    update({ dependents: Math.min(20, inputs.dependents + 1) })
                  }
                  className="cursor-pointer px-3 py-1.5 font-mono text-sm font-bold text-ink-muted hover:bg-paper-muted hover:text-ink"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Acordeão Avançado: VT, Pensão e Outros Descontos */}
          <div className="mt-6 rounded-lg border border-divider bg-surface">
            <button
              type="button"
              aria-expanded={isAdvancedOpen}
              onClick={() => setIsAdvancedOpen((prev) => !prev)}
              className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-paper-muted/40 sm:px-8"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-sm font-semibold text-ink">
                    Vale-transporte, pensão e outros descontos
                  </span>
                  {hasCustomAdvanced && (
                    <span className="rounded bg-navy-soft px-2 py-0.5 font-mono text-[10px] font-medium uppercase text-navy">
                      Ativo
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-ink-subtle">
                  {hasCustomAdvanced
                    ? 'Descontos adicionais aplicados no holerite'
                    : 'Opcional — adicione VT (6%), pensão judicial ou plano de saúde'}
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
                {/* Vale-Transporte */}
                <div className="rounded-md border border-divider bg-paper p-4">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={inputs.hasTransportVoucher}
                      onChange={(e) =>
                        update({ hasTransportVoucher: e.target.checked })
                      }
                      className="mt-0.5 h-4 w-4 accent-navy"
                    />
                    <span className="text-xs leading-relaxed">
                      <strong className="block text-sm text-ink">
                        Descontar Vale-Transporte (até{' '}
                        {formatPercent(VALE_TRANSPORTE_MAX_RATE, 0)})
                      </strong>
                      <span className="mt-0.5 block text-ink-muted">
                        A empresa pode descontar no máximo 6% do salário bruto,
                        limitado ao valor total das passagens.
                      </span>
                    </span>
                  </label>

                  {inputs.hasTransportVoucher && (
                    <div className="mt-4 border-t border-divider/70 pt-4">
                      <CurrencyField
                        id="input-sl-vt-cost"
                        label="Gasto mensal com passagens (opcional)"
                        hint="Deixe 0 para aplicar o teto de 6%"
                        accent="navy"
                        value={inputs.monthlyTransportCost}
                        onChange={(val) => update({ monthlyTransportCost: val })}
                      />
                    </div>
                  )}
                </div>

                <div className="grid gap-6 sm:grid-cols-2">
                  <CurrencyField
                    id="input-sl-alimony"
                    label="Pensão alimentícia judicial"
                    hint="Dedutível da base legal do IRRF"
                    accent="navy"
                    value={inputs.judicialAlimony}
                    onChange={(val) => update({ judicialAlimony: val })}
                  />

                  <CurrencyField
                    id="input-sl-other"
                    label="Outros descontos em folha"
                    hint="Plano de saúde, consignado, sindicato"
                    accent="navy"
                    value={inputs.otherDiscounts}
                    onChange={(val) => update({ otherDiscounts: val })}
                  />
                </div>

                {hasCustomAdvanced && (
                  <div className="flex justify-end border-t border-divider pt-4">
                    <button
                      type="button"
                      onClick={() =>
                        update({
                          hasTransportVoucher: false,
                          monthlyTransportCost: 0,
                          judicialAlimony: 0,
                          otherDiscounts: 0,
                        })
                      }
                      className="cursor-pointer font-mono text-xs text-terracotta hover:underline"
                    >
                      Limpar descontos extras
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Coluna Direita Sticky: Holerite & Recibo Auditável */}
        <div
          id="holerite-resultado"
          className="print-receipt scroll-mt-8 lg:sticky lg:top-6 lg:col-span-5"
        >
          <div className="ledger-card rounded-lg border-t-4 border-t-navy p-6 sm:p-8">
            <div className="border-b border-divider pb-6">
              <span className="inline-flex items-center gap-1.5 rounded bg-navy-soft px-2.5 py-1 font-mono text-xs font-semibold text-navy">
                <span>●</span>
                <span>Salário Líquido na Conta</span>
              </span>

              <p className="mt-3.5 font-serif text-3xl font-bold tracking-tight text-ink">
                {formatBRL(result.netMonthly)}
                <span className="ml-1 text-base font-normal text-ink-muted">
                  /mês
                </span>
              </p>

              <p className="mt-2 font-mono text-xs tabular-nums text-ink-muted">
                Descontos totais:{' '}
                <strong className="text-terracotta">
                  -{formatBRL(result.totalDiscounts)}
                </strong>{' '}
                ({formatPercent(result.totalDiscountRate, 1)})
              </p>

              {result.irrfDetail.law15270Reducer > 0 && (
                <p className="mt-2.5 rounded bg-moss-soft px-3 py-1.5 font-mono text-[11px] font-medium text-moss">
                  Lei 15.270/2025: economia de{' '}
                  {formatBRL(result.irrfDetail.law15270Reducer)}/mês no IRRF
                </p>
              )}
            </div>

            {/* Barra de Proporção Líquido vs Descontos */}
            <div className="space-y-4 border-b border-divider py-6">
              <div>
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold uppercase tracking-wider text-navy">
                    Fica no bolso ({netPercent.toFixed(1).replace('.', ',')}%)
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-ink-muted">
                    Bruto: {formatBRL(result.grossMonthly)}
                  </span>
                </div>
                <div className="mt-2 flex h-3 w-full overflow-hidden rounded-xs bg-terracotta-soft">
                  <div
                    className="h-full bg-navy transition-all duration-300"
                    style={{ width: `${netPercent}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1 font-mono text-xs tabular-nums">
                <div className="rounded border border-divider bg-paper px-3 py-2.5">
                  <span className="block text-[10px] uppercase text-ink-subtle">
                    INSS
                  </span>
                  <span className="mt-0.5 block font-bold text-terracotta">
                    -{formatBRL(result.inss)}
                  </span>
                </div>
                <div className="rounded border border-divider bg-paper px-3 py-2.5">
                  <span className="block text-[10px] uppercase text-ink-subtle">
                    IRRF 2026
                  </span>
                  <span className="mt-0.5 block font-bold text-terracotta">
                    {result.irrf === 0 ? 'Isento' : `-${formatBRL(result.irrf)}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Memória de Cálculo Passo a Passo */}
            <div className="pt-6">
              <button
                type="button"
                aria-expanded={isBreakdownOpen}
                onClick={() => setIsBreakdownOpen((prev) => !prev)}
                className="no-print flex w-full cursor-pointer items-center justify-between rounded-md border border-divider bg-paper px-4 py-3 text-left font-mono text-xs font-semibold text-ink transition-colors hover:bg-paper-muted"
              >
                <span>
                  {isBreakdownOpen
                    ? 'Ocultar holerite passo a passo'
                    : 'Ver holerite passo a passo'}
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
                <div className="mt-4 space-y-3 rounded-md border border-divider bg-paper/70 p-5 font-mono text-[11px] tabular-nums">
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-muted">Salário bruto mensal</span>
                    <span className="font-semibold text-ink">
                      {formatBRL(result.grossMonthly)}
                    </span>
                  </div>

                  <div className="flex justify-between gap-2 text-terracotta">
                    <span>(-) INSS progressivo</span>
                    <span>- {formatBRL(result.inss)}</span>
                  </div>

                  {result.inss > 0 && (
                    <div className="space-y-1 rounded border border-divider/70 bg-surface/80 px-3 py-2 text-[10px] text-ink-muted">
                      {result.inssSlices
                        .filter((s) => s.taxableSlice > 0)
                        .map((s) => (
                          <div
                            key={s.bracketNumber}
                            className="flex justify-between gap-2"
                          >
                            <span>
                              Faixa {s.bracketNumber} (
                              {formatPercent(s.rate, 1)} de{' '}
                              {formatBRL(s.taxableSlice)})
                            </span>
                            <span>{formatBRL(s.contribution)}</span>
                          </div>
                        ))}
                    </div>
                  )}

                  <div className="flex justify-between gap-2 text-terracotta">
                    <span>
                      (-) IRRF (
                      {result.irrfDetail.deductionMethod === 'simplificado'
                        ? 'simplificado'
                        : 'deduções legais'}
                      )
                    </span>
                    <span>- {formatBRL(result.irrf)}</span>
                  </div>

                  {result.irrfDetail.law15270Reducer > 0 && (
                    <div className="flex justify-between gap-2 text-[10px] text-moss">
                      <span className="pl-2">↳ Redutor Lei 15.270/2025</span>
                      <span>-{formatBRL(result.irrfDetail.law15270Reducer)}</span>
                    </div>
                  )}

                  {result.transportVoucherDiscount > 0 && (
                    <div className="flex justify-between gap-2 text-terracotta">
                      <span>(-) Vale-Transporte</span>
                      <span>- {formatBRL(result.transportVoucherDiscount)}</span>
                    </div>
                  )}

                  {result.judicialAlimony > 0 && (
                    <div className="flex justify-between gap-2 text-terracotta">
                      <span>(-) Pensão alimentícia</span>
                      <span>- {formatBRL(result.judicialAlimony)}</span>
                    </div>
                  )}

                  {result.otherDiscounts > 0 && (
                    <div className="flex justify-between gap-2 text-terracotta">
                      <span>(-) Outros descontos</span>
                      <span>- {formatBRL(result.otherDiscounts)}</span>
                    </div>
                  )}

                  <div className="flex justify-between gap-2 border-t border-divider pt-2.5 text-xs font-bold text-navy">
                    <span>(=) Salário Líquido</span>
                    <span>{formatBRL(result.netMonthly)}</span>
                  </div>

                  <div className="flex justify-between gap-2 border-t border-dashed border-divider pt-2.5 text-[10px] text-ink-subtle">
                    <span>
                      FGTS depositado pela empresa ({formatPercent(FGTS_RATE, 0)})
                    </span>
                    <span className="font-medium text-moss">
                      +{formatBRL(result.fgtsMonthly)}/mês
                    </span>
                  </div>
                </div>
              )}

              <PrintReceiptButton
                onBeforePrint={() => setIsBreakdownOpen(true)}
              />
            </div>
          </div>

          <aside className="no-print mt-6 rounded-lg border border-dashed border-divider bg-paper-muted/60 px-5 py-4 text-xs leading-relaxed text-ink-muted">
            <strong className="font-medium text-ink">
              Recebeu proposta PJ?
            </strong>{' '}
            Compare este salário CLT com um contrato CNPJ no{' '}
            <a href="/clt-vs-pj" className="font-semibold text-navy underline">
              Comparador CLT vs. PJ →
            </a>
          </aside>
        </div>
      </div>

      {/* Barra Fixa Mobile */}
      <div className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-divider bg-surface/95 px-4 py-2.5 shadow-lg backdrop-blur-xs lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div>
            <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-navy">
              Salário Líquido
            </span>
            <span className="block font-mono text-sm font-bold tabular-nums text-ink">
              {formatBRL(result.netMonthly)}/mês
            </span>
          </div>
          <button
            type="button"
            onClick={scrollToReceipt}
            className="cursor-pointer rounded-md bg-navy px-3.5 py-2 font-mono text-xs font-semibold text-paper"
          >
            Ver holerite ▾
          </button>
        </div>
      </div>
    </div>
  );
}
