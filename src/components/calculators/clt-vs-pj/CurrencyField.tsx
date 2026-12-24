import { useEffect, useState } from 'react';
import { formatPlainNumber, parseCurrencyInput } from './formatters';

interface CurrencyFieldProps {
  id: string;
  label: string;
  value: number;
  onChange: (nextValue: number) => void;
  hint?: string;
  placeholder?: string;
  accent?: 'navy' | 'moss' | 'neutral';
  disabled?: boolean;
  calculatedBadge?: string;
}

export function CurrencyField({
  id,
  label,
  value,
  onChange,
  hint,
  placeholder = '0',
  accent = 'neutral',
  disabled = false,
  calculatedBadge,
}: CurrencyFieldProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState(() => formatPlainNumber(value));

  useEffect(() => {
    if (!isFocused) {
      setDraft(formatPlainNumber(value));
    }
  }, [value, isFocused]);

  const ringClass =
    accent === 'navy'
      ? 'focus-within:border-navy focus-within:ring-1 focus-within:ring-navy'
      : accent === 'moss'
        ? 'focus-within:border-moss focus-within:ring-1 focus-within:ring-moss'
        : 'focus-within:border-ink focus-within:ring-1 focus-within:ring-ink';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="text-sm font-semibold tracking-tight text-ink"
        >
          {label}
        </label>
        {calculatedBadge && (
          <span className="rounded bg-moss-soft px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-moss">
            {calculatedBadge}
          </span>
        )}
      </div>

      <div
        className={`mt-2 flex items-center rounded-md border border-divider transition-colors ${
          disabled
            ? 'bg-paper-muted/90 opacity-95'
            : `bg-surface ${ringClass}`
        }`}
      >
        <span className="select-none border-r border-divider px-3.5 py-3 font-mono text-xs font-medium text-ink-muted">
          R$
        </span>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          disabled={disabled}
          value={draft}
          placeholder={placeholder}
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            setIsFocused(false);
            setDraft(formatPlainNumber(value));
          }}
          onChange={(e) => {
            const raw = e.target.value;
            setDraft(raw);
            onChange(parseCurrencyInput(raw));
          }}
          className="w-full bg-transparent px-3.5 py-3 font-mono text-lg font-semibold tabular-nums text-ink placeholder:text-ink-subtle/50 focus:outline-none disabled:cursor-default"
        />
      </div>

      {hint && (
        <p className="mt-1.5 text-xs text-ink-subtle">{hint}</p>
      )}
    </div>
  );
}
