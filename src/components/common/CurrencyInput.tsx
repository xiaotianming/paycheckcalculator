import { useEffect, useRef, useState } from 'react';
import { formatNumber, parseYuanToCents } from '../../domain/money';

interface Props {
  value: number;
  onChange: (cents: number) => void;
  ariaLabel: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

function display(cents: number): string {
  if (!Number.isFinite(cents)) return '';
  return cents === 0 ? '0' : formatNumber(cents / 100, 2).replace(/\.00$/, '');
}

export function CurrencyInput({ value, onChange, ariaLabel, placeholder, disabled, className = '' }: Props) {
  const [text, setText] = useState(() => display(value));
  const focused = useRef(false);
  const lastValue = useRef(value);

  useEffect(() => {
    if (!focused.current && value !== lastValue.current) {
      setText(display(value));
      lastValue.current = value;
    }
  }, [value]);

  function handleChange(raw: string) {
    setText(raw);
    const cents = parseYuanToCents(raw);
    if (cents != null) {
      lastValue.current = cents;
      onChange(cents);
    }
  }

  function handleBlur() {
    focused.current = false;
    const cents = parseYuanToCents(text);
    if (cents == null) {
      setText(display(value));
      return;
    }
    onChange(cents);
    setText(display(cents));
    lastValue.current = cents;
  }

  return (
    <div className={`relative ${className}`}>
      <input
        className="input num pr-9"
        inputMode="decimal"
        autoComplete="off"
        aria-label={ariaLabel}
        placeholder={placeholder}
        disabled={disabled}
        value={text}
        onFocus={(event) => {
          focused.current = true;
          event.currentTarget.select();
        }}
        onChange={(event) => handleChange(event.target.value)}
        onBlur={handleBlur}
      />
      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs" style={{ color: 'var(--text-faint)' }}>
        元
      </span>
    </div>
  );
}
