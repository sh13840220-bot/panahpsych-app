import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from './cn';
import { IconButton } from './Button';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  closeLabel?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  sheetOnMobile?: boolean;
  className?: string;
}

const maxWidthMap = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-3xl',
};

export function Modal({
  open,
  onClose,
  title,
  description,
  closeLabel = 'Close',
  children,
  size = 'md',
  sheetOnMobile = false,
  className,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    panel?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key === 'Tab' && panel) {
        const focusables = panel.querySelectorAll<HTMLElement>(
          'a[href], button:not(:disabled), textarea:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])',
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      prevFocus?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={cn(
        'fixed inset-0 z-[var(--pnh-z-modal)] flex justify-center bg-black/45 backdrop-blur-[4px] p-0 sm:p-4',
        sheetOnMobile ? 'items-end sm:items-center' : 'items-center p-4',
      )}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        className={cn(
          'w-full bg-[var(--pnh-surface)] text-[var(--pnh-text)] border border-[var(--pnh-border)] shadow-[var(--pnh-shadow-md)] outline-none overflow-y-auto max-h-[90vh]',
          sheetOnMobile
            ? 'rounded-t-[var(--pnh-radius-xl)] sm:rounded-[var(--pnh-radius-lg)]'
            : 'rounded-[var(--pnh-radius-lg)]',
          maxWidthMap[size],
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-5 pb-4 border-b border-[var(--pnh-divider)]">
          <div className="min-w-0 text-start">
            <h2 className="text-lg sm:text-xl font-bold text-[var(--pnh-text)] leading-snug">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-sm text-[var(--pnh-text-muted)]">{description}</p>
            )}
          </div>
          <IconButton label={closeLabel} variant="ghost" size="sm" onClick={onClose}>
            <X className="w-5 h-5" aria-hidden="true" />
          </IconButton>
        </div>
        <div className="p-5 sm:p-6">{children}</div>
      </div>
    </div>
  );
}

export function BottomSheet(props: Omit<ModalProps, 'sheetOnMobile'>) {
  return <Modal {...props} sheetOnMobile />;
}
