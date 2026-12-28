import assert from 'node:assert/strict';
import {
  clientHasSafetyFlag,
  groupAssessmentsByClient,
} from '../src/components/ClientAssessmentsPanel.tsx';

const syntheticRows = [
  {
    id: 'row-1',
    client_id: 'client-a',
    test_type: 'BDI-II',
    result: 'نمره کل: ۲۸ از ۶۳',
    completed_at: '2026-12-28T10:00:00Z',
    details: {
      version: 2,
      testKey: 'BDI2',
      headline: 'شدید',
      severityTone: 'severe',
      severityLabel: 'شدید',
      executiveSummary: 'خلاصه آزمایشی',
      clinicalSummaryLine: 'BDI-II Total=28/63',
      safetyAlert: {
        level: 'urgent',
        title: 'نشانگر ایمنی',
        message: 'نیازمند بررسی اولویت‌دار',
      },
    },
  },
  {
    id: 'row-2',
    client_id: 'client-a',
    test_type: 'NEO-240',
    result: 'N=100 | E=110 | O=120 | A=115 | C=125',
    completed_at: '2026-12-27T10:00:00Z',
    details: {
      version: 2,
      testKey: 'NEO240',
      headline: 'پروفایل متعادل',
      severityTone: 'normal',
      severityLabel: 'متعادل',
      executiveSummary: 'خلاصه آزمایشی',
      clinicalSummaryLine: 'NEO-PI-R',
    },
  },
  {
    id: 'row-3',
    client_id: 'client-b',
    test_type: 'DASS-21',
    result: 'افسردگی: ۸ | اضطراب: ۶ | استرس: ۱۰',
    completed_at: '2026-12-26T10:00:00Z',
    details: null,
  },
  {
    id: 'row-invalid',
    client_id: '',
    test_type: 'GAD-7',
    result: 'نمره ۴',
    completed_at: '2026-12-25T10:00:00Z',
    details: null,
  },
];

const grouped = groupAssessmentsByClient(syntheticRows);
assert.deepEqual(Object.keys(grouped).sort(), ['client-a', 'client-b']);
assert.equal(grouped['client-a'].length, 2);
assert.equal(grouped['client-b'].length, 1);

assert.equal(clientHasSafetyFlag(grouped['client-a']), true);
assert.equal(clientHasSafetyFlag(grouped['client-b']), false);
assert.equal(clientHasSafetyFlag(undefined), false);
assert.equal(clientHasSafetyFlag([]), false);

console.log('PASS: therapist client assessments grouping & safety flag helpers verified.');
