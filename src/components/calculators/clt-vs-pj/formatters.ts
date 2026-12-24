const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const brlCompactWholeFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const numberPtBrFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatBRL(value: number): string {
  if (!Number.isFinite(value)) return 'R$ 0,00';
  return brlFormatter.format(value);
}

export function formatBRLWhole(value: number): string {
  if (!Number.isFinite(value)) return 'R$ 0';
  return brlCompactWholeFormatter.format(Math.round(value));
}

export function formatPercent(decimalRate: number, digits = 2): string {
  if (!Number.isFinite(decimalRate)) return '0,00%';
  return `${(decimalRate * 100).toLocaleString('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`;
}

export function formatPlainNumber(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '';
  return numberPtBrFormatter.format(value);
}

/**
 * Converte texto digitado pelo usuário (aceitando pontos de milhar e vírgula decimal,
 * ex.: "12.500,50" ou "12500") em número positivo seguro.
 */
export function parseCurrencyInput(raw: string): number {
  const cleaned = raw.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return 0;

  let normalized = cleaned;
  if (cleaned.includes(',')) {
    // Formato brasileiro: pontos são milhares, última vírgula é decimal
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else {
    // Se tiver múltiplos pontos (ex: 1.000.000), remove todos; se tiver 1 ponto seguido de 3 dígitos (ex: 8.000), trata como milhar
    const parts = cleaned.split('.');
    if (parts.length > 2) {
      normalized = parts.join('');
    } else if (parts.length === 2 && parts[1].length === 3) {
      normalized = parts.join('');
    }
  }

  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.min(parsed, 5_000_000);
}
