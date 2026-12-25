import { useMemo, useState } from 'react';
import { SEGURO_DESEMPREGO_2026 } from '@/config/tax-tables';
import {
  DEFAULT_SEGURO_DESEMPREGO_INPUTS,
  calculateSeguroDesemprego,
} from '@/lib/calculators/seguro-desemprego/engine';
import type {
  SeguroDesempregoInputs,
  UnemploymentRequestCount,
} from '@/lib/calculators/seguro-desemprego/types';
import { CurrencyField } from '@/components/calculators/clt-vs-pj/CurrencyField';
import { formatBRL } from '@/components/calculators/clt-vs-pj/formatters';
import { PrintReceiptButton } from '@/components/calculators/shared/PrintReceiptButton';

const MONTHS_PRESETS = [6, 12, 18, 24] as const;

export function SeguroDesempregoCalculator() {
  const [inputs, setInputs] = useState<SeguroDesempregoInputs>(
    DEFAULT_SEGURO_DESEMPREGO_INPUTS,
  );
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);

  const result = useMemo(() => calculateSeguroDesemprego(inputs), [inputs]);

  const update = (patch: Partial<SeguroDesempregoInputs>) => {
    setInputs((prev) => ({ ...prev, ...patch }));
  };

  const scrollToReceipt = () => {
    setIsBreakdownOpen(true);
    const el = document.getElementById('seguro-resultado');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="pb-20 lg:pb-0">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
        {/* Coluna Esquerda */}
        <div className="no-print lg:col-span-7">
          <div className="ledger-card rounded-lg p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-ink">
                Salários antes da demissão
              </span>
              <button
                type="button"
                onClick={() =>
                  update({
                    useSingleAverageSalary: !inputs.useSingleAverageSalary,
                  })
                }
                className="cursor-pointer font-mono text-xs font-medium text-navy underline"
              >
                {inputs.useSingleAverageSalary
                  ? 'Informar os 3 últimos salários separados'
                  : 'Usar apenas 1 salário médio'}
              </button>
            </div>

            {inputs.useSingleAverageSalary ? (
              <div className="mt-4">
                <CurrencyField
                  id="input-sd-avg"
                  label="Média dos últimos 3 salários brutos"
                  hint="Ou informe seu último salário bruto mensal se era fixo"
                  accent="navy"
                  value={inputs.averageSalary}
                  onChange={(val) => update({ averageSalary: val })}
                />
              </div>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <CurrencyField
                  id="input-sd-m1"
                  label="Antepenúltimo mês"
                  accent="navy"
                  value={inputs.salaryMonth1}
                  onChange={(val) => update({ salaryMonth1: val })}
                />
                <CurrencyField
                  id="input-sd-m2"
                  label="Penúltimo mês"
                  accent="navy"
                  value={inputs.salaryMonth2}
                  onChange={(val) => update({ salaryMonth2: val })}
                />
                <CurrencyField
                  id="input-sd-m3"
                  label="Último mês"
                  accent="navy"
                  value={inputs.salaryMonth3}
                  onChange={(val) => update({ salaryMonth3: val })}
                />
              </div>
            )}

            {/* Quantas vezes já solicitou */}
            <div className="mt-8 border-t border-divider pt-6">
              <span className="block text-sm font-semibold text-ink">
                Qual vez você está solicitando o Seguro-Desemprego?
              </span>
              <div className="mt-3 grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 1, label: '1ª vez', sub: 'mín. 12 meses' },
                    { id: 2, label: '2ª vez', sub: 'mín. 9 meses' },
                    { id: 3, label: '3ª vez ou +', sub: 'mín. 6 meses' },
                  ] as {
                    id: UnemploymentRequestCount;
                    label: string;
                    sub: string;
                  }[]
                ).map((item) => {
                  const isSelected = inputs.requestCount === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => update({ requestCount: item.id })}
                      className={`cursor-pointer rounded-md border px-3 py-3 text-center transition-colors ${
                        isSelected
                          ? 'border-navy bg-navy-soft/60 ring-1 ring-navy'
                          : 'border-divider bg-paper hover:bg-paper-muted/60'
                      }`}
                    >
                      <span className="block text-sm font-semibold text-ink">
                        {item.label}
                      </span>
                      <span className="mt-0.5 block font-mono text-[10px] text-ink-muted">
                        {item.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Meses trabalhados */}
            <div className="mt-7 border-t border-divider pt-6">
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="input-sd-months"
                  className="text-sm font-semibold text-ink"
                >
                  Meses trabalhados com carteira assinada (últimos 36 meses)
                </label>
                <span className="font-mono text-xs font-bold tabular-nums text-navy">
                  {inputs.monthsWorked} meses
                </span>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-2">
                {MONTHS_PRESETS.map((m) => {
                  const isSelected = inputs.monthsWorked === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => update({ monthsWorked: m })}
                      className={`cursor-pointer rounded border py-2 font-mono text-xs font-medium tabular-nums transition-colors ${
                        isSelected
                          ? 'border-navy bg-navy text-paper'
                          : 'border-divider bg-paper text-ink-muted hover:text-ink'
                      }`}
                    >
                      {m}m
                    </button>
                  );
                })}
              </div>

              <div className="mt-3.5 flex items-center justify-between gap-3 rounded-md border border-divider bg-paper px-4 py-2.5">
                <span className="text-xs font-medium text-ink-muted">
                  Ajustar quantidade exata de meses
                </span>
                <div className="inline-flex shrink-0 items-center rounded border border-divider bg-surface">
                  <button
                    type="button"
                    aria-label="Diminuir meses"
                    onClick={() =>
                      update({
                        monthsWorked: Math.max(1, inputs.monthsWorked - 1),
                      })
                    }
                    className="cursor-pointer px-3 py-1 font-mono text-sm font-bold text-ink-muted hover:bg-paper-muted hover:text-ink"
                  >
                    −
                  </button>
                  <input
                    id="input-sd-months"
                    type="text"
                    inputMode="numeric"
                    value={inputs.monthsWorked}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '');
                      const val =
                        digits === '' ? 0 : Number.parseInt(digits, 10);
                      update({ monthsWorked: Math.min(Math.max(val, 0), 120) });
                    }}
                    className="w-12 bg-transparent py-1 text-center font-mono text-sm font-semibold tabular-nums text-ink focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Aumentar meses"
                    onClick={() =>
                      update({
                        monthsWorked: Math.min(120, inputs.monthsWorked + 1),
                      })
                    }
                    className="cursor-pointer px-3 py-1 font-mono text-sm font-bold text-ink-muted hover:bg-paper-muted hover:text-ink"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Coluna Direita Sticky */}
        <div
          id="seguro-resultado"
          className="print-receipt scroll-mt-8 lg:sticky lg:top-6 lg:col-span-5"
        >
          <div
            className={`ledger-card rounded-lg border-t-4 p-6 sm:p-8 ${
              result.isEligible ? 'border-t-moss' : 'border-t-terracotta'
            }`}
          >
            {result.isEligible ? (
              <div className="border-b border-divider pb-6">
                <span className="inline-flex items-center gap-1.5 rounded bg-moss-soft px-2.5 py-1 font-mono text-xs font-semibold text-moss">
                  <span>●</span>
                  <span>{result.installmentsCount} parcelas liberadas</span>
                </span>

                <p className="mt-3.5 font-serif text-3xl font-bold tracking-tight text-ink">
                  {formatBRL(result.installmentValue)}
                  <span className="ml-1 text-base font-normal text-ink-muted">
                    /parcela
                  </span>
                </p>

                <p className="mt-2 font-mono text-xs tabular-nums text-ink-muted">
                  Total acumulado:{' '}
                  <strong className="text-moss">
                    {formatBRL(result.totalBenefitValue)}
                  </strong>{' '}
                  (isento de IR)
                </p>
              </div>
            ) : (
              <div className="border-b border-divider pb-6">
                <span className="inline-flex items-center gap-1.5 rounded bg-terracotta-soft px-2.5 py-1 font-mono text-xs font-semibold text-terracotta">
                  <span>▲</span>
                  <span>Carência mínima não atingida</span>
                </span>
                <p className="mt-3 text-sm leading-relaxed text-ink">
                  {result.ineligibilityReason ??
                    'Informe uma média salarial válida para simular.'}
                </p>
                {result.installmentValue > 0 && (
                  <p className="mt-2 font-mono text-xs text-ink-muted">
                    Valor estimado da parcela caso elegível:{' '}
                    {formatBRL(result.installmentValue)}
                  </p>
                )}
              </div>
            )}

            {/* Resumo Técnico */}
            <div className="space-y-3 border-b border-divider py-6 font-mono text-xs tabular-nums">
              <div className="flex justify-between gap-2">
                <span className="text-ink-muted">Média salarial apurada</span>
                <span className="font-semibold text-ink">
                  {formatBRL(result.effectiveAverageSalary)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-ink-muted">Faixa aplicada (MTE 2026)</span>
                <span className="font-semibold text-navy">
                  {result.floorApplied
                    ? 'Piso Nacional (1 SM)'
                    : result.ceilingApplied
                      ? 'Teto Máximo'
                      : `${result.bracketApplied}ª Faixa`}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-ink-muted">Quantidade de cotas</span>
                <span className="font-semibold text-moss">
                  {result.installmentsCount}x de{' '}
                  {formatBRL(result.installmentValue)}
                </span>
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
                    ? 'Ocultar regra aplicada'
                    : 'Ver regra passo a passo'}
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
                <div className="mt-4 space-y-2.5 rounded-md border border-divider bg-paper/70 p-5 font-mono text-[11px] leading-relaxed tabular-nums text-ink-muted">
                  <p>
                    • <strong>Média dos 3 salários:</strong>{' '}
                    {formatBRL(result.effectiveAverageSalary)}
                  </p>
                  {result.bracketApplied === 1 && (
                    <p>
                      • <strong>Regra 1ª faixa:</strong> 80% da média salarial,
                      garantido o piso de{' '}
                      {formatBRL(SEGURO_DESEMPREGO_2026.floorAmount)}.
                    </p>
                  )}
                  {result.bracketApplied === 2 && (
                    <p>
                      • <strong>Regra 2ª faixa:</strong>{' '}
                      {formatBRL(SEGURO_DESEMPREGO_2026.bracket2BaseAmount)} +
                      50% do que exceder{' '}
                      {formatBRL(SEGURO_DESEMPREGO_2026.bracket1Limit)}.
                    </p>
                  )}
                  {result.bracketApplied === 3 && (
                    <p>
                      • <strong>Regra 3ª faixa:</strong> Acima de{' '}
                      {formatBRL(SEGURO_DESEMPREGO_2026.bracket2Limit)}, aplica
                      o teto oficial de{' '}
                      {formatBRL(SEGURO_DESEMPREGO_2026.ceilingAmount)}.
                    </p>
                  )}
                  <p>
                    • <strong>Impostos:</strong> Benefício 100% isento de IRRF
                    (Lei nº 8.541/1992).
                  </p>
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
              {result.isEligible
                ? `${result.installmentsCount}x Seguro-Desemprego`
                : 'Carência não atingida'}
            </span>
            <span className="block font-mono text-sm font-bold tabular-nums text-ink">
              {result.isEligible
                ? `${formatBRL(result.installmentValue)}/mês`
                : 'Ver requisitos'}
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
