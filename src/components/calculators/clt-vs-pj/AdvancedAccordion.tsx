import { useState } from 'react';
import { FGTS_RATE, IRRF_MONTHLY_PARAMS_2026 } from '@/config/tax-tables';
import { DEFAULT_COMPARISON_INPUTS } from '@/lib/calculators/clt-vs-pj/engine';
import type {
  CltInputs,
  ComparisonInputs,
  PjInputs,
} from '@/lib/calculators/clt-vs-pj/types';
import { CurrencyField } from './CurrencyField';
import { formatPercent } from './formatters';

interface AdvancedAccordionProps {
  inputs: ComparisonInputs;
  onUpdateClt: (patch: Partial<CltInputs>) => void;
  onUpdatePj: (patch: Partial<PjInputs>) => void;
  onResetAdvanced: () => void;
}

const REST_DAYS_PRESETS = [0, 15, 20, 30] as const;

export function AdvancedAccordion({
  inputs,
  onUpdateClt,
  onUpdatePj,
  onResetAdvanced,
}: AdvancedAccordionProps) {
  const [isOpen, setIsOpen] = useState(false);

  const d = DEFAULT_COMPARISON_INPUTS;
  const hasCustomAdvanced =
    inputs.clt.monthlyTaxFreeBenefits !== d.clt.monthlyTaxFreeBenefits ||
    inputs.clt.companyHealthPlanValue !== d.clt.companyHealthPlanValue ||
    inputs.clt.annualPlrGross !== d.clt.annualPlrGross ||
    inputs.clt.dependents !== d.clt.dependents ||
    inputs.clt.includeFgts !== d.clt.includeFgts ||
    inputs.pj.monthlyAccountingCost !== d.pj.monthlyAccountingCost ||
    inputs.pj.monthlyPersonalBenefitsCost !== d.pj.monthlyPersonalBenefitsCost ||
    inputs.pj.unpaidRestDaysPerYear !== d.pj.unpaidRestDaysPerYear;

  return (
    <div className="mt-6 rounded-lg border border-divider bg-surface">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-paper-muted/40 sm:px-8"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-sm font-semibold text-ink">
              Benefícios, saúde, férias e FGTS
            </span>
            {hasCustomAdvanced && (
              <span className="rounded bg-navy-soft px-2 py-0.5 font-mono text-[10px] font-medium uppercase text-navy">
                Personalizado
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-ink-subtle">
            {hasCustomAdvanced
              ? 'Valores avançados ajustados manualmente'
              : 'Pré-preenchido com médias realistas — clique para personalizar'}
          </p>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded border border-divider bg-paper px-3 py-1.5 font-mono text-xs font-medium text-ink">
          <span>{isOpen ? 'Fechar' : 'Ajustar'}</span>
          <span
            aria-hidden="true"
            className={`inline-block transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
          >
            ▾
          </span>
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-divider px-6 py-7 sm:px-8">
          <div className="grid gap-8 md:grid-cols-2">
            {/* Coluna 1: Ajustes do Pacote CLT */}
            <div className="space-y-6">
              <h3 className="border-b border-divider pb-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-navy">
                Pacote CLT
              </h3>

              <CurrencyField
                id="adv-clt-benefits"
                label="VR / VA e auxílios (mês)"
                hint="Benefícios livres de impostos"
                accent="navy"
                value={inputs.clt.monthlyTaxFreeBenefits}
                onChange={(val) => onUpdateClt({ monthlyTaxFreeBenefits: val })}
              />

              <CurrencyField
                id="adv-clt-health"
                label="Plano de saúde da empresa (mês)"
                hint="Custo equivalente contratado por fora"
                accent="navy"
                value={inputs.clt.companyHealthPlanValue}
                onChange={(val) => onUpdateClt({ companyHealthPlanValue: val })}
              />

              <CurrencyField
                id="adv-clt-plr"
                label="PLR ou bônus anual bruto"
                hint="Tabela exclusiva de PLR (sem INSS)"
                accent="navy"
                value={inputs.clt.annualPlrGross}
                onChange={(val) => onUpdateClt({ annualPlrGross: val })}
              />

              {/* Dependentes IRRF */}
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
                      onUpdateClt({
                        dependents: Math.max(0, inputs.clt.dependents - 1),
                      })
                    }
                    className="cursor-pointer px-3 py-1.5 font-mono text-sm font-bold text-ink-muted hover:bg-paper-muted hover:text-ink"
                  >
                    −
                  </button>
                  <span className="min-w-9 text-center font-mono text-sm font-semibold tabular-nums text-ink">
                    {inputs.clt.dependents}
                  </span>
                  <button
                    type="button"
                    aria-label="Aumentar dependentes"
                    onClick={() =>
                      onUpdateClt({
                        dependents: Math.min(20, inputs.clt.dependents + 1),
                      })
                    }
                    className="cursor-pointer px-3 py-1.5 font-mono text-sm font-bold text-ink-muted hover:bg-paper-muted hover:text-ink"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Toggle FGTS */}
              <label className="flex cursor-pointer items-start gap-3 rounded-md border border-divider bg-paper px-4 py-3.5">
                <input
                  type="checkbox"
                  checked={inputs.clt.includeFgts}
                  onChange={(e) =>
                    onUpdateClt({ includeFgts: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 accent-navy"
                />
                <span className="text-xs leading-relaxed">
                  <strong className="block text-sm text-ink">
                    Incluir FGTS ({formatPercent(FGTS_RATE, 0)}) no ganho real
                  </strong>
                  <span className="mt-0.5 block text-ink-muted">
                    Considera os depósitos mensais, de férias e do 13º como
                    patrimônio seu.
                  </span>
                </span>
              </label>
            </div>

            {/* Coluna 2: Custos e Férias PJ */}
            <div className="space-y-6">
              <h3 className="border-b border-divider pb-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-moss">
                Custos e Férias PJ
              </h3>

              <CurrencyField
                id="adv-pj-accounting"
                label="Contabilidade (mês)"
                hint="Paga nos 12 meses (MEI pode ser R$ 0)"
                accent="moss"
                value={inputs.pj.monthlyAccountingCost}
                onChange={(val) => onUpdatePj({ monthlyAccountingCost: val })}
              />

              <CurrencyField
                id="adv-pj-benefits"
                label="Plano de saúde / custos próprios (mês)"
                hint="Despesas pagas do bolso nos 12 meses"
                accent="moss"
                value={inputs.pj.monthlyPersonalBenefitsCost}
                onChange={(val) =>
                  onUpdatePj({ monthlyPersonalBenefitsCost: val })
                }
              />

              {/* Dias de descanso não remunerados no PJ */}
              <div className="rounded-md border border-divider bg-paper p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="adv-pj-rest-days"
                    className="text-sm font-semibold text-ink"
                  >
                    Férias sem faturar (ano)
                  </label>
                  <span className="font-mono text-xs font-bold tabular-nums text-moss">
                    {inputs.pj.unpaidRestDaysPerYear} dias
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                  30 dias sem faturar equivalem a 11 meses de nota fiscal no
                  ano. Se tiver descanso remunerado, use 0 dias.
                </p>

                <div className="mt-4 grid grid-cols-4 gap-2">
                  {REST_DAYS_PRESETS.map((days) => {
                    const isSelected = inputs.pj.unpaidRestDaysPerYear === days;
                    return (
                      <button
                        key={days}
                        type="button"
                        onClick={() =>
                          onUpdatePj({ unpaidRestDaysPerYear: days })
                        }
                        className={`cursor-pointer rounded border py-2 text-center font-mono text-xs font-medium tabular-nums transition-colors ${
                          isSelected
                            ? 'border-moss bg-moss text-paper'
                            : 'border-divider bg-surface text-ink-muted hover:text-ink'
                        }`}
                      >
                        {days}d
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-divider/70 pt-3.5">
                  <span className="text-xs font-medium text-ink-muted">
                    Ajuste manual (dias)
                  </span>
                  <div className="inline-flex shrink-0 items-center rounded border border-divider bg-surface focus-within:border-moss focus-within:ring-1 focus-within:ring-moss">
                    <button
                      type="button"
                      aria-label="Diminuir dias de descanso"
                      onClick={() =>
                        onUpdatePj({
                          unpaidRestDaysPerYear: Math.max(
                            0,
                            inputs.pj.unpaidRestDaysPerYear - 1,
                          ),
                        })
                      }
                      className="cursor-pointer px-3 py-1.5 font-mono text-sm font-bold text-ink-muted hover:bg-paper-muted hover:text-ink"
                    >
                      −
                    </button>
                    <input
                      id="adv-pj-rest-days"
                      type="text"
                      inputMode="numeric"
                      value={inputs.pj.unpaidRestDaysPerYear}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '');
                        const val =
                          digits === '' ? 0 : Number.parseInt(digits, 10);
                        onUpdatePj({
                          unpaidRestDaysPerYear: Math.min(Math.max(val, 0), 120),
                        });
                      }}
                      aria-label="Quantidade personalizada de dias de descanso no ano"
                      className="w-12 bg-transparent py-1.5 text-center font-mono text-sm font-semibold tabular-nums text-ink focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label="Aumentar dias de descanso"
                      onClick={() =>
                        onUpdatePj({
                          unpaidRestDaysPerYear: Math.min(
                            120,
                            inputs.pj.unpaidRestDaysPerYear + 1,
                          ),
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
          </div>

          {hasCustomAdvanced && (
            <div className="mt-7 flex justify-end border-t border-divider pt-4">
              <button
                type="button"
                onClick={onResetAdvanced}
                className="cursor-pointer font-mono text-xs text-terracotta hover:underline"
              >
                Restaurar valores padrão
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
