import React from 'react';
import { UserRound } from 'lucide-react';
import { cn } from './cn';

export interface StepperProps {
  steps: ReadonlyArray<string>;
  currentIndex: number;
  ariaLabel: string;
  className?: string;
}

export function Stepper({ steps, currentIndex, ariaLabel, className }: StepperProps) {
  return (
    <ol
      aria-label={ariaLabel}
      className={cn('grid gap-2 list-none p-0 m-0', className)}
      style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
    >
      {steps.map((step, i) => {
        const done = i <= currentIndex;
        const active = i === currentIndex;
        return (
          <li
            key={step}
            aria-current={active ? 'step' : undefined}
            className="flex flex-col items-center text-center gap-2"
          >
            <span
              className={cn(
                'block w-full h-1.5 rounded-full transition-colors duration-[var(--pnh-duration-base)]',
                done ? 'bg-[var(--pnh-primary-strong)]' : 'bg-[var(--pnh-border)]/50',
              )}
            />
            <span
              className={cn(
                'text-[11px] sm:text-xs leading-tight',
                active
                  ? 'text-[var(--pnh-primary-text)] font-bold'
                  : done
                    ? 'text-[var(--pnh-text)] font-medium'
                    : 'text-[var(--pnh-text-muted)]',
              )}
            >
              {step}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export interface ProgressBarProps {
  value: number;
  max: number;
  label?: string;
  className?: string;
}

export function ProgressBar({ value, max, label, className }: ProgressBarProps) {
  const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className={cn(
        'w-full h-2 rounded-full bg-[var(--pnh-surface-muted)] overflow-hidden',
        className,
      )}
    >
      <div
        className="h-full rounded-full bg-[var(--pnh-primary-strong)] transition-[width] duration-[var(--pnh-duration-base)] ease-[var(--pnh-ease)]"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export interface AvatarProps {
  src?: string | null;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const avatarSizes = {
  sm: 'w-10 h-10',
  md: 'w-14 h-14',
  lg: 'w-20 h-20',
};

export function Avatar({ src, alt, size = 'md', className }: AvatarProps) {
  const [failed, setFailed] = React.useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={cn(
          'rounded-full object-cover border border-[var(--pnh-border)] shrink-0 bg-[var(--pnh-surface-muted)]',
          avatarSizes[size],
          className,
        )}
      />
    );
  }

  return (
    <span
      aria-label={alt}
      className={cn(
        'inline-flex items-center justify-center rounded-full border border-[var(--pnh-border)] bg-[var(--pnh-surface-muted)] text-[var(--pnh-primary-text)] shrink-0',
        avatarSizes[size],
        className,
      )}
    >
      <UserRound className="w-1/2 h-1/2" aria-hidden="true" />
    </span>
  );
}
