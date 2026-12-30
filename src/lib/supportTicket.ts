export type SupportSource = 'landing' | 'app' | 'contract' | 'admin';

export type SupportSectionKey =
  | 'general'
  | 'booking'
  | 'payment'
  | 'assessments'
  | 'articles'
  | 'workshops'
  | 'surveys'
  | 'collaboration'
  | 'contract'
  | 'account'
  | 'therapist_panel'
  | 'admin_panel'
  | 'technical'
  | 'other';

export interface SupportSectionOption {
  value: SupportSectionKey;
  label: string;
  placeholder: string;
}

export const SUPPORT_SECTIONS: readonly SupportSectionOption[] = [
  {
    value: 'therapist_panel',
    label: 'پنل درمانگران',
    placeholder: 'مثلاً: در یکی از بخش‌های پنل درمانگران با مشکل یا سوال روبه‌رو شدم...',
  },
  {
    value: 'booking',
    label: 'نوبت‌دهی و تقویم',
    placeholder: 'مثلاً: هنگام تنظیم ساعت کاری یا مشاهده نوبت رزروشده خطا نمایش داده شد...',
  },
  {
    value: 'payment',
    label: 'پرداخت و امور مالی',
    placeholder: 'مثلاً: درباره تعرفه جلسات، تسویه یا شماره شبا سوال دارم...',
  },
  {
    value: 'account',
    label: 'پروفایل و حساب کاربری',
    placeholder: 'مثلاً: هنگام ورود، تغییر رمز یا ویرایش اطلاعات پروفایل مشکلی پیش آمد...',
  },
  {
    value: 'contract',
    label: 'قرارداد همکاری',
    placeholder: 'مثلاً: در بررسی یا امضای قرارداد همکاری سوال دارم...',
  },
  {
    value: 'collaboration',
    label: 'درخواست همکاری',
    placeholder: 'مثلاً: در وضعیت درخواست همکاری یا مدارک ارسالی ابهام دارم...',
  },
  {
    value: 'assessments',
    label: 'آزمون‌های روان‌شناسی',
    placeholder: 'مثلاً: درباره کارنامه یا نمایش نتایج آزمون مراجع سوال دارم...',
  },
  {
    value: 'articles',
    label: 'مقالات و نویسندگی',
    placeholder: 'مثلاً: درباره انتشار یا بررسی مقاله سوال دارم...',
  },
  {
    value: 'workshops',
    label: 'کارگاه‌های آموزشی',
    placeholder: 'مثلاً: درباره ثبت یا مدیریت کارگاه آموزشی سوال دارم...',
  },
  {
    value: 'surveys',
    label: 'پرسشنامه‌های دانشجویی',
    placeholder: 'مثلاً: درباره پرسشنامه‌های پژوهشی سوال دارم...',
  },
  {
    value: 'admin_panel',
    label: 'پنل مدیریت',
    placeholder: 'مثلاً: نیاز به بررسی یک مورد یا گزارش در پنل مدیریت دارم...',
  },
  {
    value: 'technical',
    label: 'مشکل فنی یا خطای سیستمی',
    placeholder: 'توضیح دهید چه کاری انجام دادید و چه خطایی دیدید...',
  },
  {
    value: 'general',
    label: 'پشتیبانی عمومی',
    placeholder: 'سوال یا درخواست خود را به‌صورت کوتاه و شفاف بنویسید...',
  },
  {
    value: 'other',
    label: 'سایر موارد',
    placeholder: 'توضیحات خود را اینجا بنویسید...',
  },
] as const;

export const SUPPORT_SECTION_LABELS: Record<string, string> = Object.fromEntries(
  SUPPORT_SECTIONS.map((s) => [s.value, s.label]),
);

export const SUPPORT_SOURCE_LABELS: Record<string, string> = {
  landing: 'سایت اصلی',
  app: 'پنل درمانگران',
  contract: 'پورتال قرارداد',
  admin: 'پنل مدیریت',
};

export function detectSupportSection(
  source: SupportSource,
  _pathname = typeof window !== 'undefined' ? window.location.pathname : '/',
  search = typeof window !== 'undefined' ? window.location.search : '',
): SupportSectionKey {
  const sectionParam = new URLSearchParams(search).get('section') || '';

  if (source === 'admin') {
    if (['payments', 'gateways', 'income', 'bank', 'ledger'].includes(sectionParam)) return 'payment';
    if (sectionParam === 'contracts') return 'contract';
    if (sectionParam === 'applications') return 'collaboration';
    if (sectionParam === 'articles') return 'articles';
    if (sectionParam === 'tests') return 'assessments';
    if (['visits', 'rates'].includes(sectionParam)) return 'booking';
    return 'admin_panel';
  }

  if (source === 'app') {
    if (sectionParam === 'finance') return 'payment';
    if (sectionParam === 'schedule') return 'booking';
    if (sectionParam === 'profile') return 'account';
    return 'therapist_panel';
  }

  if (source === 'contract') return 'contract';
  return 'general';
}

