import { cn } from '@/lib/utils';
import { getPasswordStrength } from '@/schemas/auth.schema';

export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const strength = getPasswordStrength(password);

  return (
    <div className="flex items-center gap-gutter-sm pt-0.5">
      <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((level) => (
          <span
            key={level}
            className={cn(
              'h-1.5 rounded-full transition-colors',
              strength.score >= level
                ? strength.score <= 1
                  ? 'bg-error'
                  : strength.score === 2
                    ? 'bg-rose-gold'
                    : 'bg-success'
                : 'bg-outline-variant/50'
            )}
          />
        ))}
      </div>
      <span className="font-label text-label-sm text-on-surface-variant">{strength.label}</span>
    </div>
  );
}
