/**
 * TABELAS TRIBUTÁRIAS E TRABALHISTAS OFICIAIS VIGENTES — ANO-CALENDÁRIO 2026
 *
 * Fonte Única de Constantes Fiscais do Calcula-justo.
 * Especificação normativa detalhada em: docs/ESPECIFICACAO_REGRAS_DE_CALCULO.md
 *
 * Fontes Oficiais Consultadas (Vigência a partir de 01/01/2026):
 * 1. Salário Mínimo e Tabela INSS 2026:
 *    Portaria Interministerial MPS/MF nº 13, de 9 de janeiro de 2026.
 * 2. Tabela IRRF Mensal 2026 + Desconto Simplificado + Redutor de Isenção até R$ 5.000 / Transição até R$ 7.350:
 *    Receita Federal do Brasil — Lei nº 9.250/1995 atualizada pela Lei nº 15.270, de 26 de novembro de 2025.
 * 3. Tabela Exclusiva IRRF sobre PLR:
 *    Receita Federal do Brasil — Lei nº 10.101/2000.
 * 4. MEI e Simples Nacional (Anexos III e V):
 *    Lei Complementar nº 123/2006 (Teto MEI 2026 mantido em R$ 81.000,00; DAS-MEI recalculado sobre SM de R$ 1.621,00).
 *
 * Última verificação normativa: 24/12/2026.
 */

export const TAX_YEAR = 2026;
export const TAX_LAST_VERIFIED = '2026-12';

export const MONTHS_PER_YEAR = 12;
export const COMMERCIAL_MONTH_DAYS = 30;
export const COMMERCIAL_YEAR_DAYS = 360;
export const CLT_VACATION_BONUS_FRACTION = 1 / 3;
export const CLT_MAX_ABONO_DAYS = 10;
export const CLT_THIRTEENTH_ADVANCE_RATE = 0.5;
export const FGTS_RATE = 0.08;

/** Limite legal de desconto do Vale-Transporte sobre o salário bruto (Lei nº 7.418/1985) */
export const VALE_TRANSPORTE_MAX_RATE = 0.06;

/** Parâmetros rescisórios CLT (Lei nº 12.506/2011, Art. 484-A CLT e Lei nº 8.036/1990) */
export const CLT_MIN_DAYS_FOR_AVO = 15;
export const CLT_NOTICE_BASE_DAYS = 30;
export const CLT_NOTICE_EXTRA_DAYS_PER_YEAR = 3;
export const CLT_NOTICE_MAX_EXTRA_DAYS = 60;
export const CLT_MUTUAL_AGREEMENT_NOTICE_FRACTION = 0.5;
export const FGTS_FINE_UNFAIR_DISMISSAL_RATE = 0.4;
export const FGTS_FINE_MUTUAL_AGREEMENT_RATE = 0.2;
export const FGTS_WITHDRAWAL_MUTUAL_AGREEMENT_RATE = 0.8;

/** Salário mínimo nacional vigente em 2026 (R$ 1.621,00) */
export const SALARIO_MINIMO_2026 = 1621.0;

/** Teto do salário de contribuição do Regime Geral de Previdência Social em 2026 (R$ 8.475,55) */
export const TETO_INSS_2026 = 8475.55;

/** Alíquota linear de INSS do sócio (contribuinte individual) em empresas do Simples Nacional (Anexos I, II, III e V) */
export const INSS_PRO_LABORE_SIMPLES_RATE = 0.11;

/** Proporção mínima Folha / Receita Bruta (28%) para enquadramento no Anexo III via Fator R */
export const FATOR_R_THRESHOLD = 0.28;

export interface ProgressiveInssBracket {
  readonly bracketNumber: number;
  /** Limite inferior matemático da fatia para cálculo contínuo (ex.: 0, 1621.00, 2902.84, 4354.27) */
  readonly lowerBound: number;
  /** Limite superior da faixa */
  readonly upperBound: number;
  /** Alíquota decimal da faixa (ex.: 0.075 = 7,5%) */
  readonly rate: number;
  /** Parcela a deduzir equivalente na fórmula simplificada */
  readonly quickDeduction: number;
}

