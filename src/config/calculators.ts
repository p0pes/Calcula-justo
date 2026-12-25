export type CalculatorCategory =
  | 'trabalho-e-renda'
  | 'impostos-e-cnpj'
  | 'financas-pessoais'
  | 'ecommerce';

export type CalculatorStatus = 'active' | 'soon';

export interface CalculatorMeta {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  category: CalculatorCategory;
  categoryLabel: string;
  status: CalculatorStatus;
  badge?: string;
}

export const CALCULATORS: readonly CalculatorMeta[] = [
  {
    id: 'clt-vs-pj',
    slug: '/clt-vs-pj',
    title: 'Comparador CLT vs. PJ / MEI',
    shortTitle: 'CLT vs. PJ',
    description:
      'Compare salário líquido real considerando 13º, 1/3 de férias, FGTS, INSS progressivo, IRRF, Simples Nacional (Fator R / Anexo III e V) e MEI.',
    category: 'trabalho-e-renda',
    categoryLabel: 'Trabalho & Renda',
    status: 'active',
    badge: 'Principal',
  },
  {
    id: 'salario-liquido',
    slug: '/salario-liquido',
    title: 'Calculadora de Salário Líquido CLT (2026)',
    shortTitle: 'Salário Líquido',
    description:
      'Veja quanto cai na conta após INSS progressivo, isenção de IRRF até R$ 5 mil, vale-transporte (6%), dependentes e pensão alimentícia.',
    category: 'trabalho-e-renda',
    categoryLabel: 'Trabalho & Renda',
    status: 'active',
  },
  {
    id: 'rescisao-clt',
    slug: '/rescisao-clt',
    title: 'Simulador de Rescisão Trabalhista CLT',
    shortTitle: 'Rescisão CLT',
    description:
      'Calcule saldo de salário, aviso prévio proporcional, férias vencidas/proporcionais, 13º e multa de 40% do FGTS.',
    category: 'trabalho-e-renda',
    categoryLabel: 'Trabalho & Renda',
    status: 'soon',
  },
  {
    id: 'fator-r-simples',
    slug: '/fator-r-simples',
    title: 'Calculadora de Fator R e Pró-Labore Ideal',
    shortTitle: 'Fator R (28%)',
    description:
      'Descubra exatamente quanto definir de pró-labore para migrar do Anexo V (15,5%) para o Anexo III (6%) no Simples Nacional.',
    category: 'impostos-e-cnpj',
    categoryLabel: 'Impostos & CNPJ',
    status: 'soon',
  },
  {
    id: 'ferias-clt',
    slug: '/ferias-clt',
    title: 'Calculadora de Férias Líquidas e Abono (Venda de 1/3)',
    shortTitle: 'Férias CLT',
    description:
      'Veja quanto cai na conta nas férias com adicional de 1/3 constitucional, descontos oficiais e simulação de venda de 10 dias.',
    category: 'trabalho-e-renda',
    categoryLabel: 'Trabalho & Renda',
    status: 'soon',
  },
] as const;

export function getActiveCalculators(): CalculatorMeta[] {
  return CALCULATORS.filter((calc) => calc.status === 'active');
}

export function getUpcomingCalculators(): CalculatorMeta[] {
  return CALCULATORS.filter((calc) => calc.status === 'soon');
}
