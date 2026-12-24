export type CalculatorMode =
  | 'compare'
  | 'reverse_clt_to_pj'
  | 'reverse_pj_to_clt';

export type PjTaxRegime =
  | 'simples_fator_r'
  | 'simples_anexo_v'
  | 'mei'
  | 'personalizado';

export type MeiActivityType = 'servicos' | 'comercio' | 'misto';

export interface CltInputs {
  /** Salário bruto mensal registrado na carteira (R$) */
  grossMonthly: number;
  /** Benefícios mensais livres de impostos: VR, VA, auxílio home office etc. (R$) */
  monthlyTaxFreeBenefits: number;
  /** Valor estimado do plano de saúde/odonto custeado pela empresa (R$/mês) */
  companyHealthPlanValue: number;
  /** Bônus / Participação nos Lucros e Resultados (PLR) bruta no ano (R$/ano) */
  annualPlrGross: number;
  /** Número de dependentes legais para dedução de IRRF */
  dependents: number;
  /** Se verdadeiro, contabiliza o FGTS (8% sobre salários, férias+1/3 e 13º) como patrimônio/ganho real */
  includeFgts: boolean;
}

export interface PjInputs {
  /** Faturamento bruto mensal proposto para um mês cheio trabalhado (R$) */
  grossMonthly: number;
  /** Regime tributário selecionado para a PJ */
  regime: PjTaxRegime;
  /** Tipo de atividade quando o regime é MEI (padrão: 'servicos') */
  meiActivity: MeiActivityType;
  /** Alíquota efetiva manual (%) quando o regime é 'personalizado' */
  customTaxRatePercent: number;
  /** Mensalidade de contabilidade paga nos 12 meses do ano (R$/mês) */
  monthlyAccountingCost: number;
  /** Plano de saúde e benefícios próprios pagos do bolso nos 12 meses do ano (R$/mês) */
  monthlyPersonalBenefitsCost: number;
  /** Dias de descanso / férias não remunerados no ano comercial de 360 dias (ex.: 0 a 60, padrão 30) */
  unpaidRestDaysPerYear: number;
}

export interface ComparisonInputs {
  mode: CalculatorMode;
  clt: CltInputs;
  pj: PjInputs;
}

export interface InssSliceDetail {
  bracketNumber: number;
  lowerBound: number;
  upperBound: number;
  rate: number;
  taxableSlice: number;
  contribution: number;
}

export type IrrfDeductionMethod = 'simplificado' | 'legal';

export interface IrrfCalculationDetail {
  grossTaxable: number;
  legalDeductions: number;
  simplifiedDiscount: number;
  appliedDeduction: number;
  deductionMethod: IrrfDeductionMethod;
  taxBase: number;
  bracketRate: number;
  bracketDeduction: number;
  grossTaxBeforeReducer: number;
  law15270Reducer: number;
  finalTax: number;
  effectiveRate: number;
}

export interface TaxAlert {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
}

export interface CltCalculationResult {
  grossMonthly: number;
  /** INSS descontado no holerite de um mês comum */
  monthlyInss: number;
  monthlyInssSlices: InssSliceDetail[];
  /** IRRF descontado no holerite de um mês comum */
  monthlyIrrf: number;
  monthlyIrrfDetail: IrrfCalculationDetail;
  /** Salário líquido que cai na conta em um mês comum (sem 13º/férias/benefícios) */
  monthlyPayslipNet: number;
  /** Mês de férias completo (salário + 1/3 constitucional líquidos) */
  vacationMonthGross: number;
  vacationMonthInss: number;
  vacationMonthIrrf: number;
  vacationMonthNet: number;
  /** Ganho líquido extra gerado pelo 1/3 de férias acima de um mês comum */
  vacationNetBonusOverRegularMonth: number;
  /** 13º salário líquido anual */
  thirteenthGross: number;
  thirteenthInss: number;
  thirteenthIrrf: number;
  thirteenthNet: number;
  /** FGTS depositado mensalmente e total anual (salários + férias+1/3 + 13º) */
  monthlyFgts: number;
  annualFgtsTotal: number;
  fgtsIncludedInNet: boolean;
  /** PLR anual */
  annualPlrGross: number;
  annualPlrIrrf: number;
  annualPlrNet: number;
  /** Benefícios isentos mensais e anuais (VR/VA + Plano de Saúde) */
  monthlyBenefitsTotal: number;
  annualBenefitsTotal: number;
  /** Total de impostos retidos do trabalhador no ano (INSS + IRRF sobre 11 meses, férias, 13º e PLR) */
  annualTaxesTotal: number;
  /** Renda anual bruta global composta (11 salários + férias c/ 1/3 + 13º + benefícios + PLR + FGTS se incluído) */
  annualGrossPackage: number;
  /** Soma anual líquida real que pertence ao trabalhador */
  annualNetReal: number;
  /** Renda líquida real mensalizada (annualNetReal / 12) — base oficial de comparação com PJ */
  monthlyNetReal: number;
}

