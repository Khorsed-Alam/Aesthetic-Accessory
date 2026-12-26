import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';

export interface OtpInputProps {
  value: string;
  onChange: (next: string) => void;
  length?: number;
  disabled?: boolean;
  hasError?: boolean;
  idPrefix?: string;
}

/**
 * Accessible 6-digit OTP input with automatic focus advance, backspace handling,
 * arrow-key navigation, and full clipboard paste support.
 */
export function OtpInput({
  value,
  onChange,
  length = 6,
  disabled = false,
  hasError = false,
  idPrefix = 'otp-digit',
}: OtpInputProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] ?? '');

  const focusIndex = (idx: number) => {
    const clamped = Math.max(0, Math.min(length - 1, idx));
    refs.current[clamped]?.focus();
    refs.current[clamped]?.select();
  };

  const updateAt = (idx: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[idx] = '';
      onChange(next.join('').slice(0, length));
      return;
    }

    const next = [...digits];
    let cursor = idx;
    for (const ch of clean) {
      if (cursor >= length) break;
      next[cursor] = ch;
      cursor += 1;
    }
    onChange(next.join('').slice(0, length));
    if (cursor < length) focusIndex(cursor);
  };

  const handleKeyDown = (idx: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      if (digits[idx]) {
        const next = [...digits];
        next[idx] = '';
        onChange(next.join(''));
      } else if (idx > 0) {
        event.preventDefault();
        const next = [...digits];
        next[idx - 1] = '';
        onChange(next.join(''));
        focusIndex(idx - 1);
      }
    } else if (event.key === 'ArrowLeft' && idx > 0) {
      event.preventDefault();
      focusIndex(idx - 1);
    } else if (event.key === 'ArrowRight' && idx < length - 1) {
      event.preventDefault();
      focusIndex(idx + 1);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    event.preventDefault();
    onChange(pasted);
    focusIndex(Math.min(pasted.length, length - 1));
  };

  return (
    <div
      className="flex items-center justify-between gap-2 sm:gap-2.5"
      role="group"
      aria-label={`Enter ${length}-digit verification code`}
    >
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            refs.current[idx] = el;
          }}
          id={`${idPrefix}-${idx}`}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
          maxLength={length}
          value={digit}
          disabled={disabled}
          aria-label={`Digit ${idx + 1} of ${length}`}
          aria-invalid={hasError}
          onChange={(e) => updateAt(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          className={cn(
            'aspect-square h-11 w-full max-w-[50px] rounded-[12px] border bg-surface text-center font-mono text-title-lg font-semibold text-on-surface tabular-nums transition-all focus:outline-none focus:ring-2 disabled:opacity-50 sm:h-12',
            hasError
              ? 'border-error focus:border-error focus:ring-error/25'
              : 'border-outline-variant focus:border-primary focus:ring-primary/20'
          )}
        />
      ))}
    </div>
  );
}
