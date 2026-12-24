import { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_COMPARISON_INPUTS,
  compareCltVsPj,
} from '@/lib/calculators/clt-vs-pj/engine';
import type {
  CalculatorMode,
  CltInputs,
  ComparisonInputs,
  MeiActivityType,
  PjInputs,
  PjTaxRegime,
} from '@/lib/calculators/clt-vs-pj/types';
import {
  parseInputsFromSearchParams,
  serializeInputsToSearchParams,
} from '@/lib/calculators/clt-vs-pj/url-state';
import { AdvancedAccordion } from './AdvancedAccordion';
import { EssentialInputs } from './EssentialInputs';
import { LedgerReceipt } from './LedgerReceipt';
import { formatBRL } from './formatters';

interface CltVsPjCalculatorProps {
  isEmbed?: boolean;
}

export function CltVsPjCalculator({ isEmbed = false }: CltVsPjCalculatorProps) {
  const [inputs, setInputs] = useState<ComparisonInputs>(
    DEFAULT_COMPARISON_INPUTS,
  );
  const [hasHydratedUrl, setHasHydratedUrl] = useState(false);
  const [isOpenBreakdown, setIsOpenBreakdown] = useState(false);

  // Lê parâmetros compartilhados da URL após montar no cliente
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.search) {
      setInputs(parseInputsFromSearchParams(window.location.search));
    }
    setHasHydratedUrl(true);
  }, []);

  // Mantém a query string sincronizada sem recarregar a página quando o usuário altera valores
  useEffect(() => {
    if (!hasHydratedUrl || typeof window === 'undefined') return;
    const isDefault =
      JSON.stringify(inputs) === JSON.stringify(DEFAULT_COMPARISON_INPUTS);

    const nextUrl = isDefault
      ? window.location.pathname
      : `${window.location.pathname}?${serializeInputsToSearchParams(inputs).toString()}`;

    window.history.replaceState(null, '', nextUrl);
  }, [inputs, hasHydratedUrl]);

  const result = useMemo(() => compareCltVsPj(inputs), [inputs]);

  const handleModeChange = (nextMode: CalculatorMode) => {
    setInputs((prev) => {
      // Ao voltar do modo reverso para comparar, fixa no input o valor equivalente que estava sendo exibido
      const currentCalc = compareCltVsPj(prev);
      return {
        mode: nextMode,
        clt: {
          ...prev.clt,
          grossMonthly: currentCalc.effectiveInputs.clt.grossMonthly,
        },
        pj: {
          ...prev.pj,
          grossMonthly: currentCalc.effectiveInputs.pj.grossMonthly,
        },
      };
    });
  };

  const handleRegimeChange = (nextRegime: PjTaxRegime) => {
    setInputs((prev) => {
      let nextAccounting = prev.pj.monthlyAccountingCost;
      const defaultSimplesAcc =
        DEFAULT_COMPARISON_INPUTS.pj.monthlyAccountingCost;

      if (nextRegime === 'mei' && prev.pj.monthlyAccountingCost === defaultSimplesAcc) {
        nextAccounting = 0;
      } else if (
        nextRegime !== 'mei' &&
        prev.pj.regime === 'mei' &&
        prev.pj.monthlyAccountingCost === 0
      ) {
        nextAccounting = defaultSimplesAcc;
      }

      return {
        ...prev,
        pj: {
          ...prev.pj,
          regime: nextRegime,
          monthlyAccountingCost: nextAccounting,
        },
      };
    });
  };

  const handleUpdateClt = (patch: Partial<CltInputs>) => {
    setInputs((prev) => ({
      ...prev,
      clt: { ...prev.clt, ...patch },
    }));
  };

  const handleUpdatePj = (patch: Partial<PjInputs>) => {
    setInputs((prev) => ({
      ...prev,
      pj: { ...prev.pj, ...patch },
    }));
  };

  const handleResetAdvanced = () => {
    const d = DEFAULT_COMPARISON_INPUTS;
    setInputs((prev) => ({
      ...prev,
      clt: {
        ...prev.clt,
        monthlyTaxFreeBenefits: d.clt.monthlyTaxFreeBenefits,
        companyHealthPlanValue: d.clt.companyHealthPlanValue,
        annualPlrGross: d.clt.annualPlrGross,
        dependents: d.clt.dependents,
        includeFgts: d.clt.includeFgts,
      },
      pj: {
        ...prev.pj,
        monthlyAccountingCost:
          prev.pj.regime === 'mei' ? 0 : d.pj.monthlyAccountingCost,
        monthlyPersonalBenefitsCost: d.pj.monthlyPersonalBenefitsCost,
        unpaidRestDaysPerYear: d.pj.unpaidRestDaysPerYear,
      },
    }));
  };

  const buildShareUrl = (pathOverride?: string): string => {
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://calcula-justo.peullopes1.workers.dev';
    const pathname =
      pathOverride ??
      (typeof window !== 'undefined' ? window.location.pathname : '/clt-vs-pj');
    const query = serializeInputsToSearchParams(inputs).toString();
    return `${origin}${pathname}${query ? `?${query}` : ''}`;
  };

  const handleCopyShareLink = async (): Promise<string> => {
    const shareUrl = buildShareUrl();
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(shareUrl);
    }
    return shareUrl;
  };

  const getEmbedUrl = (): string => buildShareUrl('/embed/clt-vs-pj');

  const scrollToReceipt = () => {
    setIsOpenBreakdown(true);
    const el = document.getElementById('recibo-resultado');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const absMonthlyDiff = Math.abs(result.monthlyDifferencePjMinusClt);

  return (
    <div className={isEmbed ? '' : 'pb-20 lg:pb-0'}>
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
        {/* Coluna Esquerda: Entradas Essenciais + Acordeão Avançado */}
        <div className="lg:col-span-7">
          <EssentialInputs
            inputs={inputs}
            result={result}
            onModeChange={handleModeChange}
            onCltGrossChange={(val) => handleUpdateClt({ grossMonthly: val })}
            onPjGrossChange={(val) => handleUpdatePj({ grossMonthly: val })}
            onRegimeChange={handleRegimeChange}
            onMeiActivityChange={(act: MeiActivityType) =>
              handleUpdatePj({ meiActivity: act })
            }
            onCustomRateChange={(rate) =>
              handleUpdatePj({ customTaxRatePercent: rate })
            }
          />

          <AdvancedAccordion
            inputs={inputs}
            onUpdateClt={handleUpdateClt}
            onUpdatePj={handleUpdatePj}
            onResetAdvanced={handleResetAdvanced}
          />
        </div>

        {/* Coluna Direita Sticky: Veredito & Recibo Contábil */}
        <div className="lg:sticky lg:top-6 lg:col-span-5">
          <LedgerReceipt
            result={result}
            isOpenBreakdown={isOpenBreakdown}
            onToggleBreakdown={() => setIsOpenBreakdown((prev) => !prev)}
            onCopyShareLink={handleCopyShareLink}
            getEmbedUrl={getEmbedUrl}
            isEmbed={isEmbed}
          />
        </div>
      </div>

      {/* Barra Compacta Fixa no Mobile (< 1024px) */}
      {!isEmbed && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-divider bg-surface/95 px-4 py-2.5 shadow-lg backdrop-blur-xs lg:hidden">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            <div className="min-w-0">
              {result.mode === 'compare' ? (
                result.winner === 'pj' ? (
                  <>
                    <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-moss">
                      PJ compensa mais
                    </span>
                    <span className="block truncate font-mono text-sm font-bold tabular-nums text-ink">
                      +{formatBRL(absMonthlyDiff)}/mês líquidos
                    </span>
                  </>
                ) : result.winner === 'clt' ? (
                  <>
                    <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-navy">
                      CLT compensa mais
                    </span>
                    <span className="block truncate font-mono text-sm font-bold tabular-nums text-ink">
                      +{formatBRL(absMonthlyDiff)}/mês no pacote
                    </span>
                  </>
                ) : (
                  <>
                    <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                      Resultado
                    </span>
                    <span className="block truncate font-mono text-sm font-bold text-ink">
                      Empate técnico
                    </span>
                  </>
                )
              ) : result.mode === 'reverse_clt_to_pj' ? (
                <>
                  <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-moss">
                    Meta PJ Equivalente
                  </span>
                  <span className="block truncate font-mono text-sm font-bold tabular-nums text-ink">
                    {formatBRL(result.pj.proposedGrossMonthly)}/mês
                  </span>
                </>
              ) : (
                <>
                  <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-navy">
                    Salário CLT Equivalente
                  </span>
                  <span className="block truncate font-mono text-sm font-bold tabular-nums text-ink">
                    {formatBRL(result.clt.grossMonthly)}/mês
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={scrollToReceipt}
              className="shrink-0 cursor-pointer rounded-md bg-navy px-3.5 py-2 font-mono text-xs font-semibold text-paper transition-opacity hover:opacity-90"
            >
              Ver conta ▾
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
