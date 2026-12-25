import { useMemo, useState } from 'react';
import { IRRF_MONTHLY_PARAMS_2026 } from '@/config/tax-tables';
import {
  DEFAULT_FERIAS_CLT_INPUTS,
  calculateFeriasClt,
} from '@/lib/calculators/ferias-clt/engine';
import type { FeriasCltInputs } from '@/lib/calculators/ferias-clt/types';
import { CurrencyField } from '@/components/calculators/clt-vs-pj/CurrencyField';
import { formatBRL } from '@/components/calculators/clt-vs-pj/formatters';
import { PrintReceiptButton } from '@/components/calculators/shared/PrintReceiptButton';

const DAYS_OPTIONS = [15, 20, 30] as const;

export function FeriasCltCalculator() {
  const [inputs, setInputs] = useState<FeriasCltInputs>(
    DEFAULT_FERIAS_CLT_INPUTS,
  );
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);

  const result = useMemo(() => calculateFeriasClt(inputs), [inputs]);

  const update = (patch: Partial<FeriasCltInputs>) => {
    setInputs((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleSellOneThird = (checked: boolean) => {
    setInputs((prev) => ({
      ...prev,
      sellOneThird: checked,
      vacationDays: checked
        ? Math.min(prev.vacationDays, 20)
        : prev.vacationDays === 20
          ? 30
          : prev.vacationDays,
    }));
  };

  const hasCustomAdvanced =
    inputs.averageAdditions > 0 ||
    inputs.dependents > 0 ||
    inputs.advanceThirteenthFirstInstallment;

  const scrollToReceipt = () => {
    setIsBreakdownOpen(true);
    const el = document.getElementById('ferias-resultado');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="pb-20 lg:pb-0">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
        {/* Coluna Esquerda */}
        <div className="no-print lg:col-span-7">
          <div className="ledger-card rounded-lg p-6 sm:p-8">
            <CurrencyField
              id="input-ferias-gross"
              label="Salário Bruto Mensal (CLT)"
              hint="Salário base na carteira"
              accent="navy"
              value={inputs.grossMonthly}
              onChange={(val) => update({ grossMonthly: val })}
            />

            {/* Toggle Vender 1/3 (Abono Pecuniário) */}
            <div className="mt-7 border-t border-divider pt-6">
              <label className="flex cursor-pointer items-start gap-3 rounded-md border border-divider bg-paper px-4 py-4">
                <input
                  type="checkbox"
                  checked={inputs.sellOneThird}
                  onChange={(e) => handleToggleSellOneThird(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-moss"
                />
                <span className="text-xs leading-relaxed">
                  <strong className="block text-sm text-ink">
                    Vender 1/3 das férias (abono pecuniário de 10 dias)
                  </strong>
                  <span className="mt-0.5 block text-ink-muted">
                    Converte até 10 dias em dinheiro + 1/3 extra totalmente{' '}
                    <strong>isentos de INSS e IRRF</strong>.
                  </span>
                </span>
              </label>
            </div>

            {/* Dias de Descanso */}
            <div className="mt-6">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-ink">
                  Dias de férias descansados
                </span>
                <span className="font-mono text-xs font-bold tabular-nums text-navy">
                  {result.vacationDays} dias
                  {result.soldDays > 0
                    ? ` + ${result.soldDays} vendidos`
                    : ''}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2.5">
                {DAYS_OPTIONS.map((days) => {
                  const isDisabled = inputs.sellOneThird && days > 20;
                  const isSelected = result.vacationDays === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => update({ vacationDays: days })}
                      className={`rounded-md border py-2.5 font-mono text-xs font-semibold tabular-nums transition-colors ${
                        isDisabled
                          ? 'cursor-not-allowed border-divider bg-paper-muted/50 text-ink-subtle/50'
                          : isSelected
                            ? 'cursor-pointer border-navy bg-navy text-paper'
                            : 'cursor-pointer border-divider bg-paper text-ink-muted hover:text-ink'
                      }`}
                    >
                      {days} dias
                    </button>
                  );
                })}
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
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-sm font-semibold text-ink">
                    Adiantamento do 13º, horas extras e dependentes
                  </span>
                  {hasCustomAdvanced && (
                    <span className="rounded bg-navy-soft px-2 py-0.5 font-mono text-[10px] font-medium uppercase text-navy">
                      Ativo
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-ink-subtle">
                  Opcional — personalize médias variáveis e 1ª parcela do 13º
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
                    checked={inputs.advanceThirteenthFirstInstallment}
                    onChange={(e) =>
                      update({
                        advanceThirteenthFirstInstallment: e.target.checked,
                      })
                    }
                    className="mt-0.5 h-4 w-4 accent-navy"
                  />
                  <span className="text-xs leading-relaxed">
                    <strong className="block text-sm text-ink">
                      Adiantar 1ª parcela do 13º salário (50%)
                    </strong>
                    <span className="mt-0.5 block text-ink-muted">
                      Paga metade do salário bruto junto às férias sem desconto
                      de INSS ou IRRF agora (os descontos ficam para novembro/dezembro).
                    </span>
                  </span>
                </label>

                <CurrencyField
                  id="input-ferias-additions"
                  label="Média mensal de horas extras / adicionais"
                  hint="Comissões, adicional noturno ou periculosidade"
                  accent="navy"
                  value={inputs.averageAdditions}
                  onChange={(val) => update({ averageAdditions: val })}
                />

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

        {/* Coluna Direita Sticky: Recibo de Férias */}
        <div
          id="ferias-resultado"
          className="print-receipt scroll-mt-8 lg:sticky lg:top-6 lg:col-span-5"
        >
          <div className="ledger-card rounded-lg border-t-4 border-t-moss p-6 sm:p-8">
            <div className="border-b border-divider pb-6">
              <span className="inline-flex items-center gap-1.5 rounded bg-moss-soft px-2.5 py-1 font-mono text-xs font-semibold text-moss">
                <span>●</span>
                <span>Valor Líquido das Férias</span>
              </span>

              <p className="mt-3.5 font-serif text-3xl font-bold tracking-tight text-ink">
                {formatBRL(result.totalNetPayout)}
              </p>

              <p className="mt-2 font-mono text-xs tabular-nums text-ink-muted">
                Bruto total: {formatBRL(result.totalGrossCredits)} • Descontos:{' '}
                <span className="text-terracotta">
                  -{formatBRL(result.totalDiscounts)}
                </span>
              </p>
            </div>

            {/* Resumo das Parcelas */}
            <div className="space-y-3 border-b border-divider py-6 font-mono text-xs tabular-nums">
              <div className="flex justify-between gap-2">
                <span className="text-ink-muted">
                  Férias ({result.vacationDays}d) + 1/3 líquidas
                </span>
                <span className="font-semibold text-navy">
                  {formatBRL(result.netVacationOnly)}
                </span>
              </div>

              {result.abonoTotalTaxFree > 0 && (
                <div className="flex justify-between gap-2">
                  <span className="text-ink-muted">
                    Abono ({result.soldDays}d) + 1/3 (isento)
                  </span>
                  <span className="font-semibold text-moss">
                    +{formatBRL(result.abonoTotalTaxFree)}
                  </span>
                </div>
              )}

              {result.thirteenthAdvance > 0 && (
                <div className="flex justify-between gap-2">
                  <span className="text-ink-muted">Adiantamento 13º (50%)</span>
                  <span className="font-semibold text-ink">
                    +{formatBRL(result.thirteenthAdvance)}
                  </span>
                </div>
              )}
            </div>

            {/* Comparativo Rápido: Vender 10 dias */}
            {result.baseSalary > 0 && (
              <div className="border-b border-divider py-5 text-xs leading-relaxed text-ink-muted">
                <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Comparativo • Venda de 10 dias
                </span>
                <p className="mt-1">
                  Vender 10 dias gera{' '}
                  <strong className="font-mono text-moss">
                    +{formatBRL(result.netGainFromSelling10Days)}
                  </strong>{' '}
                  a mais no recibo de férias em relação a descansar os 30 dias
                  (além dos 10 dias que você trabalhará normalmente no mês).
                </p>
              </div>
            )}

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
                    ? 'Ocultar recibo detalhado'
                    : 'Ver recibo passo a passo'}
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
                      Férias gozadas ({result.vacationDays} dias)
                    </span>
                    <span className="text-ink">
                      {formatBRL(result.vacationDaysGross)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-muted">
                      (+) 1/3 constitucional sobre férias
                    </span>
                    <span className="text-ink">
                      {formatBRL(result.vacationConstitutionalThird)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 text-terracotta">
                    <span>(-) INSS sobre férias</span>
                    <span>- {formatBRL(result.inss)}</span>
                  </div>
                  <div className="flex justify-between gap-2 text-terracotta">
                    <span>
                      (-) IRRF sobre férias (
                      {result.irrfDetail.deductionMethod === 'simplificado'
                        ? 'simplificado'
                        : 'legal'}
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

                  {result.soldDays > 0 && (
                    <>
                      <div className="flex justify-between gap-2 border-t border-dashed border-divider pt-2 text-moss">
                        <span>
                          (+) Abono pecuniário ({result.soldDays}d — isento)
                        </span>
                        <span>{formatBRL(result.abonoGross)}</span>
                      </div>
                      <div className="flex justify-between gap-2 text-moss">
                        <span>(+) 1/3 sobre abono (isento)</span>
                        <span>
                          {formatBRL(result.abonoConstitutionalThird)}
                        </span>
                      </div>
                    </>
                  )}

                  {result.thirteenthAdvance > 0 && (
                    <div className="flex justify-between gap-2 border-t border-dashed border-divider pt-2">
                      <span className="text-ink-muted">
                        (+) 1ª parcela do 13º salário
                      </span>
                      <span className="text-ink">
                        {formatBRL(result.thirteenthAdvance)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between gap-2 border-t border-divider pt-2.5 text-xs font-bold text-moss">
                    <span>(=) Total Líquido a Receber</span>
                    <span>{formatBRL(result.totalNetPayout)}</span>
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
              Férias Líquidas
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
            Ver recibo ▾
          </button>
        </div>
      </div>
    </div>
  );
}