export interface PreparedAttachment {
  fileName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  byteSize: number;
  dataUrl: string;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
const MAX_RAW_BYTES = 10 * 1024 * 1024; // 10 MB source limit
const TARGET_MAX_DATA_URL_LEN = 700_000; // ~510 KB binary
const HARD_MAX_DATA_URL_LEN = 2_600_000; // ~1.9 MB binary (below server 2 MB limit)
const JPEG_RE = /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/;
const PNG_RE = /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$/;
const WEBP_RE = /^data:image\/webp;base64,UklGR[A-Za-z0-9+/]+={0,2}$/;

function isValidImageDataUrl(dataUrl: string): dataUrl is string {
  return JPEG_RE.test(dataUrl) || PNG_RE.test(dataUrl) || WEBP_RE.test(dataUrl);
}

function estimateBase64Bytes(dataUrl: string): number {
  const b64 = dataUrl.split(',')[1] || '';
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
}

function cleanFileName(name: string): string {
  return (name || 'screenshot.jpg').replace(/[\\/\u0000-\u001f]+/g, '').trim().slice(0, 120) || 'screenshot.jpg';
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('خواندن فایل تصویر ناموفق بود.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('decode_failed'));
    img.src = src;
  });
}

function encodeToJpeg(source: CanvasImageSource, srcW: number, srcH: number): string | null {
  if (!srcW || !srcH) return null;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let maxDim = 1600;
  let best = '';
  for (let pass = 0; pass < 3; pass++) {
    const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
    canvas.width = Math.max(1, Math.round(srcW * scale));
    canvas.height = Math.max(1, Math.round(srcH * scale));
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);

    const qualities = pass === 0 ? [0.84, 0.74, 0.64] : [0.68, 0.56, 0.46];
    for (const q of qualities) {
      const candidate = canvas.toDataURL('image/jpeg', q);
      if (JPEG_RE.test(candidate)) {
        best = candidate;
        if (candidate.length <= TARGET_MAX_DATA_URL_LEN) {
          canvas.width = 0;
          canvas.height = 0;
          return candidate;
        }
      }
    }
    maxDim = Math.max(720, Math.round(maxDim * 0.72));
  }
  canvas.width = 0;
  canvas.height = 0;
  return best || null;
}

export async function compressSupportImage(file: File): Promise<PreparedAttachment> {
  if (!file || !file.size) {
    throw new Error('فایل انتخاب‌شده خالی است.');
  }
  if (!ALLOWED_TYPES.includes(file.type as (typeof ALLOWED_TYPES)[number])) {
    throw new Error('فقط تصاویر JPG، PNG یا WebP مجاز هستند.');
  }
  if (file.size > MAX_RAW_BYTES) {
    throw new Error('حجم تصویر نباید بیشتر از ۱۰ مگابایت باشد.');
  }

  // Keep already-compact, genuinely valid files untouched
  if (file.size <= 350 * 1024) {
    const raw = await readAsDataUrl(file);
    if (isValidImageDataUrl(raw) && raw.length <= TARGET_MAX_DATA_URL_LEN) {
      return {
        fileName: cleanFileName(file.name),
        mimeType: file.type as PreparedAttachment['mimeType'],
        byteSize: estimateBase64Bytes(raw),
        dataUrl: raw,
      };
    }
  }

  let compressed: string | null = null;
  if (typeof createImageBitmap === 'function') {
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(file);
      compressed = encodeToJpeg(bitmap, bitmap.width, bitmap.height);
    } catch {
      // Fall back to HTMLImageElement below
    } finally {
      bitmap?.close?.();
    }
  }

  if (!compressed) {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await loadImage(objectUrl);
      compressed = encodeToJpeg(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
    } catch {
      compressed = null;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  if (compressed && isValidImageDataUrl(compressed) && compressed.length <= HARD_MAX_DATA_URL_LEN) {
    const baseName = cleanFileName(file.name).replace(/\.[^.]+$/, '');
    return {
      fileName: `${baseName || 'screenshot'}.jpg`,
      mimeType: 'image/jpeg',
      byteSize: estimateBase64Bytes(compressed),
      dataUrl: compressed,
    };
  }

  if (file.size <= 1.8 * 1024 * 1024) {
    const raw = await readAsDataUrl(file);
    if (isValidImageDataUrl(raw) && raw.length <= HARD_MAX_DATA_URL_LEN) {
      return {
        fileName: cleanFileName(file.name),
        mimeType: file.type as PreparedAttachment['mimeType'],
        byteSize: estimateBase64Bytes(raw),
        dataUrl: raw,
      };
    }
  }

  throw new Error('پردازش این تصویر ممکن نشد. لطفاً یک تصویر JPG یا PNG سبک‌تر انتخاب کنید.');
}

export function formatPersianBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '۰ کیلوبایت';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024)).toLocaleString('fa-IR')} کیلوبایت`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', '٫').replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])} مگابایت`;
}

export function safePageUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const u = new URL(window.location.href);
    for (const key of ['access_token', 'refresh_token', 'code', 'token', 'invite', 'fix']) {
      if (u.searchParams.has(key)) u.searchParams.set(key, 'redacted');
    }
    const cleanHash = /(?:access_token|refresh_token|fix=|token=)/i.test(u.hash) ? '' : u.hash;
    return `${u.origin}${u.pathname}${u.search}${cleanHash}`.slice(0, 500);
  } catch {
    return null;
  }
}

export function safeExternalUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

export function safeContactHref(contact?: string | null): { href: string; label: string } | null {
  if (!contact) return null;
  const trimmed = contact.trim();
  if (/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(trimmed)) {
    return { href: `mailto:${trimmed}`, label: trimmed };
  }
  const normalized = trimmed.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 15)).replace(/[\s-]/g, '');
  if (/^(?:\+?98|0)?9\d{9}$/.test(normalized) || /^\+[1-9]\d{7,14}$/.test(normalized)) {
    const tel = normalized.startsWith('+')
      ? normalized
      : normalized.startsWith('98')
        ? `+${normalized}`
        : `+98${normalized.replace(/^0/, '')}`;
    return { href: `tel:${tel}`, label: trimmed };
  }
  return null;
}
