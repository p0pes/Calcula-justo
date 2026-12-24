import { DEFAULT_COMPARISON_INPUTS } from './engine';
import type {
  CalculatorMode,
  ComparisonInputs,
  MeiActivityType,
  PjTaxRegime,
} from './types';

const VALID_MODES: readonly CalculatorMode[] = [
  'compare',
  'reverse_clt_to_pj',
  'reverse_pj_to_clt',
];

const VALID_REGIMES: readonly PjTaxRegime[] = [
  'simples_fator_r',
  'simples_anexo_v',
  'mei',
  'personalizado',
];

const VALID_MEI_ACTIVITIES: readonly MeiActivityType[] = [
  'servicos',
  'comercio',
  'misto',
];

function parseNonNegativeNumber(
  raw: string | null,
  fallback: number,
  max = 5_000_000,
): number {
  if (raw === null || raw.trim() === '') return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return fallback;
  return Math.min(parsed, max);
}

/**
 * Serializa os parâmetros da simulação em uma query string enxuta e legível
 * (ex.: ?clt=8000&pj=12000&reg=simples_fator_r), omitindo campos avançados
 * que permaneçam iguais ao padrão para manter o link curto ao compartilhar.
 */
export function serializeInputsToSearchParams(
  inputs: ComparisonInputs,
): URLSearchParams {
  const params = new URLSearchParams();
  const d = DEFAULT_COMPARISON_INPUTS;

  if (inputs.mode !== d.mode) {
    params.set('modo', inputs.mode);
  }

  // Sempre inclui os valores principais ativos para que o link compartilhado seja autoexplicativo
  if (inputs.mode !== 'reverse_pj_to_clt') {
    params.set('clt', String(inputs.clt.grossMonthly));
  }
  if (inputs.mode !== 'reverse_clt_to_pj') {
    params.set('pj', String(inputs.pj.grossMonthly));
  }
  params.set('reg', inputs.pj.regime);

  // Campos avançados: grava apenas quando diferem do padrão
  if (inputs.clt.monthlyTaxFreeBenefits !== d.clt.monthlyTaxFreeBenefits) {
    params.set('vr', String(inputs.clt.monthlyTaxFreeBenefits));
  }
  if (inputs.clt.companyHealthPlanValue !== d.clt.companyHealthPlanValue) {
    params.set('saudeClt', String(inputs.clt.companyHealthPlanValue));
  }
  if (inputs.clt.annualPlrGross !== d.clt.annualPlrGross) {
    params.set('plr', String(inputs.clt.annualPlrGross));
  }
  if (inputs.clt.dependents !== d.clt.dependents) {
    params.set('dep', String(inputs.clt.dependents));
  }
  if (inputs.clt.includeFgts !== d.clt.includeFgts) {
    params.set('fgts', inputs.clt.includeFgts ? '1' : '0');
  }

  if (inputs.pj.meiActivity !== d.pj.meiActivity) {
    params.set('meiAtiv', inputs.pj.meiActivity);
  }
  if (inputs.pj.customTaxRatePercent !== d.pj.customTaxRatePercent) {
    params.set('aliq', String(inputs.pj.customTaxRatePercent));
  }
  if (inputs.pj.monthlyAccountingCost !== d.pj.monthlyAccountingCost) {
    params.set('cont', String(inputs.pj.monthlyAccountingCost));
  }
  if (
    inputs.pj.monthlyPersonalBenefitsCost !== d.pj.monthlyPersonalBenefitsCost
  ) {
    params.set('custoPj', String(inputs.pj.monthlyPersonalBenefitsCost));
  }
  if (inputs.pj.unpaidRestDaysPerYear !== d.pj.unpaidRestDaysPerYear) {
    params.set('descanso', String(inputs.pj.unpaidRestDaysPerYear));
  }

  return params;
}

/**
 * Reconstrói com segurança os parâmetros da simulação a partir da query string da URL.
 */
export function parseInputsFromSearchParams(
  searchParams: URLSearchParams | string,
): ComparisonInputs {
  const params =
    typeof searchParams === 'string'
      ? new URLSearchParams(searchParams)
      : searchParams;
  const d = DEFAULT_COMPARISON_INPUTS;

  const rawMode = params.get('modo');
  const mode: CalculatorMode = VALID_MODES.includes(rawMode as CalculatorMode)
    ? (rawMode as CalculatorMode)
    : d.mode;

  const rawRegime = params.get('reg');
  const regime: PjTaxRegime = VALID_REGIMES.includes(rawRegime as PjTaxRegime)
    ? (rawRegime as PjTaxRegime)
    : d.pj.regime;

  const rawMeiActivity = params.get('meiAtiv');
  const meiActivity: MeiActivityType = VALID_MEI_ACTIVITIES.includes(
    rawMeiActivity as MeiActivityType,
  )
    ? (rawMeiActivity as MeiActivityType)
    : d.pj.meiActivity;

  const rawFgts = params.get('fgts');
  const includeFgts =
    rawFgts === '0' ? false : rawFgts === '1' ? true : d.clt.includeFgts;

  return {
    mode,
    clt: {
      grossMonthly: parseNonNegativeNumber(
        params.get('clt'),
        d.clt.grossMonthly,
      ),
      monthlyTaxFreeBenefits: parseNonNegativeNumber(
        params.get('vr'),
        d.clt.monthlyTaxFreeBenefits,
        200_000,
      ),
      companyHealthPlanValue: parseNonNegativeNumber(
        params.get('saudeClt'),
        d.clt.companyHealthPlanValue,
        200_000,
      ),
      annualPlrGross: parseNonNegativeNumber(
        params.get('plr'),
        d.clt.annualPlrGross,
        5_000_000,
      ),
      dependents: Math.floor(
        parseNonNegativeNumber(params.get('dep'), d.clt.dependents, 30),
      ),
      includeFgts,
    },
    pj: {
      grossMonthly: parseNonNegativeNumber(params.get('pj'), d.pj.grossMonthly),
      regime,
      meiActivity,
      customTaxRatePercent: parseNonNegativeNumber(
        params.get('aliq'),
        d.pj.customTaxRatePercent,
        100,
      ),
      monthlyAccountingCost: parseNonNegativeNumber(
        params.get('cont'),
        d.pj.monthlyAccountingCost,
        100_000,
      ),
      monthlyPersonalBenefitsCost: parseNonNegativeNumber(
        params.get('custoPj'),
        d.pj.monthlyPersonalBenefitsCost,
        200_000,
      ),
      unpaidRestDaysPerYear: Math.round(
        parseNonNegativeNumber(
          params.get('descanso'),
          d.pj.unpaidRestDaysPerYear,
          120,
        ),
      ),
    },
  };
}
