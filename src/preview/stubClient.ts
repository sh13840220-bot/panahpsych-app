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

  const stub = {
    rpc: async (fn: string, params?: Record<string, unknown>) => {
      if (fn === 'therapist_home') return { data: mockAccount, error: null };
      if (fn === 'my_visit_rates') return { data: { online_45: '1200000', in_person_60: '1500000' }, error: null };
      if (fn === 'panah_ops') {
        if (params?.area === 'summary') return { data: mockOpsSummary, error: null };
        if (params?.area === 'contracts') {
          return {
            data: {
              rows: [
                {
                  id: 'contract-preview-1',
                  title: 'دکتر نمونه آزمایشی',
                  detail: '✓ تأیید بایومتریک جیبیت · کد ملی 0010350829 · 09123456789',
                  ref: 'JIBIT-PREVIEW-01',
                  stamp: new Date().toISOString(),
                  state: 'approved',
                },
                {
                  id: 'contract-preview-2',
                  title: 'دکتر همکار فعال',
                  detail: '✓ تأیید بایومتریک جیبیت · کد ملی 0010350829 · 09123456780 · حساب فعال دارد',
                  ref: 'JIBIT-PREVIEW-02',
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