export interface PjCalculationResult {
  /** Faturamento bruto de um mês cheio (sem desconto de dias parados) */
  proposedGrossMonthly: number;
  regime: PjTaxRegime;
  unpaidRestDaysPerYear: number;
  /** Quantidade equivalente de meses faturados no ano (ex.: 30 dias descanso -> 11,0 meses) */
  billedMonthsPerYear: number;
  /** Faturamento anual efetivamente emitido em notas fiscais */
  annualGrossEffective: number;
  /** Média mensal de faturamento bruto diluída em 12 meses */
  averageMonthlyGross: number;
  /** Alíquota efetiva do DAS / tributo empresarial sobre o faturamento */
  companyEffectiveTaxRate: number;
  companyNominalTaxRate: number;
  simplesBracketNumber: number | null;
  /** Valor médio mensal do DAS / tributo empresarial */
  monthlyCompanyTax: number;
  /** Pró-labore mensal considerado */
  monthlyProLabore: number;
  /** INSS do sócio (11% sobre pró-labore até o teto, ou 0 no MEI pois já compõe o DAS) */
  monthlyPartnerInss: number;
  /** IRRF retido sobre o pró-labore */
  monthlyPartnerIrrf: number;
  monthlyPartnerIrrfDetail: IrrfCalculationDetail;
  /** Soma mensal média de todos os tributos (DAS + INSS sócio + IRRF sócio) */
  monthlyTaxesTotal: number;
  annualTaxesTotal: number;
  /** Custos operacionais e benefícios pagos do próprio bolso (12 meses/ano) */
  monthlyAccountingCost: number;
  monthlyPersonalBenefitsCost: number;
  monthlyFixedCostsTotal: number;
  annualFixedCostsTotal: number;
  /** Lucro líquido contábil mensal médio distribuível (após DAS, pró-labore e contabilidade) */
  estimatedMonthlyProfitDistribution: number;
  /** Renda líquida real acumulada no ano (após impostos, férias não remuneradas e custos fixos) */
  annualNetReal: number;
  /** Renda líquida real mensalizada (annualNetReal / 12) — base oficial de comparação com CLT */
  monthlyNetReal: number;
  /** Alertas tributários e trabalhistas aplicáveis ao cenário PJ */
  alerts: TaxAlert[];
}

export type ComparisonWinner = 'pj' | 'clt' | 'tie';

export interface ComparisonResult {
  mode: CalculatorMode;
  effectiveInputs: ComparisonInputs;
  clt: CltCalculationResult;
  pj: PjCalculationResult;
  winner: ComparisonWinner;
  /** Diferença mensal real (PJ - CLT). Positivo = PJ ganha; Negativo = CLT ganha */
  monthlyDifferencePjMinusClt: number;
  /** Diferença anual real (PJ - CLT) */
  annualDifferencePjMinusClt: number;
  /** Percentual de ganho do vencedor sobre o segundo colocado */
  advantagePercentage: number;
  /** Multiplicador PJ / Salário Bruto CLT desta simulação (ex.: 1.48x) */
  pjToCltGrossMultiplier: number;
}
