import type { SupabaseClient } from '@supabase/supabase-js';
import type { Appointment } from '../types';
import fixtures from './fixtures.json';

export const previewAppointments: Appointment[] = [
  {
    id: 'apt-1',
    clientId: 'cli-1',
    clientName: fixtures.sampleTherapist.clientA,
    clientAvatar: '',
    clientPhone: '',
    date: fixtures.sampleTherapist.dateA,
    time: fixtures.sampleTherapist.timeA,
    startsAt: new Date(Date.now() + 86400000).toISOString(),
    type: 'online',
    status: 'confirmed',
    durationMinutes: 45,
    clinicalNotes: '',
  },
  {
    id: 'apt-2',
    clientId: 'cli-2',
    clientName: fixtures.sampleTherapist.clientB,
    clientAvatar: '',
    clientPhone: '',
    date: fixtures.sampleTherapist.dateB,
    time: fixtures.sampleTherapist.timeB,
    startsAt: new Date(Date.now() + 2 * 86400000).toISOString(),
    type: 'in_person',
    status: 'pending',
    durationMinutes: 60,
    officeName: fixtures.sampleTherapist.office,
    clinicalNotes: '',
  },
];

export function createPreviewSupabaseClient(): SupabaseClient {
  const mockAccount = {
    complete: true,
    full_name: fixtures.sampleTherapist.name,
    bio: fixtures.sampleTherapist.bio,
    medical_council_number: '45129',
    specialty: 'CBT',
    degree: 'PhD',
    visit_kinds: ['online', 'in_person'],
    iban: fixtures.sampleTherapist.iban,
    iban_status: 'approved',
  };

  const mockOpsSummary = {
    applications_pending: 2,
    contracts_pending: 1,
    review: 3,
    bank: 1,
    manual: 2,
    total: 18500000,
    confirmed: 14,
    payments: 19,
    clients: 42,
    team: 8,
    visits: 27,
    tests: 64,
    contracts: 6,
    articles_queue: 2,
    articles_live: 11,
    trend: [
      { day: new Date(Date.now() - 2 * 86400000).toISOString(), n: 4, total: 5200000 },
      { day: new Date(Date.now() - 86400000).toISOString(), n: 6, total: 7800000 },
      { day: new Date().toISOString(), n: 4, total: 5500000 },
    ],
  };

  const mockRows = {
    rows: [
      {
        id: 'row-1',
        title: fixtures.sampleTherapist.clientA,
        detail: 'online',
        ref: '10482910',
        stamp: new Date().toISOString(),
        visit: new Date(Date.now() + 86400000).toISOString(),
        state: 'review',
        amount: 1200000,
      },
      {
        id: 'row-2',
        title: fixtures.sampleTherapist.clientB,
        detail: 'in_person',
        ref: '10482911',
        stamp: new Date(Date.now() - 3600000).toISOString(),
        visit: new Date(Date.now() + 2 * 86400000).toISOString(),
        state: 'confirmed',
        amount: 1500000,
      },
    ],
    count: 2,
  };

  const mockTherapistAssessments = [
    {
      id: 'ast-preview-bdi',
      client_id: 'cli-1',
      test_type: 'پرسشنامه افسردگی بک (BDI-II)',
      result: 'نمره کل: ۳۰ از ۶۳ | شدت: شدید | خوشه شناختی-عاطفی: ۱۸ | خوشه بدنی-گیاهی: ۱۲',
      completed_at: new Date(Date.now() - 3 * 3600000).toISOString(),
      details: {
        version: 2,
        testKey: 'BDI2',
        testTitleFa: 'پرسشنامه افسردگی بک (BDI-II)',
        headline: 'شدت نشانه‌های افسردگی در بازه شدید — نیازمند بررسی بالینی اولویت‌دار',
        severityTone: 'severe',
        severityLabel: 'شدید',
        executiveSummary:
          'پاسخ‌های ثبت‌شده نشانگر بار بالای نشانه‌های افسردگی در دو هفته اخیر همراه با افت انرژی و فشار شناختی است. مرور این گزارش در ابتدای جلسه به اولویت‌بندی ایمنی و تنظیم برنامه حمایتی کمک می‌کند.',
        clinicalSummaryLine: 'BDI-II Total=30/63 (Severe) | Cog-Aff=18/42 | Somatic=12/21 | Item9=2',
        readinessLevel: 'priority_clinical_review',
        readinessLabel: 'اولویت بررسی بالینی',
        safetyAlert: {
          level: 'urgent',
          title: 'گزارش افکار آسیب به خود در گویه ۹ پرسشنامه بک',
          message:
            'مراجع در گویه ۹ امتیاز ۲ را انتخاب کرده است. ارزیابی ساختاریافته ایمنی و برنامه حمایتی در ابتدای جلسه پیشنهاد می‌شود.',
        },
        dimensions: [
          {
            label: 'نمره کل BDI-II',
            value: 30,
            max: 63,
            displayValue: '۳۰ از ۶۳',
            levelLabel: 'شدید',
            tone: 'error',
          },
          {
            label: 'خوشه شناختی-عاطفی',
            value: 18,
            max: 42,
            displayValue: '۱۸ از ۴۲',
            levelLabel: 'بالا',
            tone: 'warning',
          },
          {
            label: 'خوشه بدنی-گیاهی (خواب و انرژی)',
            value: 12,
            max: 21,
            displayValue: '۱۲ از ۲۱',
            levelLabel: 'بالا',
            tone: 'error',
          },
        ],
        patternInsights: [
          {
            title: 'درگیری هم‌زمان خواب، انرژی و افکار خودانتقادی',
            badge: 'الگوی بالینی کلیدی',
            tone: 'warning',
            body: 'نمره بالای خوشه بدنی در کنار خوشه شناختی نشان می‌دهد افت کیفیت خواب و خستگی روزانه می‌تواند چرخه نشخوار فکری را تشدید کند.',
          },
        ],
        strengths: [
          'مراجع با تکمیل کامل ارزیابی، آمادگی خود برای شفاف‌سازی وضعیت پیش از جلسه را نشان داده است.',
        ],
        attentionAreas: [
          'ارزیابی ایمنی گویه ۹ در ابتدای جلسه',
          'بررسی الگوی خواب، اشتها و سطح انرژی در دو هفته اخیر',
        ],
        suggestedSessionQuestions: [
          'در روزهایی که فشار فکری یا ناامیدی بالا می‌رود، چه محرک‌هایی بیشتر تکرار می‌شوند؟',
          'کدام حمایت‌های اطرافیان یا روتین‌های روزانه در گذشته به کاهش فشار کمک کرده‌اند؟',
        ],
        instrumentCitation: 'Beck, A. T., Steer, R. A., & Brown, G. K. (1996). BDI-II Manual.',
      },
    },
    {
      id: 'ast-preview-neo',
      client_id: 'cli-1',
      test_type: 'پرسشنامه جامع شخصیت نئو (NEO PI-R 240)',
      result: 'روانرنجورخویی: ۱۲۸ | برون‌گرایی: ۹۶ | گشودگی: ۱۳۴ | توافق‌پذیری: ۱۲۰ | وظیفه‌شناسی: ۱۳۸',
      completed_at: new Date(Date.now() - 26 * 3600000).toISOString(),
      details: {
        version: 2,
        testKey: 'NEO240',
        testTitleFa: 'پرسشنامه جامع شخصیت نئو (NEO PI-R 240)',
        headline: 'وظیفه‌شناسی و گشودگی بالا همراه با حساسیت هیجانی بالا',
        severityTone: 'mild',
        severityLabel: 'پروفایل جامع ۵ عاملی',
        executiveSummary:
          'پروفایل ۲۴۰ سؤالی ترکیب معیارهای درونی بالا (وظیفه‌شناسی) و کنجکاوی ذهنی (گشودگی) را در کنار واکنش‌پذیری هیجانی بالا (روانرنجورخویی) نشان می‌دهد که می‌تواند با کمال‌گرایی فرساینده همراه باشد.',
        clinicalSummaryLine: 'NEO-PI-R: N=128/192 | E=96/192 | O=134/192 | A=120/192 | C=138/192',
        readinessLevel: 'recommended_consultation',
        readinessLabel: 'مناسب مرور در جلسه',
        radarAxes: [
          { label: 'روانرنجورخویی (N)', shortLabel: 'روانرنجوری', value: 128, max: 192 },
          { label: 'برون‌گرایی (E)', shortLabel: 'برون‌گرایی', value: 96, max: 192 },
          { label: 'گشودگی (O)', shortLabel: 'گشودگی', value: 134, max: 192 },
          { label: 'توافق‌پذیری (A)', shortLabel: 'توافق‌پذیری', value: 120, max: 192 },
          { label: 'وظیفه‌شناسی (C)', shortLabel: 'وظیفه‌شناسی', value: 138, max: 192 },
        ],
        dimensions: [
          { label: 'روانرنجورخویی (N)', value: 128, max: 192, displayValue: '۱۲۸ از ۱۹۲', levelLabel: 'بالا', tone: 'warning' },
          { label: 'برون‌گرایی (E)', value: 96, max: 192, displayValue: '۹۶ از ۱۹۲', levelLabel: 'متعادل', tone: 'info' },
          { label: 'گشودگی به تجربه (O)', value: 134, max: 192, displayValue: '۱۳۴ از ۱۹۲', levelLabel: 'بالا', tone: 'success' },
          { label: 'توافق‌پذیری (A)', value: 120, max: 192, displayValue: '۱۲۰ از ۱۹۲', levelLabel: 'بالا', tone: 'success' },
          { label: 'وظیفه‌شناسی (C)', value: 138, max: 192, displayValue: '۱۳۸ از ۱۹۲', levelLabel: 'بالا', tone: 'success' },
        ],
        patternInsights: [
          {
            title: 'تعامل وظیفه‌شناسی بالا و حساسیت هیجانی (کمال‌گرایی)',
            badge: 'الگوی میان‌عاملی',
            tone: 'info',
            body: 'ترکیب C بالا و N بالا اغلب به استانداردهای سخت‌گیرانه نسبت به خود و اضطراب ناشی از خطا منجر می‌شود.',
          },
        ],
        strengths: ['تعهد بالا به پیگیری تمرین‌های جلسه و انعطاف فکری برای بازنگری الگوها'],
        attentionAreas: ['تعدیل استانداردهای سخت‌گیرانه و کاهش خودانتقادی'],
        suggestedSessionQuestions: [
          'در چه موقعیت‌هایی احساس می‌کنید استانداردهای شخصی‌تان به جای کمک، به منبع فشار تبدیل می‌شوند؟',
        ],
        instrumentCitation: 'Costa, P. T., & McCrae, R. R. (1992). NEO PI-R Professional Manual.',
      },
    },
    {
      id: 'ast-preview-dass-legacy',
      client_id: 'cli-2',
      test_type: 'DASS-21',
      result: 'افسردگی: ۱۰ (خفیف) | اضطراب: ۱۲ (متوسط) | استرس: ۱۶ (خفیف)',
      completed_at: new Date(Date.now() - 4 * 86400000).toISOString(),
      details: null,
    },
  ];

  const previewPng =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAGUlEQVR42mP8z8BQz0AEYBxVSF+FNAUAAA7HAQEJ8x0WAAAAAElFTkSuQmCC';

  const mockTicketDetails = {
    id: 'ticket-preview-1',
    ticket_code: 'PN-4F8A21C9',
    subject: 'پشتیبانی · قرارداد همکاری',
    category: 'contract',
    status: 'open',
    source: 'contract',
    contact: 'synthetic-guest@example.invalid',
    page_url: 'https://contract.panahpsych.ir/?invite=demo',
    is_guest: true,
    user_name: null,
    user_email: null,
    created_at: new Date(Date.now() - 1800000).toISOString(),
    updated_at: new Date(Date.now() - 1800000).toISOString(),
    messages: [
      {
        id: 'tmsg-preview-1',
        sender_role: 'user',
        body: 'سلام، هنگام بارگذاری تصویر امضا پیام خطای شبکه نمایش داده شد. تصویر خطا را پیوست کردم.',
        created_at: new Date(Date.now() - 1800000).toISOString(),
        attachments: [
          {
            id: 'tatt-preview-1',
            file_name: 'error-preview.png',
            mime_type: 'image/png',
            byte_size: 2048,
          },
        ],
      },
    ],
  };

  const stub = {
    rpc: async (fn: string, params?: Record<string, unknown>) => {
      if (fn === 'therapist_home') return { data: mockAccount, error: null };
      if (fn === 'my_visit_rates') return { data: { online_45: '1200000', in_person_60: '1500000' }, error: null };
      if (fn === 'submit_support_ticket') {
        return {
          data: {
            id: 'ticket-preview-new',
            ticket_code: 'PN-TEST1234',
            is_authenticated: true,
          },
          error: null,
        };
      }
      if (fn === 'panah_ticket_details') return { data: mockTicketDetails, error: null };
      if (fn === 'panah_ticket_messages') return { data: mockTicketDetails.messages, error: null };
      if (fn === 'panah_ticket_attachment') {
        return {
          data: {
            id: 'tatt-preview-1',
            file_name: 'error-preview.png',
            mime_type: 'image/png',
            byte_size: 2048,
            data_url: previewPng,
          },
          error: null,
        };
      }
      if (fn === 'panah_ticket_reply') return { data: 'tmsg-preview-reply', error: null };
      if (fn === 'therapist_client_assessments') {
        const clientId = typeof params?.p_client_id === 'string' ? params.p_client_id : null;
        const rows = clientId
          ? mockTherapistAssessments.filter((r) => r.client_id === clientId)
          : mockTherapistAssessments;
        return { data: rows, error: null };
      }
      if (fn === 'panah_ops') {
        if (params?.area === 'summary') return { data: mockOpsSummary, error: null };
        if (params?.area === 'tickets') {
          return {
            data: {
              rows: [
                {
                  id: 'ticket-preview-1',
                  title: 'پشتیبانی · قرارداد همکاری',
                  detail: 'کاربر مهمان · contract · contract · دارای تصویر پیوست',
                  ref: 'PN-4F8A21C9 · synthetic-guest@example.invalid',
                  stamp: new Date(Date.now() - 1800000).toISOString(),
                  state: 'open',
                },
              ],
              count: 1,
            },
            error: null,
          };
        }
        if (params?.area === 'contracts') {
          return {
            data: {
              rows: [
                {
                  id: 'contract-preview-1',
                  title: 'دکتر نمونه آزمایشی',
                  detail: 'امضای تصویری · کد ملی 0010350829 · 09123456789',
                  ref: 'CONTRACT-PREVIEW-01',
                  stamp: new Date().toISOString(),
                  state: 'approved',
                },
                {
                  id: 'contract-preview-2',
                  title: 'دکتر همکار فعال',
                  detail: 'امضای تصویری · کد ملی 0010350829 · 09123456780 · حساب فعال دارد',
                  ref: 'CONTRACT-PREVIEW-02',
                  stamp: new Date(Date.now() - 86400000).toISOString(),
                  state: 'approved',
                },
              ],
              count: 2,
            },
            error: null,
          };
        }
        if (params?.area === 'site') return { data: { title: '', intro: '', banner: '', articleTitle: '', articleBody: '', zibal: 'on', digipay: 'on', blu: 'on' }, error: null };
        return { data: mockRows, error: null };
      }
      if (fn === 'panah_articles') return { data: { counts: { submitted: 0, in_review: 2, live: 11, pending_comments: 1 }, count: 0, rows: [] }, error: null };
      if (fn === 'panah_article_comments') return { data: { rows: [] }, error: null };
      return { data: {}, error: null };
    },
    functions: {
      invoke: async (name: string) => {
        if (name === 'create-psychologist') {
          return {
            data: {
              success: true,
              upgraded_existing_account: false,
              psychologist: {
                id: 'psy-preview-1',
                username: 'panah48291',
                email: 'synthetic-preview@example.invalid',
                phone: '09123456789',
                full_name: 'دکتر نمونه آزمایشی',
                specialty: 'روان‌درمانی شناختی رفتاری',
                initial_password: 'Test#Preview94',
              },
            },
            error: null,
          };
        }
        return { data: {}, error: null };
      },
    },
    from: () => {
      const chain: Record<string, unknown> = {
        select: () => chain,
        eq: () => chain,
        is: () => chain,
        gt: () => chain,
        not: () => chain,
        order: async () => ({ data: [], error: null }),
        maybeSingle: async () => ({ data: null, error: null }),
        single: async () => ({ data: null, error: null }),
      };
      return chain;
    },
  };

  return stub as unknown as SupabaseClient;
}
