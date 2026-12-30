import React, { useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Check, CheckCircle2, Copy, Headset, ImagePlus, Sparkles, X } from 'lucide-react';
import { Alert, Button, Field, Input, Modal, Select, Textarea } from '../ui';
import {
  SUPPORT_SECTIONS,
  SUPPORT_SECTION_LABELS,
  compressSupportImage,
  detectSupportSection,
  formatPersianBytes,
  safePageUrl,
  type PreparedAttachment,
  type SupportSectionKey,
  type SupportSource,
} from '../lib/supportTicket';

interface SupportTicketWidgetProps {
  client: SupabaseClient;
  source: Exclude<SupportSource, 'contract'>;
  defaultContact?: string;
  isAuthenticated?: boolean;
}

interface SubmitSuccess {
  ticketCode: string;
  sectionLabel: string;
}

export function SupportTicketWidget({
  client,
  source,
  defaultContact = '',
  isAuthenticated = false,
}: SupportTicketWidgetProps) {
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<SupportSectionKey>(() => detectSupportSection(source));
  const [autoDetectedSection, setAutoDetectedSection] = useState<SupportSectionKey>(() =>
    detectSupportSection(source),
  );
  const [description, setDescription] = useState('');
  const [contact, setContact] = useState(defaultContact);
  const [attachment, setAttachment] = useState<PreparedAttachment | null>(null);
  const [processingImage, setProcessingImage] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<SubmitSuccess | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setContact((prev) => prev || defaultContact);
  }, [defaultContact]);

  function openModal() {
    const detected = detectSupportSection(source);
    setAutoDetectedSection(detected);
    setSection(detected);
    setError('');
    setSuccess(null);
    setCopiedCode(false);
    setOpen(true);
  }

  function closeModal() {
    if (submitting) return;
    setOpen(false);
    window.setTimeout(() => {
      setError('');
      setSuccess(null);
      setCopiedCode(false);
      setDescription('');
      setAttachment(null);
      setDragging(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }, 180);
  }

  async function handleFile(file: File | null | undefined) {
    if (!file) return;
    setError('');
    setProcessingImage(true);
    try {
      const prepared = await compressSupportImage(file);
      setAttachment(prepared);
    } catch (err) {
      setAttachment(null);
      setError(err instanceof Error ? err.message : 'بارگذاری تصویر با خطا مواجه شد.');
    } finally {
      setProcessingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void handleFile(file);
          return;
        }
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = description.trim();
    if (trimmed.length < 5) {
      setError('لطفاً حداقل ۵ نویسه درباره درخواست یا مشکل خود بنویسید.');
      return;
    }
    if (processingImage) {
      setError('لطفاً تا پایان آماده‌سازی تصویر صبر کنید.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const { data, error: rpcError } = await client.rpc('submit_support_ticket', {
        p_source: source,
        p_category: section,
        p_description: trimmed,
        p_subject: null,
        p_contact: isAuthenticated ? (defaultContact.trim() || null) : (contact.trim() || null),
        p_page_url: safePageUrl(),
        p_user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
        p_attachment_name: attachment?.fileName || null,
        p_attachment_data_url: attachment?.dataUrl || null,
      });
      if (rpcError) throw rpcError;
      const ticketCode =
        data && typeof data === 'object' && 'ticket_code' in data
          ? String((data as { ticket_code: unknown }).ticket_code || '')
          : '';
      setSuccess({
        ticketCode,
        sectionLabel: SUPPORT_SECTION_LABELS[section] || section,
      });
    } catch (err) {
      const msg = err && typeof err === 'object' && 'message' in err ? String((err as { message: unknown }).message) : '';
      if (msg.includes('rate_limited')) {
        setError('تعداد تیکت‌های ارسالی شما در یک ساعت گذشته به سقف رسیده است. کمی بعد دوباره تلاش کنید.');
      } else if (msg.includes('invalid_attachment_type')) {
        setError('فرمت تصویر پیوست معتبر نیست. فقط JPG، PNG و WebP مجاز هستند.');
      } else if (msg.includes('invalid_attachment_size')) {
        setError('حجم تصویر پیوست بیش از حد مجاز است.');
      } else if (msg.includes('invalid_body')) {
        setError('توضیحات باید بین ۵ تا ۲۰۰۰ نویسه باشد.');
      } else {
        setError('ثبت تیکت انجام نشد. لطفاً اتصال اینترنت را بررسی کرده و دوباره تلاش کنید.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  const activeOption = SUPPORT_SECTIONS.find((s) => s.value === section) ?? SUPPORT_SECTIONS[0];

  return (
    <>
      <div className="no-print print:hidden fixed bottom-[calc(20px+env(safe-area-inset-bottom))] right-[calc(20px+env(safe-area-inset-right))] sm:bottom-[calc(24px+env(safe-area-inset-bottom))] sm:right-[calc(24px+env(safe-area-inset-right))] z-[var(--pnh-z-sticky)]">
        <button
          type="button"
          onClick={openModal}
          aria-label="پشتیبانی آنلاین و ثبت تیکت"
          className="group relative flex h-[52px] w-[52px] sm:h-14 sm:w-14 items-center justify-center rounded-full bg-[var(--pnh-btn-bg)] text-[var(--pnh-btn-text)] border border-[var(--pnh-border)] shadow-[var(--pnh-shadow-md)] hover:-translate-y-0.5 active:scale-95 transition-[transform,box-shadow,background-color] duration-200 cursor-pointer pnh-focus-ring"
        >
          <Headset className="h-6 w-6 shrink-0" strokeWidth={1.9} aria-hidden="true" />
          <span
            role="presentation"
            className="hidden sm:inline-flex items-center pointer-events-none opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 absolute right-full mr-3 whitespace-nowrap rounded-[var(--pnh-radius-pill)] border border-[var(--pnh-border)] bg-[var(--pnh-surface)] px-3 py-1.5 text-xs font-bold text-[var(--pnh-text)] shadow-[var(--pnh-shadow-sm)]"
          >
            پشتیبانی آنلاین و ثبت تیکت
          </span>
        </button>
      </div>

      <Modal
        open={open}
        onClose={closeModal}
        sheetOnMobile
        closeLabel="بستن"
        size="sm"
        title={
          <span className="inline-flex items-center gap-2">
            <Headset className="w-5 h-5 text-[var(--pnh-primary-text)] shrink-0" aria-hidden="true" />
            <span>پشتیبانی آنلاین و ثبت تیکت</span>
          </span>
        }
        description="توضیح خود را بنویسید و در صورت نیاز تصویر پیوست کنید تا مستقیماً به پنل مدیریت ارسال شود."
      >
        {success ? (
          <div className="space-y-4 py-2 text-center">
            <CheckCircle2 className="w-12 h-12 mx-auto text-[var(--pnh-primary-text)]" aria-hidden="true" />
            <div className="space-y-1.5">
              <p className="text-base font-bold text-[var(--pnh-text)]">تیکت شما با موفقیت ثبت شد</p>
              <p className="text-sm text-[var(--pnh-text-muted)] leading-relaxed">
                درخواست شما در بخش «{success.sectionLabel}» مستقیماً در پنل مدیریت پناه ثبت شد و در اسرع وقت بررسی می‌شود.
              </p>
            </div>
            {success.ticketCode && (
              <div className="inline-flex items-center gap-2 rounded-[var(--pnh-radius-pill)] border border-[var(--pnh-border)] bg-[var(--pnh-surface-elevated)] px-4 py-2 text-xs font-bold text-[var(--pnh-text)]">
                <span>کد پیگیری:</span>
                <bdi dir="ltr" className="font-mono text-sm">
                  {success.ticketCode}
                </bdi>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(success.ticketCode);
                      setCopiedCode(true);
                    } catch {
                      setCopiedCode(false);
                    }
                  }}
                  aria-label="کپی کد پیگیری"
                  className="inline-flex items-center justify-center rounded-full p-1 hover:bg-[var(--pnh-surface-muted)] cursor-pointer"
                >
                  {copiedCode ? (
                    <Check className="w-3.5 h-3.5 text-[var(--pnh-success)]" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[var(--pnh-text-muted)]" aria-hidden="true" />
                  )}
                </button>
              </div>
            )}
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={() => {
                  setSuccess(null);
                  setDescription('');
                  setAttachment(null);
                  setCopiedCode(false);
                }}
              >
                ثبت تیکت دیگر
              </Button>
              <Button type="button" variant="primary" className="flex-1" onClick={closeModal}>
                بستن
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} onPaste={handlePaste} className="space-y-4">
            <Field
              label={
                <span className="inline-flex flex-wrap items-center gap-2">
                  <span>بخش مربوطه</span>
                  {section === autoDetectedSection && (
                    <span className="inline-flex items-center gap-1 rounded-[var(--pnh-radius-pill)] bg-[var(--pnh-success-bg)] border border-[var(--pnh-success-border)] px-2 py-0.5 text-[11px] font-semibold text-[var(--pnh-success)]">
                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                      <span>انتخاب خودکار</span>
                    </span>
                  )}
                </span>
              }
              htmlFor="pnh-support-section"
            >
              <Select
                id="pnh-support-section"
                value={section}
                onChange={(e) => setSection(e.target.value as SupportSectionKey)}
                disabled={submitting}
              >
                {SUPPORT_SECTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label="توضیحات"
              htmlFor="pnh-support-description"
              hint={`${description.length.toLocaleString('fa-IR')} / ۲٬۰۰۰ نویسه`}
            >
              <Textarea
                id="pnh-support-description"
                rows={4}
                maxLength={2000}
                required
                placeholder={activeOption.placeholder}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={submitting}
              />
            </Field>

            <Field
              label="تصویر پیوست (اختیاری)"
              htmlFor="pnh-support-image"
              hint="JPG، PNG یا WebP تا ۱۰ مگابایت · امکان کشیدن و رها کردن یا Paste اسکرین‌شات"
            >
              <input
                ref={fileInputRef}
                id="pnh-support-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={submitting || processingImage}
                onChange={(e) => void handleFile(e.target.files?.[0])}
              />
              {attachment ? (
                <div className="flex items-center gap-3 rounded-[var(--pnh-radius-md)] border border-[var(--pnh-border)] bg-[var(--pnh-surface-elevated)] p-2.5">
                  <img
                    src={attachment.dataUrl}
                    alt="پیش‌نمایش تصویر پیوست"
                    className="h-14 w-14 shrink-0 rounded-[var(--pnh-radius-sm)] object-cover border border-[var(--pnh-border)] bg-white"
                  />
                  <div className="min-w-0 flex-1 text-start">
                    <p className="truncate text-xs font-bold text-[var(--pnh-text)]">
                      {attachment.fileName}
                    </p>
                    <p className="text-[11px] text-[var(--pnh-text-muted)]">
                      {formatPersianBytes(attachment.byteSize)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachment(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    disabled={submitting}
                    aria-label="حذف تصویر پیوست"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--pnh-border)] bg-[var(--pnh-surface)] text-[var(--pnh-text-muted)] hover:text-[var(--pnh-error)] hover:border-[var(--pnh-error-border)] cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={submitting || processingImage}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    void handleFile(e.dataTransfer.files?.[0]);
                  }}
                  className={`flex w-full items-center justify-center gap-2 rounded-[var(--pnh-radius-md)] border border-dashed px-4 py-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                    dragging
                      ? 'border-[var(--pnh-primary-strong)] bg-[var(--pnh-surface-muted)] text-[var(--pnh-text)]'
                      : 'border-[var(--pnh-border)] bg-[var(--pnh-surface-elevated)] text-[var(--pnh-text-muted)] hover:border-[var(--pnh-primary-strong)] hover:text-[var(--pnh-text)]'
                  }`}
                >
                  <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{processingImage ? 'در حال بهینه‌سازی تصویر…' : 'انتخاب یا رها کردن تصویر / اسکرین‌شات'}</span>
                </button>
              )}
            </Field>

            {!isAuthenticated ? (
              <Field
                label="راه ارتباطی (اختیاری)"
                htmlFor="pnh-support-contact"
                hint="برای دریافت پاسخ پشتیبانی، ایمیل یا شماره تماس خود را وارد کنید."
              >
                <Input
                  id="pnh-support-contact"
                  type="text"
                  maxLength={150}
                  placeholder="ایمیل یا شماره تماس"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  disabled={submitting}
                />
              </Field>
            ) : (
              defaultContact && (
                <p className="text-[11px] text-[var(--pnh-text-muted)]">
                  ارسال از حساب: <bdi dir="ltr">{defaultContact}</bdi>
                </p>
              )
            )}

            {error && <Alert tone="error">{error}</Alert>}

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={closeModal} disabled={submitting}>
                انصراف
              </Button>
              <Button type="submit" variant="primary" loading={submitting} disabled={processingImage}>
                ارسال تیکت پشتیبانی
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