/**
 * Tabela Progressiva Mensal do INSS para Empregados CLT — 2026
 * Portaria Interministerial MPS/MF nº 13, de 09/01/2026.
 * Desconto máximo no teto (R$ 8.475,55): R$ 988,09.
 */
export const INSS_CLT_BRACKETS_2026: readonly ProgressiveInssBracket[] = [
  {
    bracketNumber: 1,
    lowerBound: 0,
    upperBound: 1621.0,
    rate: 0.075,
    quickDeduction: 0,
  },
  {
    bracketNumber: 2,
    lowerBound: 1621.0,
    upperBound: 2902.84,
    rate: 0.09,
    quickDeduction: 24.32,
  },
  {
    bracketNumber: 3,
    lowerBound: 2902.84,
    upperBound: 4354.27,
    rate: 0.12,
    quickDeduction: 111.4,
  },
  {
    bracketNumber: 4,
    lowerBound: 4354.27,
    upperBound: 8475.55,
    rate: 0.14,
    quickDeduction: 198.49,
  },
] as const;

export interface IrrfBracket {
  readonly bracketNumber: number;
  readonly upTo: number;
  readonly rate: number;
  readonly deduction: number;
}

/**
 * Parâmetros Oficiais do IRRF Mensal — 2026
 * Inclui Tabela Progressiva Mensal + Desconto Simplificado + Redutor da Lei nº 15.270/2025.
 */
export const IRRF_MONTHLY_PARAMS_2026 = {
  dependentDeduction: 189.59,
  simplifiedDiscount: 607.2,
  brackets: [
    { bracketNumber: 1, upTo: 2428.8, rate: 0, deduction: 0 },
    { bracketNumber: 2, upTo: 2826.65, rate: 0.075, deduction: 182.16 },
    { bracketNumber: 3, upTo: 3751.05, rate: 0.15, deduction: 394.16 },
    { bracketNumber: 4, upTo: 4664.68, rate: 0.225, deduction: 675.49 },
    {
      bracketNumber: 5,
      upTo: Number.POSITIVE_INFINITY,
      rate: 0.275,
      deduction: 908.73,
    },
  ] as readonly IrrfBracket[],
  /**
   * Redutor Mensal do Imposto de Renda — Lei nº 15.270, de 26/11/2025 (vigência 01/01/2026)
   * - Até R$ 5.000,00 brutos: redução de até R$ 312,89 (zera integralmente o imposto apurado).
   * - De R$ 5.000,01 até R$ 7.350,00 brutos: redução = 978,62 - (0,133145 * rendimentoTributavelBruto).
   * - Acima de R$ 7.350,00 brutos: sem redução (R$ 0,00).
   */
  reducer: {
    fullExemptionGrossLimit: 5000.0,
    maxFullExemptionReducer: 312.89,
    phaseOutGrossLimit: 7350.0,
    linearIntercept: 978.62,
    linearSlope: 0.133145,
  },
} as const;

/**
 * Tabela Exclusiva de IRRF sobre PLR Anual — 2026 (Lei nº 10.101/2000)
 */
export const IRRF_PLR_BRACKETS_2026: readonly IrrfBracket[] = [
  { bracketNumber: 1, upTo: 8214.4, rate: 0, deduction: 0 },
  { bracketNumber: 2, upTo: 9922.28, rate: 0.075, deduction: 616.08 },
  { bracketNumber: 3, upTo: 13167.0, rate: 0.15, deduction: 1360.25 },
  { bracketNumber: 4, upTo: 16380.38, rate: 0.225, deduction: 2347.78 },
  {
    bracketNumber: 5,
    upTo: Number.POSITIVE_INFINITY,
    rate: 0.275,
    deduction: 3166.8,
  },
] as const;

