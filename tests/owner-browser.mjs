import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { gregorian, jalali } from '../src/operations/ledgerModel.ts';

const { chromium } = await import(process.env.PANAH_PLAYWRIGHT || 'playwright');
const output = 'coverage/owner';
const dist = process.env.PANAH_DIST || 'dist';
mkdirSync(output, { recursive: true });
const browser = await chromium.launch({ channel:process.env.PANAH_BROWSER || 'msedge', headless:true });
try {
  const page = await browser.newPage({ viewport:{ width:1360,height:940 }, serviceWorkers:'block' });
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.name));
  const owner = {id:crypto.randomUUID(),aud:'authenticated',role:'authenticated'};
  const now = gregorian(jalali(new Date()));
  const rows = Array.from({length:34}, (_,i) => ({
    id:'booking:'+crypto.randomUUID(),source:'booking',day:now,category:'نوبت',flow:'in',
    status:'posted',rial:'1500000',account:'زیبال',memo:'',reference:'000'+i,estimated:i===3,
  }));
  let enabled = false, pending = 0;
  // All traffic, including sign-in and push, is synthetic and handled locally.
  await page.route('**/*', async route => {
    const req = route.request(), url = new URL(req.url()), path = url.pathname;
    if (url.hostname==='admin.panahpsych.ir') {
      if (path==='/') return route.fulfill({ contentType:'text/html',
        body:readFileSync(join(dist,'index.html'),'utf8').replace(/<link rel="(preconnect|dns-prefetch)"[^>]*>/g,'') });
      if (/^\/(assets|fonts)\/|^\/owner[-.]/.test(path)) return route.fulfill({path:join(dist,path)});
      return route.fulfill({status:404});
    }
    const answer = json => route.fulfill({json,headers:{'access-control-allow-origin':'*'}});
    if (path==='/auth/v1/token') return answer({ access_token:'synthetic',refresh_token:'synthetic',
      token_type:'bearer',expires_in:3600,user:owner });
    if (path==='/auth/v1/user') return answer(owner);
    if (path==='/rest/v1/rpc/panah_owner') return answer(true);
    if (path==='/rest/v1/rpc/panah_push_stats') return answer({total:0});
    if (path==='/rest/v1/rpc/panah_ops') return answer({rows:[]});
    if (path==='/rest/v1/rpc/panah_owner_device') {
      const body = req.postDataJSON();
      if (body.p_action==='enable') enabled=true;
      if (body.p_action==='disable') enabled=false;
      if (body.p_action==='test') pending++;
      return answer({enabled,pending,publicKey:'test-key',count:+enabled,events:[{topic:'tickets',created_at:new Date().toISOString()}]});
    }
    if (path==='/rest/v1/rpc/panah_cash_report') {
      const {p_start,p_end} = req.postDataJSON();
      return answer(rows.filter(r=>r.day>=p_start && r.day<=p_end));
    }
    if (path==='/rest/v1/rpc/panah_cash_record') {
      const row = Object.fromEntries(Object.entries(req.postDataJSON()).map(([k,v])=>[k.slice(2),v]));
      rows.unshift({...row,id:'manual:'+row.id,source:'manual',status:'posted'});
      return answer(row.id);
    }
    if (path==='/rest/v1/rpc/panah_cash_void') {
      rows[0].status='void'; rows[0].void_reason=req.postDataJSON().p_reason;
      return answer(null);
    }
    return route.abort();
  });
  await page.addInitScript(() => {
    window.print = () => { window.printCalled = true; };
    const mock = {toJSON:()=>({endpoint:'https://fcm.googleapis.com/fcm/send/test',keys:{auth:'demo',p256dh:'demo'}}),
      endpoint:'https://fcm.googleapis.com/fcm/send/test',unsubscribe:async()=>true};
    const reg = {pushManager:{getSubscription:async()=>mock,subscribe:async()=>mock}};
    Object.defineProperty(navigator,'serviceWorker',{value:{ready:Promise.resolve(reg),getRegistration:async()=>reg,register:async()=>reg}});
    Object.defineProperty(window,'Notification',{value:{permission:'granted',requestPermission:async()=>'granted'}});
    if(!('PushManager' in window)) window.PushManager = class {};
  });
  const click = name => page.getByRole('button',{name,exact:true}).click();
  await page.goto('https://admin.panahpsych.ir/?section=ledger');
  await page.locator('#owner-email').fill('test@example.invalid');
  await page.locator('#owner-password').fill('synthetic-only');
  await click('ورود');
  await page.locator('.cash-metrics').waitFor();
  await click('سند جدید');
  await page.getByLabel('مبلغ',{exact:true}).fill('۱٬۲۰۰');
  for (const [k,v] of Object.entries({account:'حساب کاری',memo:'=1+1',category:'زیرساخت',reference:'00123'})) {
    await page.locator('.cash-form input[name='+k+']').fill(v);
  }
  await click('ذخیره سند');
  await page.getByText('سند ثبت شد.').waitFor();
  assert.equal(rows[0].rial,'12000');
  await page.locator('.cash-metrics').waitFor();
  await page.screenshot({path:output+'/desktop.png'});
  const downloaded = page.waitForEvent('download');
  await click('Excel');
  const path = await (await downloaded).path();
  const book = new ExcelJS.Workbook();
  await book.xlsx.readFile(path);
  const [summary,ledger] = book.worksheets;
  assert.equal(ledger.rowCount,36);
  assert.equal(ledger.getCell('J2').value,'00123');
  assert.equal(ledger.getCell('K2').value,'=1+1');
  assert.equal(ledger.getCell('E2').value,12000);
  assert.equal(summary.getCell('B6').result,50988000);
  assert.equal(book.getWorksheet('ماه شمسی').getCell('D2').value,50988000);
  assert.equal(book.getWorksheet('دسته').rowCount,3);
  await click('چاپ / PDF');
  await page.waitForFunction(()=>window.printCalled);
  assert.equal(await page.locator('.cash-print tbody tr').count(),35);
  await page.pdf({path:output+'/report.pdf',printBackground:true,preferCSSPageSize:true});
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  await page.setViewportSize({width:390,height:844});
  await click('تغییر رنگ');
  await page.getByLabel('وضعیت سند').selectOption('check');
  assert.equal(await page.locator('.cash-row').count(),1);
  await page.getByLabel('وضعیت سند').selectOption('');
  await page.getByLabel('منبع',{exact:true}).selectOption('manual');
  assert.equal(await page.locator('.cash-row').count(),1);
  await page.screenshot({path:output+'/mobile.png',fullPage:true});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert(await page.locator('.cash-period button').evaluateAll(nodes=>nodes.every(btn=>btn.scrollWidth<=btn.clientWidth)));
  await page.locator('.cash-row summary').click();
  await click('ابطال سند');
  await page.getByLabel('علت ابطال').fill('ثبت تکراری');
  await click('تأیید ابطال');
  await page.getByText('پرداخت · باطل‌شده').waitFor();
  await page.getByLabel('انتخاب بخش مدیریت').selectOption('push');
  const enable = page.getByRole('button',{name:'فعال‌سازی روی این دستگاه'});
  await enable.waitFor();
  await page.screenshot({path:output+'/device.png',fullPage:true});
  if (await enable.isEnabled()) {
    await enable.click();
    await click('اعلان آزمایشی');
    await page.getByText(/در صف ارسال است/).waitFor();
    assert.equal(pending,1);
    await click('قطع اعلان این دستگاه');
    await enable.waitFor();
    assert.equal(enabled,false);
    console.log('PASS simulated device enable, test & disable');
  } else {
    await page.getByText(/کلید عمومی اعلان/).waitFor();
    console.log('PASS unconfigured device state');
  }
  await page.locator('.owner-event').click();
  await page.getByRole('heading',{name:'تیکت‌ها'}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS desktop & mobile, forms, filters, XLSX round trip, PDF and event link');
} finally { await browser.close(); }
