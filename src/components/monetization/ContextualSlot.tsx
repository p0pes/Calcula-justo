import type { ComparisonWinner, PjTaxRegime } from '@/lib/calculators/clt-vs-pj/types';

interface ContextualSlotProps {
  winner: ComparisonWinner;
  regime: PjTaxRegime;
}

/**
 * Slot contextual discreto e com altura previsível (zero Layout Shift),
 * mantido visualmente silencioso para não competir com o recibo principal.
 */
export function ContextualSlot({ winner, regime }: ContextualSlotProps) {
  const isPjContext = winner === 'pj' || regime === 'simples_fator_r';

  return (
    <aside
      aria-label="Nota contextual"
      className="mt-6 min-h-[72px] rounded-lg border border-dashed border-divider bg-paper-muted/60 px-5 py-4 text-xs leading-relaxed text-ink-muted"
    >
      {isPjContext ? (
        <p>
          <strong className="font-medium text-ink">Nota de Fator R:</strong>{' '}
          manter o pró-labore ajustado em 28% evita cair nos 15,5% do Anexo V e
          preserva a isenção na distribuição de lucros.
        </p>
      ) : (
        <p>
          <strong className="font-medium text-ink">Dica de negociação:</strong>{' '}
          ao avaliar uma proposta PJ, peça que o valor cubra férias, 13º, FGTS e
          o custo real do seu plano de saúde.
        </p>
      )}
    </aside>
  );
}
