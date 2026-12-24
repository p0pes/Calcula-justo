import { useState } from 'react';
import type { ComparisonResult } from '@/lib/calculators/clt-vs-pj/types';
import { ContextualSlot } from '@/components/monetization/ContextualSlot';
import { formatBRL, formatPercent } from './formatters';

interface LedgerReceiptProps {
  result: ComparisonResult;
  isOpenBreakdown: boolean;
  onToggleBreakdown: () => void;
  onCopyShareLink: () => Promise<string>;
  getEmbedUrl: () => string;
  isEmbed?: boolean;
}

export function LedgerReceipt({
  result,
  isOpenBreakdown,
  onToggleBreakdown,
  onCopyShareLink,
  getEmbedUrl,
  isEmbed = false,
}: LedgerReceiptProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [showEmbedBox, setShowEmbedBox] = useState(false);
  const [copiedEmbed, setCopiedEmbed] = useState(false);

  const { clt, pj, winner, mode } = result;
  const absMonthlyDiff = Math.abs(result.monthlyDifferencePjMinusClt);
  const absAnnualDiff = Math.abs(result.annualDifferencePjMinusClt);

  const maxMonthlyNet = Math.max(clt.monthlyNetReal, pj.monthlyNetReal, 1);
  const cltBarWidth = Math.max(
    6,
    Math.round((clt.monthlyNetReal / maxMonthlyNet) * 100),
  );
  const pjBarWidth = Math.max(
    6,
    Math.round((pj.monthlyNetReal / maxMonthlyNet) * 100),
  );

  const topAccentClass =
    mode !== 'compare'
      ? 'border-t-4 border-t-moss'
      : winner === 'pj'
        ? 'border-t-4 border-t-moss'
        : winner === 'clt'
          ? 'border-t-4 border-t-navy'
          : 'border-t-4 border-t-divider-strong';

  const handleCopyLink = async () => {
    await onCopyShareLink();
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2400);
  };

  const embedIframeSnippet = `<iframe src="${getEmbedUrl()}" width="100%" height="740" style="border:1px solid #D6D3CD;border-radius:8px;" loading="lazy" title="Comparador CLT vs. PJ — Calcula-justo"></iframe>`;

  const handleCopyEmbed = async () => {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(embedIframeSnippet);
      setCopiedEmbed(true);
      window.setTimeout(() => setCopiedEmbed(false), 2400);
    }
  };

  const regimeLabelMap = {
    simples_fator_r: 'Simples Nacional • Anexo III (Fator R)',
    simples_anexo_v: 'Simples Nacional • Anexo V',
    mei: 'Microempreendedor Individual (MEI)',
    personalizado: `Personalizado (${result.effectiveInputs.pj.customTaxRatePercent.toLocaleString('pt-BR')}%)`,
  } as const;

  const multiplierText =
    clt.grossMonthly > 0 && pj.proposedGrossMonthly > 0
      ? `PJ = ${result.pjToCltGrossMultiplier.toLocaleString('pt-BR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}x CLT bruto`
      : null;

  return (
    <div id="recibo-resultado" className="scroll-mt-8">
      <div className={`ledger-card rounded-lg p-6 sm:p-8 ${topAccentClass}`}>
        {/* 1. Veredito Direto (Limpo e focado em 1 número principal) */}
        <div className="border-b border-divider pb-6">
          {mode === 'compare' ? (
            <div>
              {winner === 'pj' && (
                <>
                  <span className="inline-flex items-center gap-1.5 rounded bg-moss-soft px-2.5 py-1 font-mono text-xs font-semibold text-moss">
                    <span>●</span>
                    <span>PJ compensa mais</span>
                  </span>
                  <p className="mt-3.5 font-serif text-3xl font-bold tracking-tight text-ink">
                    +{formatBRL(absMonthlyDiff)}
                    <span className="ml-1 text-base font-normal text-ink-muted">
                      /mês
                    </span>
                  </p>
                  <p className="mt-2 font-mono text-xs tabular-nums text-ink-muted">
                    <strong className="text-moss">
                      +{formatBRL(absAnnualDiff)}/ano
                    </strong>
                    {multiplierText && <span> • {multiplierText}</span>}
                  </p>
                </>
              )}

              {winner === 'clt' && (
                <>
                  <span className="inline-flex items-center gap-1.5 rounded bg-navy-soft px-2.5 py-1 font-mono text-xs font-semibold text-navy">
                    <span>●</span>
                    <span>CLT compensa mais</span>
                  </span>
                  <p className="mt-3.5 font-serif text-3xl font-bold tracking-tight text-ink">
                    +{formatBRL(absMonthlyDiff)}
                    <span className="ml-1 text-base font-normal text-ink-muted">
                      /mês
                    </span>
                  </p>
                  <p className="mt-2 font-mono text-xs tabular-nums text-ink-muted">
                    <strong className="text-navy">
                      +{formatBRL(absAnnualDiff)}/ano
                    </strong>
                    {multiplierText && <span> • {multiplierText}</span>}
                  </p>
                </>
              )}

              {winner === 'tie' && (
                <>
                  <span className="inline-flex items-center gap-1.5 rounded bg-paper-muted px-2.5 py-1 font-mono text-xs font-semibold text-ink">
                    <span>=</span>
                    <span>Empate técnico</span>
                  </span>
                  <p className="mt-3.5 font-serif text-2xl font-bold tracking-tight text-ink">
                    Mesmo líquido mensal
                  </p>
                  {multiplierText && (
                    <p className="mt-2 font-mono text-xs text-ink-muted">
                      {multiplierText}
                    </p>
                  )}
                </>
              )}
            </div>
          ) : mode === 'reverse_clt_to_pj' ? (
            <div>
              <span className="inline-flex items-center gap-1.5 rounded bg-moss-soft px-2.5 py-1 font-mono text-xs font-semibold text-moss">
                <span>=</span>
                <span>Meta mensal no PJ</span>
              </span>
              <p className="mt-3.5 font-serif text-3xl font-bold tracking-tight text-ink">
                {formatBRL(pj.proposedGrossMonthly)}
                <span className="ml-1 text-base font-normal text-ink-muted">
                  /mês
                </span>
              </p>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                Valor bruto na nota para empatar os{' '}
                <strong className="font-mono text-ink">
                  {formatBRL(clt.monthlyNetReal)}/mês
                </strong>{' '}
                líquidos reais da CLT{multiplierText ? ` (${multiplierText})` : ''}.
              </p>
            </div>
          ) : (
            <div>
              <span className="inline-flex items-center gap-1.5 rounded bg-navy-soft px-2.5 py-1 font-mono text-xs font-semibold text-navy">
                <span>=</span>
                <span>Salário CLT equivalente</span>
              </span>
              <p className="mt-3.5 font-serif text-3xl font-bold tracking-tight text-ink">
                {formatBRL(clt.grossMonthly)}
                <span className="ml-1 text-base font-normal text-ink-muted">
                  /mês
                </span>
              </p>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                Salário bruto na carteira para entregar os mesmos{' '}
                <strong className="font-mono text-ink">
                  {formatBRL(pj.monthlyNetReal)}/mês
                </strong>{' '}
                líquidos reais do PJ.
              </p>
            </div>
          )}
        </div>

        {/* 2. Comparativo Visual Lado a Lado (Espaçado e fácil de escanear) */}
        <div className="space-y-6 border-b border-divider py-6">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-navy">
                Líquido Real CLT
              </span>
              <span className="font-mono text-lg font-bold tabular-nums text-navy">
                {formatBRL(clt.monthlyNetReal)}
              </span>
            </div>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-xs bg-paper-muted">
              <div
                className="h-full rounded-xs bg-navy transition-all duration-300"
                style={{ width: `${cltBarWidth}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-ink-subtle">
              Holerite comum:{' '}
              <span className="font-mono tabular-nums text-ink-muted">
                {formatBRL(clt.monthlyPayslipNet)}/mês
              </span>
            </p>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-moss">
                Líquido Real PJ
              </span>
              <span className="font-mono text-lg font-bold tabular-nums text-moss">
                {formatBRL(pj.monthlyNetReal)}
              </span>
            </div>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-xs bg-paper-muted">
              <div
                className="h-full rounded-xs bg-moss transition-all duration-300"
                style={{ width: `${pjBarWidth}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-ink-subtle">
              {pj.billedMonthsPerYear.toLocaleString('pt-BR', {
                maximumFractionDigits: 1,
              })}{' '}
              meses faturados/ano • Impostos:{' '}
              <span className="font-mono tabular-nums text-ink-muted">
                {formatBRL(pj.monthlyTaxesTotal)}/mês
              </span>
            </p>
          </div>
        </div>

        {/* 3. Alertas Fiscais e Trabalhistas */}
        {pj.alerts.length > 0 && (
          <div className="space-y-3 border-b border-divider py-5">
            {pj.alerts.map((alert) => {
              const isHighSeverity =
                alert.severity === 'critical' || alert.severity === 'warning';
              return (
                <div
                  key={alert.id}
                  className={`rounded-md border px-4 py-3 text-xs leading-relaxed ${
                    isHighSeverity
                      ? 'border-terracotta/45 bg-terracotta-soft text-ink'
                      : 'border-divider bg-paper-muted/70 text-ink-muted'
                  }`}
                >
                  <p
                    className={`font-semibold ${
                      isHighSeverity ? 'text-terracotta' : 'text-ink'
                    }`}
                  >
                    {isHighSeverity ? '▲ ' : 'ℹ '}
                    {alert.title}
                  </p>
                  <p className="mt-1">{alert.message}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* 4. Memória de Cálculo Expansível Passo a Passo */}
        <div id="memoria-calculo" className="pt-6">
          <button
            type="button"
            aria-expanded={isOpenBreakdown}
            onClick={onToggleBreakdown}
            className="flex w-full cursor-pointer items-center justify-between rounded-md border border-divider bg-paper px-4 py-3 text-left font-mono text-xs font-semibold text-ink transition-colors hover:bg-paper-muted"
          >
            <span>
              {isOpenBreakdown
                ? 'Ocultar conta passo a passo'
                : 'Ver conta passo a passo'}
            </span>
            <span
              aria-hidden="true"
              className={`transition-transform ${
                isOpenBreakdown ? 'rotate-180' : ''
              }`}
            >
              ▾
            </span>
          </button>

          {isOpenBreakdown && (
            <div className="mt-4 space-y-6 rounded-md border border-divider bg-paper/70 p-5 font-mono text-xs tabular-nums">
              {/* Demonstrativo CLT */}
              <div>
                <h4 className="border-b border-divider pb-2 font-bold uppercase tracking-wider text-navy">
                  1. Demonstrativo CLT (2026)
                </h4>
                <dl className="mt-3 space-y-2.5 text-[11px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">Salário bruto mensal</dt>
                    <dd className="font-medium text-ink">
                      {formatBRL(clt.grossMonthly)}
                    </dd>
                  </div>

                  <div className="flex justify-between gap-2 text-terracotta">
                    <dt>(-) INSS progressivo</dt>
                    <dd>- {formatBRL(clt.monthlyInss)}</dd>
                  </div>

                  {clt.monthlyInss > 0 && (
                    <div className="space-y-1 rounded border border-divider/70 bg-surface/80 px-3 py-2 text-[10px] text-ink-muted">
                      {clt.monthlyInssSlices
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
                    <dt>
                      (-) IRRF (
                      {clt.monthlyIrrfDetail.deductionMethod === 'simplificado'
                        ? 'simplificado'
                        : 'legal'}
                      )
                    </dt>
                    <dd>- {formatBRL(clt.monthlyIrrf)}</dd>
                  </div>

                  {clt.monthlyIrrfDetail.law15270Reducer > 0 && (
                    <div className="flex justify-between gap-2 text-[10px] text-moss">
                      <dt className="pl-2">↳ Redutor Lei 15.270/2025</dt>
                      <dd>
                        -{formatBRL(clt.monthlyIrrfDetail.law15270Reducer)} no IR
                      </dd>
                    </div>
                  )}

                  <div className="flex justify-between gap-2 border-t border-dashed border-divider pt-2 font-semibold text-ink">
                    <dt>(=) Holerite mensal líquido</dt>
                    <dd>{formatBRL(clt.monthlyPayslipNet)}</dd>
                  </div>

                  <div className="pt-2 text-[10px] uppercase tracking-wider text-ink-subtle">
                    Totalização anual (12 meses)
                  </div>

                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">11× meses comuns</dt>
                    <dd>{formatBRL(clt.monthlyPayslipNet * 11)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">(+) Férias + 1/3 líquido</dt>
                    <dd>{formatBRL(clt.vacationMonthNet)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">(+) 13º salário líquido</dt>
                    <dd>{formatBRL(clt.thirteenthNet)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">(+) Benefícios (12×)</dt>
                    <dd>{formatBRL(clt.annualBenefitsTotal)}</dd>
                  </div>
                  {clt.annualPlrGross > 0 && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-ink-muted">(+) PLR líquida anual</dt>
                      <dd>{formatBRL(clt.annualPlrNet)}</dd>
                    </div>
                  )}
                  <div
                    className={`flex justify-between gap-2 ${
                      clt.fgtsIncludedInNet ? '' : 'line-through opacity-60'
                    }`}
                  >
                    <dt className="text-ink-muted">(+) FGTS anual</dt>
                    <dd>{formatBRL(clt.annualFgtsTotal)}</dd>
                  </div>

                  <div className="flex justify-between gap-2 border-t border-divider pt-2.5 font-bold text-navy">
                    <dt>(=) Média mensal real (÷ 12)</dt>
                    <dd>{formatBRL(clt.monthlyNetReal)}/mês</dd>
                  </div>
                </dl>
              </div>

              {/* Demonstrativo PJ */}
              <div className="border-t border-divider pt-4">
                <h4 className="border-b border-divider pb-2 font-bold uppercase tracking-wider text-moss">
                  2. Demonstrativo PJ / MEI
                </h4>
                <p className="mt-2 text-[10px] text-ink-subtle">
                  {regimeLabelMap[pj.regime]}
                </p>
                <dl className="mt-3 space-y-2.5 text-[11px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">
                      Faturamento anual (
                      {pj.billedMonthsPerYear.toLocaleString('pt-BR', {
                        maximumFractionDigits: 1,
                      })}{' '}
                      meses)
                    </dt>
                    <dd className="font-medium text-ink">
                      {formatBRL(pj.annualGrossEffective)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">(=) Média bruta mensal</dt>
                    <dd className="font-medium text-ink">
                      {formatBRL(pj.averageMonthlyGross)}
                    </dd>
                  </div>

                  <div className="flex justify-between gap-2 text-terracotta">
                    <dt>
                      (-) DAS / Imposto (
                      {formatPercent(pj.companyEffectiveTaxRate)})
                    </dt>
                    <dd>- {formatBRL(pj.monthlyCompanyTax)}</dd>
                  </div>

                  {pj.monthlyProLabore > 0 && (
                    <div className="flex justify-between gap-2 text-[10px] text-ink-subtle">
                      <dt className="pl-2">↳ Pró-labore mensal</dt>
                      <dd>{formatBRL(pj.monthlyProLabore)}</dd>
                    </div>
                  )}

                  {pj.monthlyPartnerInss > 0 && (
                    <div className="flex justify-between gap-2 text-terracotta">
                      <dt>(-) INSS sócio (11%)</dt>
                      <dd>- {formatBRL(pj.monthlyPartnerInss)}</dd>
                    </div>
                  )}

                  {pj.monthlyPartnerIrrf > 0 && (
                    <div className="flex justify-between gap-2 text-terracotta">
                      <dt>(-) IRRF pró-labore</dt>
                      <dd>- {formatBRL(pj.monthlyPartnerIrrf)}</dd>
                    </div>
                  )}

                  <div className="flex justify-between gap-2 text-terracotta">
                    <dt>(-) Contabilidade + custos</dt>
                    <dd>- {formatBRL(pj.monthlyFixedCostsTotal)}</dd>
                  </div>

                  <div className="flex justify-between gap-2 border-t border-divider pt-2.5 font-bold text-moss">
                    <dt>(=) Média mensal real PJ</dt>
                    <dd>{formatBRL(pj.monthlyNetReal)}/mês</dd>
                  </div>
                </dl>
              </div>
            </div>
          )}
        </div>

        {/* 5. Ações Utilitárias */}
        {!isEmbed ? (
          <div className="mt-6 border-t border-divider pt-5">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleCopyLink}
                className="cursor-pointer rounded-md border border-divider bg-paper px-3 py-2.5 font-mono text-xs font-medium text-ink transition-colors hover:border-navy hover:bg-navy-soft/45"
              >
                {copiedLink ? '✓ Link copiado' : 'Copiar link'}
              </button>
              <button
                type="button"
                onClick={() => setShowEmbedBox((prev) => !prev)}
                className="cursor-pointer rounded-md border border-divider bg-paper px-3 py-2.5 font-mono text-xs font-medium text-ink-muted transition-colors hover:border-divider-strong hover:text-ink"
              >
                {showEmbedBox ? 'Fechar código' : 'Incorporar'}
              </button>
            </div>

            {showEmbedBox && (
              <div className="mt-4 rounded-md border border-divider bg-paper-muted p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-ink">
                    Código HTML (&lt;iframe&gt;)
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyEmbed}
                    className="cursor-pointer rounded bg-navy px-2.5 py-1 font-mono text-[11px] font-medium text-paper hover:opacity-90"
                  >
                    {copiedEmbed ? 'Copiado!' : 'Copiar'}
                  </button>
                </div>
                <pre className="mt-2.5 overflow-x-auto rounded border border-divider bg-surface p-2.5 font-mono text-[10px] text-ink-muted">
                  <code>{embedIframeSnippet}</code>
                </pre>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-6 flex items-center justify-between border-t border-divider pt-4 text-xs text-ink-muted">
            <span className="font-mono text-[11px]">Tabelas 2026</span>
            <a
              href="/clt-vs-pj"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-navy hover:underline"
            >
              Calcula-justo ↗
            </a>
          </div>
        )}
      </div>

      {!isEmbed && <ContextualSlot winner={winner} regime={pj.regime} />}
    </div>
  );
}