/**
 * Parâmetros do MEI — 2026 (LC nº 123/2006)
 * Base INSS MEI = 5% de R$ 1.621,00 = R$ 81,05.
 */
export const MEI_PARAMS_2026 = {
  annualCeiling: 81000.0,
  monthlyAverageCeiling: 6750.0,
  inssRate: 0.05,
  inssAmount: 81.05,
  icmsAmount: 1.0,
  issAmount: 5.0,
  dasByActivity: {
    servicos: 86.05,
    comercio: 82.05,
    misto: 87.05,
  },
} as const;

export interface SimplesBracket {
  readonly bracketNumber: number;
  readonly upToRbt12: number;
  readonly nominalRate: number;
  readonly deduction: number;
}

export const SIMPLES_LIMITS_2026 = {
  sublimitAnnual: 3600000.0,
  annualCeiling: 4800000.0,
} as const;

/**
 * Simples Nacional — Anexo III (LC nº 123/2006)
 * Aplicável a serviços gerais ou atividades intelectuais com Fator R >= 28%.
 */
export const SIMPLES_ANEXO_III_2026: readonly SimplesBracket[] = [
  { bracketNumber: 1, upToRbt12: 180000.0, nominalRate: 0.06, deduction: 0 },
  { bracketNumber: 2, upToRbt12: 360000.0, nominalRate: 0.112, deduction: 9360.0 },
  { bracketNumber: 3, upToRbt12: 720000.0, nominalRate: 0.135, deduction: 17640.0 },
  { bracketNumber: 4, upToRbt12: 1800000.0, nominalRate: 0.16, deduction: 35640.0 },
  { bracketNumber: 5, upToRbt12: 3600000.0, nominalRate: 0.21, deduction: 125640.0 },
  { bracketNumber: 6, upToRbt12: 4800000.0, nominalRate: 0.33, deduction: 648000.0 },
] as const;

/**
 * Simples Nacional — Anexo V (LC nº 123/2006)
 * Aplicável a atividades intelectuais, TI, engenharia, consultoria etc. quando Fator R < 28%.
 */
export const SIMPLES_ANEXO_V_2026: readonly SimplesBracket[] = [
  { bracketNumber: 1, upToRbt12: 180000.0, nominalRate: 0.155, deduction: 0 },
  { bracketNumber: 2, upToRbt12: 360000.0, nominalRate: 0.18, deduction: 4500.0 },
  { bracketNumber: 3, upToRbt12: 720000.0, nominalRate: 0.195, deduction: 9900.0 },
  { bracketNumber: 4, upToRbt12: 1800000.0, nominalRate: 0.205, deduction: 17100.0 },
  { bracketNumber: 5, upToRbt12: 3600000.0, nominalRate: 0.23, deduction: 62100.0 },
  { bracketNumber: 6, upToRbt12: 4800000.0, nominalRate: 0.305, deduction: 540000.0 },
] as const;

/**
 * Parâmetro de alerta sobre distribuição mensal de lucros > R$ 50.000,00
 * Art. 6º-A da Lei nº 9.250/1995 (incluído pela Lei nº 15.270/2025).
 */
export const HIGH_DIVIDEND_ALERT_2026 = {
  monthlyExemptionLimit: 50000.0,
  withholdingRate: 0.1,
} as const;

/**
 * Tabela Oficial do Seguro-Desemprego — 2026 (MTE / CODEFAT, vigência 11/01/2026)
 * Piso: R$ 1.621,00 (Salário Mínimo) | Teto: R$ 2.518,65.
 */
export const SEGURO_DESEMPREGO_2026 = {
  floorAmount: SALARIO_MINIMO_2026,
  ceilingAmount: 2518.65,
  bracket1Limit: 2222.17,
  bracket1Multiplier: 0.8,
  bracket2Limit: 3703.99,
  bracket2BaseAmount: 1777.74,
  bracket2ExcessMultiplier: 0.5,
  minMonthsByRequest: {
    first: 12,
    second: 9,
    thirdPlus: 6,
  },
} as const;
