import {
  FATOR_R_THRESHOLD,
  MEI_PARAMS_2026,
  SIMPLES_ANEXO_III_2026,
  SIMPLES_ANEXO_V_2026,
} from '@/config/tax-tables';
import type {
  CalculatorMode,
  ComparisonInputs,
  ComparisonResult,
  MeiActivityType,
  PjTaxRegime,
} from '@/lib/calculators/clt-vs-pj/types';
import { CurrencyField } from './CurrencyField';
import { formatBRL, formatPercent } from './formatters';

interface EssentialInputsProps {
  inputs: ComparisonInputs;
  result: ComparisonResult;
  onModeChange: (mode: CalculatorMode) => void;
  onCltGrossChange: (value: number) => void;
  onPjGrossChange: (value: number) => void;
  onRegimeChange: (regime: PjTaxRegime) => void;
  onMeiActivityChange: (activity: MeiActivityType) => void;
  onCustomRateChange: (ratePercent: number) => void;
}

export function EssentialInputs({
  inputs,
  result,
  onModeChange,
  onCltGrossChange,
  onPjGrossChange,
  onRegimeChange,
  onMeiActivityChange,
  onCustomRateChange,
}: EssentialInputsProps) {
  const isReverseMode = inputs.mode !== 'compare';

  const regimeOptions: {
    id: PjTaxRegime;
    title: string;
    badge: string;
    description: string;
  }[] = [
    {
      id: 'simples_fator_r',
      title: 'Simples • Fator R',
      badge: `${formatPercent(SIMPLES_ANEXO_III_2026[0].nominalRate, 0)}+`,
      description: `Anexo III: define pró-labore de ${formatPercent(FATOR_R_THRESHOLD, 0)} para reduzir a alíquota de TI e serviços intelectuais.`,
    },
    {
      id: 'mei',
      title: 'MEI',
      badge: formatBRL(MEI_PARAMS_2026.dasByActivity[inputs.pj.meiActivity]),
      description: `Guia mensal fixa para atividades permitidas com faturamento de até ${formatBRL(MEI_PARAMS_2026.annualCeiling)}/ano.`,
    },
    {
      id: 'simples_anexo_v',
      title: 'Simples • Anexo V',
      badge: `${formatPercent(SIMPLES_ANEXO_V_2026[0].nominalRate, 1)}+`,
      description:
        'Sem Fator R: pró-labore de 1 salário mínimo e tributação direta pela tabela do Anexo V.',
    },
    {
      id: 'personalizado',
      title: 'Personalizado',
      badge: `${inputs.pj.customTaxRatePercent.toLocaleString('pt-BR')}%`,
      description:
        'Informe manualmente a alíquota efetiva orientada pelo seu contador (ex.: Lucro Presumido).',
    },
  ];

  const activeRegime =
    regimeOptions.find((opt) => opt.id === inputs.pj.regime) ??
    regimeOptions[0];

  return (
    <div className="ledger-card rounded-lg p-6 sm:p-8">
      {/* Abas Superiores: Modo de Operação */}
      <div
        role="tablist"
        aria-label="Modo de cálculo"
        className="grid grid-cols-2 gap-1.5 rounded-md border border-divider bg-paper p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={!isReverseMode}
          onClick={() => onModeChange('compare')}
          className={`cursor-pointer rounded px-3 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
            !isReverseMode
              ? 'border border-divider bg-surface text-ink shadow-2xs'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          Comparar Propostas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isReverseMode}
          onClick={() =>
            onModeChange(
              inputs.mode === 'reverse_pj_to_clt'
                ? 'reverse_pj_to_clt'
                : 'reverse_clt_to_pj',
            )
          }
          className={`cursor-pointer rounded px-3 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
            isReverseMode
              ? 'border border-divider bg-surface text-ink shadow-2xs'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          Descobrir Equivalente
        </button>
      </div>

      {/* Sub-seletor quando no Modo Reverso */}
      {isReverseMode && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-divider bg-paper px-4 py-3 text-xs">
          <span className="font-medium text-ink-muted">Direção:</span>
          <div className="inline-flex rounded border border-divider bg-surface p-0.5">
            <button
              type="button"
              onClick={() => onModeChange('reverse_clt_to_pj')}
              className={`cursor-pointer rounded-xs px-3 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                inputs.mode === 'reverse_clt_to_pj'
                  ? 'bg-navy text-paper'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              CLT → Meta PJ
            </button>
            <button
              type="button"
              onClick={() => onModeChange('reverse_pj_to_clt')}
              className={`cursor-pointer rounded-xs px-3 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                inputs.mode === 'reverse_pj_to_clt'
                  ? 'bg-moss text-paper'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              PJ → CLT Equiv.
            </button>
          </div>
        </div>
      )}

      {/* Entradas Principais: Salário CLT e Faturamento PJ */}
      <div className="mt-7 grid gap-6 sm:grid-cols-2">
        <CurrencyField
          id="input-clt-gross"
          label="Salário Bruto CLT"
          hint="Valor mensal na carteira"
          accent="navy"
          value={result.effectiveInputs.clt.grossMonthly}
          disabled={inputs.mode === 'reverse_pj_to_clt'}
          calculatedBadge={
            inputs.mode === 'reverse_pj_to_clt' ? 'Equivalente' : undefined
          }
          onChange={onCltGrossChange}
        />

        <CurrencyField
          id="input-pj-gross"
          label="Faturamento Mensal PJ"
          hint="Nota fiscal em mês cheio"
          accent="moss"
          value={result.effectiveInputs.pj.grossMonthly}
          disabled={inputs.mode === 'reverse_clt_to_pj'}
          calculatedBadge={
            inputs.mode === 'reverse_clt_to_pj' ? 'Meta PJ' : undefined
          }
          onChange={onPjGrossChange}
        />
      </div>

      {/* Seletor de Regime Tributário PJ (Limpo, sem parágrafos repetidos nos botões) */}
      <div className="mt-8 border-t border-divider pt-6">
        <span className="block text-sm font-semibold tracking-tight text-ink">
          Regime Tributário PJ
        </span>

        <div
          role="radiogroup"
          aria-label="Regime tributário PJ"
          className="mt-3 grid gap-3 sm:grid-cols-2"
        >
          {regimeOptions.map((option) => {
            const isSelected = inputs.pj.regime === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onRegimeChange(option.id)}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-md border px-4 py-3.5 text-left transition-all ${
                  isSelected
                    ? 'border-navy bg-navy-soft/55 ring-1 ring-navy'
                    : 'border-divider bg-paper/50 hover:border-divider-strong hover:bg-paper-muted/60'
                }`}
              >
                <span className="text-sm font-semibold text-ink">
                  {option.title}
                </span>
                <span
                  className={`shrink-0 rounded px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
                    isSelected
                      ? 'bg-navy text-paper'
                      : 'border border-divider bg-surface text-ink-muted'
                  }`}
                >
                  {option.badge}
                </span>
              </button>
            );
          })}
        </div>

        {/* Uma única linha explicativa apenas para o regime selecionado */}
        <p className="mt-3 text-xs leading-relaxed text-ink-muted">
          {activeRegime.description}
        </p>

        {/* Sub-opção contextual para MEI */}
        {inputs.pj.regime === 'mei' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-divider bg-paper px-4 py-3 text-xs">
            <span className="font-medium text-ink">Atividade MEI:</span>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'servicos', label: 'Serviços' },
                  { id: 'comercio', label: 'Comércio' },
                  { id: 'misto', label: 'Misto' },
                ] as const
              ).map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => onMeiActivityChange(act.id)}
                  className={`cursor-pointer rounded border px-3 py-1 font-mono text-[11px] transition-colors ${
                    inputs.pj.meiActivity === act.id
                      ? 'border-navy bg-navy text-paper'
                      : 'border-divider bg-surface text-ink-muted hover:text-ink'
                  }`}
                >
                  {act.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Sub-opção contextual para Alíquota Personalizada */}
        {inputs.pj.regime === 'personalizado' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-md border border-divider bg-paper px-4 py-3 text-xs">
            <label
              htmlFor="input-custom-tax-rate"
              className="font-semibold text-ink"
            >
              Alíquota efetiva sobre a nota (%)
            </label>
            <div className="flex w-28 items-center rounded border border-divider bg-surface focus-within:border-navy focus-within:ring-1 focus-within:ring-navy">
              <input
                id="input-custom-tax-rate"
                type="number"
                min={0}
                max={60}
                step={0.1}
                value={inputs.pj.customTaxRatePercent}
                onChange={(e) => {
                  const val = Number.parseFloat(e.target.value);
                  onCustomRateChange(
                    Number.isFinite(val) ? Math.min(Math.max(val, 0), 100) : 0,
                  );
                }}
                className="w-full bg-transparent px-3 py-2 font-mono text-sm font-semibold tabular-nums text-ink focus:outline-none"
              />
              <span className="pr-3 font-mono text-xs text-ink-muted">%</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
