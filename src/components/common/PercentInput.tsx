import { useEffect, useRef, useState } from 'react';
import { formatNumber, parsePercentToBp } from '../../domain/money';

interface Props {
  value: number; // basis points
  onChange: (bp: number) => void;
  ariaLabel: string;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
}

function display(bp: number): string {
  if (!Number.isFinite(bp)) return '';
  return formatNumber(bp / 100, 2).replace(/\.00$/, '');
}

export function PercentInput({ value, onChange, ariaLabel, min = 0, max = 100, step = 0.01, disabled }: Props) {
  const [text, setText] = useState(() => display(value));
  const focused = useRef(false);
  const lastValue = useRef(value);

  useEffect(() => {
    if (!focused.current && value !== lastValue.current) {
      setText(display(value));
      lastValue.current = value;
    }
  }, [value]);

  function commit(raw: string) {
    const bp = parsePercentToBp(raw);
    if (bp == null) return;
    const clamped = Math.min(max * 100, Math.max(min * 100, bp));
    onChange(clamped);
    setText(display(clamped));
    lastValue.current = clamped;
  }

  return (
    <div className="relative">
      <input
        className="input num pr-8 text-sm"
        type="number"
        inputMode="decimal"
        step={step}
        min={min}
        max={max}
        aria-label={ariaLabel}
        disabled={disabled}
        value={text}
        onFocus={(event) => {
          focused.current = true;
          event.currentTarget.select();
        }}
        onChange={(event) => {
          setText(event.target.value);
          const bp = parsePercentToBp(event.target.value);
          if (bp != null) {
            const clamped = Math.min(max * 100, Math.max(min * 100, bp));
            lastValue.current = clamped;
            onChange(clamped);
          }
        }}
        onBlur={(event) => {
          focused.current = false;
          commit(event.target.value);
        }}
      />
      <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-xs" style={{ color: 'var(--text-faint)' }}>
        %
      </span>
    </div>
  );
}
