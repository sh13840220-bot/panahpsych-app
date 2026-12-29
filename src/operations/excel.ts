import ExcelJS from 'exceljs';
import { detail, directions, jalali, sources, states, totals, type Entry } from './ledgerModel';

export async function makeWorkbook(rows: Entry[], period: string) {
  const book = new ExcelJS.Workbook();
  const summary = book.addWorksheet('خلاصه', { views: [{ rightToLeft: true }] });
  const list = book.addWorksheet('دفتر', { views: [{ rightToLeft: true, state: 'frozen', ySplit: 1 }] });
  summary.columns = [{ width: 36 }, { width: 62 }];
  list.columns = [17, 16, 16, 25, 25, 25, 30, 21, 28, 54, 54, 28, 54].map(width => ({ width }));
  list.addRow(['تاریخ شمسی', 'تاریخ میلادی', 'نوع', 'دریافت قطعی (ریال)', 'پرداخت قطعی (ریال)',
    'مبلغ ردیف (ریال)', 'دسته', 'وضعیت', 'حساب یا درگاه', 'شماره سند یا پیگیری', 'شرح و ملاحظات', 'منبع', 'شناسه']);
  const months = new Map<string, Entry[]>();
  const categories = new Map<string, Entry[]>();
  for (const r of rows) {
    const date = jalali(r.day);
    const month = date.slice(0, 7);
    if (!months.has(month)) months.set(month, []);
    months.get(month)!.push(r);
    if (!categories.has(r.category)) categories.set(r.category, []);
    categories.get(r.category)!.push(r);
    const n = Number(r.rial);
    if (!Number.isSafeInteger(n) || n >= 1e15) throw Error('precision');
    list.addRow([date, r.day, directions[r.flow],
      r.status === 'posted' && r.flow === 'in' ? n : null,
      r.status === 'posted' && r.flow === 'out' ? n : null, n, r.category, states[r.status],
      r.account, r.reference, detail(r), sources[r.source], r.id]);
  }
  list.autoFilter = 'A1:M1';
  const t = totals(rows);
  summary.addRow(['دفتر مالی پناه', 'گزارش گردش نقدی بر حسب ریال']);
  summary.addRow(['دوره و فیلترها', period]);
  summary.addRow(['تعداد ردیف‌ها', rows.length]);
  function sum(name: string, value: bigint, formula: string) {
    // Excel rounds numbers beyond 15 significant digits. Preserve those totals as text.
    const safe = t.income < 1000000000000000n && t.expense < 1000000000000000n;
    summary.addRow([name, safe ? { formula, result: Number(value) } : value.toString()]);
  }
  sum('دریافت قطعی', t.income, "SUM('دفتر'!D2:D" + (rows.length + 1) + ')');
  sum('پرداخت قطعی', t.expense, "SUM('دفتر'!E2:E" + (rows.length + 1) + ')');
  sum('خالص گردش نقدی', t.net, "SUM('دفتر'!D2:D" + (rows.length + 1) + ")-SUM('دفتر'!E2:E" + (rows.length + 1) + ')');
  summary.addRow(['موارد قابل بررسی', t.checks]);
  summary.addRow(['مبنای محاسبه', 'فقط ردیف‌های قطعی در گردش نقدی لحاظ شده‌اند.']);
  summary.addRow(['یادآوری', 'خالص گردش نقدی، سود مشمول مالیات را تعیین نمی‌کند.']);
  function breakdown(title: string, groups: Map<string, Entry[]>) {
    const sheet = book.addWorksheet(title, { views: [{ rightToLeft: true, state: 'frozen', ySplit: 1 }] });
    sheet.columns = [36, 28, 28, 28, 20].map(width => ({ width }));
    sheet.addRow([title, 'دریافت قطعی (ریال)', 'پرداخت قطعی (ریال)', 'خالص (ریال)', 'قابل بررسی']);
    const amount = (v: bigint) => v.toString().replace('-', '').length > 15 ? v.toString() : Number(v);
    for (const label of [...groups.keys()].sort()) {
      const sums = totals(groups.get(label)!);
      sheet.addRow([label, amount(sums.income), amount(sums.expense), amount(sums.net), sums.checks]);
    }
  }
  breakdown('ماه شمسی', months);
  breakdown('دسته', categories);
  for (const sheet of book.worksheets) {
    sheet.eachRow((row, i) => {
      row.height = i === 1 ? 34 : sheet === list && rows[i - 2].memo.length + (rows[i - 2].void_reason?.length || 0) > 160 ? 190 : 78;
      row.eachCell({ includeEmpty: true }, cell => {
        cell.font = { name: 'Tahoma', size: 11, bold: i === 1, color: { argb: i === 1 ? 'FFF3F4F0' : 'FF20301E' } };
        cell.alignment = { vertical: 'middle', horizontal: 'right', wrapText: true };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i === 1 ? 'FF20301E' : i % 2 ? 'FFF3F4F0' : 'FFFFFFFF' } };
        if (typeof cell.value === 'number' || cell.type === ExcelJS.ValueType.Formula) cell.numFmt = '#,##0;[Red](#,##0);0';
      });
    });
  }
  return book.xlsx.writeBuffer();
}

export async function downloadWorkbook(rows: Entry[], period: string) {
  const blob = new Blob([await makeWorkbook(rows, period)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'panah-ledger-' + rows[rows.length - 1].day + '-' + rows[0].day + '.xlsx';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
