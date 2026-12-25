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
  question: string;
  description: string;
  category: CalculatorCategory;
  categoryLabel: string;
  status: CalculatorStatus;
  badge?: string;
  highlights: readonly string[];
}

export const CALCULATORS: readonly CalculatorMeta[] = [
  {
    id: 'clt-vs-pj',
    slug: '/clt-vs-pj',
    title: 'Comparador CLT vs. PJ / MEI',
    shortTitle: 'CLT vs. PJ',
    question: 'Qual proposta deixa mais dinheiro real no bolso ao final do ano?',
    description:
      'Compare carteira assinada e CNPJ lado a lado ou descubra o faturamento PJ equivalente considerando 13º, 1/3 de férias, FGTS, IRRF 2026 e Fator R.',
    category: 'trabalho-e-renda',
    categoryLabel: 'Trabalho & Renda',
    status: 'active',
    badge: 'Destaque',
    highlights: ['Modo reverso', 'Fator R & MEI', '13º + Férias + FGTS'],
  },
  {
    id: 'salario-liquido',
    slug: '/salario-liquido',
    title: 'Calculadora de Salário Líquido CLT',
    shortTitle: 'Salário Líquido',
    question: 'Quanto cai na conta após INSS e o novo IRRF 2026?',
    description:
      'Simule seu holerite mensal com INSS progressivo faixa a faixa, isenção de IR até R$ 5 mil, vale-transporte (6%), dependentes e pensão judicial.',
    category: 'trabalho-e-renda',
    categoryLabel: 'Trabalho & Renda',
    status: 'active',
    badge: 'IR 2026',
    highlights: ['Isenção até R$ 5 mil', 'INSS faixa a faixa', 'VT 6% e pensão'],
  },
  {
    id: 'rescisao-clt',
    slug: '/rescisao-clt',
    title: 'Simulador de Rescisão Trabalhista CLT',
    shortTitle: 'Rescisão CLT',
    question: 'Quanto vou receber de acerto e FGTS ao sair da empresa?',
    description:
      'Calcule saldo de salário, aviso prévio proporcional (até 90 dias), 13º, férias vencidas/proporcionais e multa de 40% ou 20% do FGTS.',
    category: 'trabalho-e-renda',
    categoryLabel: 'Trabalho & Renda',
    status: 'active',
    highlights: ['Sem justa causa e Acordo', 'Aviso proporcional', 'Multa FGTS 40%'],
  },
  {
    id: 'ferias-clt',
    slug: '/ferias-clt',
    title: 'Calculadora de Férias Líquidas e Venda de 1/3',
    shortTitle: 'Férias CLT',
    question: 'Quanto recebo nas férias e vale a pena vender 10 dias?',
    description:
      'Veja o valor líquido das férias com 1/3 constitucional, abono pecuniário isento de INSS/IRRF e opção de adiantar a 1ª parcela do 13º.',
    category: 'trabalho-e-renda',
    categoryLabel: 'Trabalho & Renda',
    status: 'active',
    highlights: ['Abono isento de IR', '1/3 constitucional', 'Adiantamento 13º'],
  },
  {
    id: 'decimo-terceiro',
    slug: '/decimo-terceiro',
    title: 'Calculadora de 13º Salário Líquido',
    shortTitle: '13º Salário',
    question: 'Quanto cai na 1ª e na 2ª parcela do décimo terceiro em 2026?',
    description:
      'Simule o 13º integral ou proporcional por meses trabalhados, separando a 1ª parcela sem descontos e a 2ª parcela com INSS e IRRF 2026.',
    category: 'trabalho-e-renda',
    categoryLabel: 'Trabalho & Renda',
    status: 'active',
    highlights: ['1ª e 2ª parcelas', 'Proporcional (1-12m)', 'IR exclusivo 2026'],
  },
  {
    id: 'seguro-desemprego',
    slug: '/seguro-desemprego',
    title: 'Calculadora de Seguro-Desemprego',
    shortTitle: 'Seguro-Desemprego',
    question: 'Quantas parcelas e qual valor do Seguro-Desemprego vou receber?',
    description:
      'Calcule o valor exato da parcela pela tabela oficial do MTE 2026 (piso R$ 1.621 até o teto R$ 2.518,65) e descubra se tem direito a 3, 4 ou 5 cotas.',
    category: 'trabalho-e-renda',
    categoryLabel: 'Trabalho & Renda',
    status: 'active',
    badge: 'Tabela MTE 2026',
    highlights: ['3, 4 ou 5 parcelas', 'Teto R$ 2.518,65', '1ª, 2ª ou 3ª+ vez'],
  },
  {
    id: 'fator-r-simples',
    slug: '/fator-r-simples',
    title: 'Calculadora de Fator R e Pró-Labore Ideal',
    shortTitle: 'Fator R (28%)',
    question: 'Qual pró-labore definir para cair de 15,5% para 6% no Simples?',
    description:
      'Descubra o pró-labore exato para atingir 28% de Fator R, compare Anexo V vs. Anexo III somando DAS + INSS + IRRF e ajuste o mês atual.',
    category: 'impostos-e-cnpj',
    categoryLabel: 'Impostos & CNPJ',
    status: 'active',
    badge: 'Simples Nacional',
    highlights: ['Anexo V vs. Anexo III', 'Pró-labore exato', 'Ajuste de 12 meses'],
  },
] as const;

export function getActiveCalculators(): CalculatorMeta[] {
  return CALCULATORS.filter((calc) => calc.status === 'active');
}

export function getUpcomingCalculators(): CalculatorMeta[] {
  return CALCULATORS.filter((calc) => calc.status === 'soon');
}
