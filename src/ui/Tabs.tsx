import React from 'react';
import { cn } from './cn';

export interface TabOption<T extends string> {
  id: T;
  label: React.ReactNode;
  count?: React.ReactNode;
}

export interface TabsProps<T extends string> {
  items: ReadonlyArray<TabOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  className,
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn('flex flex-wrap items-center gap-2', className)}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              'inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-[var(--pnh-radius-pill)] border text-sm font-semibold cursor-pointer',
              'transition-[background-color,border-color,color] duration-[var(--pnh-duration-fast)] ease-[var(--pnh-ease)] pnh-focus-ring',
              active
                ? 'bg-[var(--pnh-btn-bg)] text-[var(--pnh-btn-text)] border-transparent'
                : 'bg-[var(--pnh-surface)] text-[var(--pnh-text-muted)] border-[var(--pnh-border)] hover:text-[var(--pnh-text)] hover:border-[var(--pnh-primary)]',
            )}
          >
            <span>{item.label}</span>
            {item.count !== undefined && (
              <span
                className={cn(
                  'inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full text-xs font-bold',
                  active
                    ? 'bg-black/15 text-current'
                    : 'bg-[var(--pnh-surface-muted)] text-[var(--pnh-text)]',
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function SegmentedControl<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  className,
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex flex-wrap items-center gap-1 p-1 rounded-[var(--pnh-radius-pill)] bg-[var(--pnh-surface-muted)] border border-[var(--pnh-border)]',
        className,
      )}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              'inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-1.5 rounded-[var(--pnh-radius-pill)] text-sm font-semibold cursor-pointer',
              'transition-[background-color,color,box-shadow] duration-[var(--pnh-duration-fast)] ease-[var(--pnh-ease)] pnh-focus-ring',
              active
                ? 'bg-[var(--pnh-surface)] text-[var(--pnh-text)] shadow-[var(--pnh-shadow-sm)]'
                : 'text-[var(--pnh-text-muted)] hover:text-[var(--pnh-text)]',
            )}
          >
            <span>{item.label}</span>
            {item.count !== undefined && <span className="text-xs opacity-75">{item.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
