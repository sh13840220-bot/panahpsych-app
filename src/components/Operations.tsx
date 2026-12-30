import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { LayoutDashboard,Users,UserRoundCheck,CalendarDays,Wallet,Landmark,ChartColumn,Settings2,ClipboardList,FileSignature,RefreshCw,BookOpen,MapPin,Receipt,ArrowLeft,Bug,MessagesSquare,Send,Bell,FileText,Download,ExternalLink,Image as ImageIcon } from 'lucide-react';
import { Admin } from './Account';
import { ArticlesModeration } from './ArticlesModeration';
import { Alert, Button, Field, Modal, Textarea } from '../ui';
import { SUPPORT_SECTION_LABELS, SUPPORT_SOURCE_LABELS, formatPersianBytes, safeContactHref, safeExternalUrl } from '../lib/supportTicket';
import './operations.css';
import '../operations/owner.css';
import { OwnerNotifications } from '../operations/OwnerNotifications';

const Ledger = lazy(() => import('../operations/Ledger'));
function initialArea() {
  const section = new URLSearchParams(location.search).get('section') || '';
  return ['applications','contracts','tickets','articles','push','ledger'].includes(section) ? section : 'summary';
}

const formatSheba = (raw?: string | null) => {
  const clean = String(raw || '').replace(/[\s-]/g, '').toUpperCase();
  if (!clean) return '—';
  return clean.startsWith('IR') ? clean : 'IR' + clean;
};

function downloadDataUrl(dataUrl: string, filename: string) {
  try {
    const comma = dataUrl.indexOf(',');
    if (comma === -1) throw Error('invalid_data_url');
    const header = dataUrl.slice(0, comma);
    const mimeMatch = header.match(/^data:([^;]+);base64$/i);
    if (!mimeMatch) throw Error('invalid_mime');
    const binary = atob(dataUrl.slice(comma + 1));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const blob = new Blob([bytes], { type: mimeMatch[1] });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.click();
  }
}

const sections = [
 ['summary','نمای کلی',LayoutDashboard],['ledger','دفتر مالی',BookOpen],['push','اعلان‌های مدیر',Bell],['payments','پرداخت‌ها',Wallet],['gateways','تراکنش درگاه‌ها',Receipt],
 ['income','ناخالص نوبت‌ها',ChartColumn],['bank','تغییر شبا',Landmark],['clients','مراجعین',Users],
 ['team','درمانگران',UserRoundCheck],['visits','نوبت‌ها',CalendarDays],['rates','تعرفه‌ها',Receipt],
 ['offices','مطب‌ها',MapPin],['applications','درخواست‌های همکاری',ClipboardList],['contracts','قراردادها',FileSignature],['tests','آزمون‌ها',BookOpen],
 ['articles','مقالات و نظرات',FileText],['tickets','تیکت‌ها',MessagesSquare],['bugs','گزارش باگ‌ها',Bug],['site','مدیریت سایت',Settings2],['log','تاریخچه مدیریت',ClipboardList]
] as const;
const labels:Record<string,string>={
 'cash/record':'ثبت سند مالی','cash/void':'ابطال سند مالی',
 paused:'رزرو متوقف', 'clients/paused':'توقف رزرو مراجع','clients/resume':'بازگشایی رزرو مراجع',active:'فعال', inactive:'غیرفعال',waiting:'منتظر پرداخت',confirmed:'قطعی',review:'بررسی رسید',late:'پرداخت دیرهنگام',
 attention:'نیازمند بررسی',cancelled:'لغوشده',expired:'پایان مهلت',rejected:'رد شده',booked:'رزرو قطعی',registered:'بدون رزرو قطعی',
 open:'آزاد',held:'در انتظار پرداخت یا بررسی',closed:'بسته',approved:'تأیید شده',pending:'در انتظار بررسی',
 manual:'پیگیری دستی',unverified:'تأیید نشده',logged:'ثبت شده',online:'آنلاین',in_person:'حضوری',phone:'تلفنی',
 title:'عنوان صفحه اصلی',intro:'متن معرفی',banner:'اطلاعیه بالای سایت',articleTitle:'عنوان مقاله',articleBody:'متن مقاله',
 blu:'لینک پرداخت بلو',zibal:'نمایش زیبال',digipay:'نمایش دیجی‌پی',collaboration:'صفحه جذب درمانگر',
 'articles-soon':'صفحه مقالات',assessments:'بخش آزمون‌ها','payment/confirmed':'تأیید پرداخت','payment/rejected':'رد رسید',
 'team/active':'فعال‌سازی درمانگر','team/inactive':'غیرفعال‌سازی درمانگر','team/created':'ساخت حساب درمانگر','visits/open':'باز کردن نوبت','visits/closed':'بستن نوبت',
 'site/edit':'تغییر سایت','contracts/approved':'تأیید قرارداد',
 in_progress:'در حال بررسی',resolved:'رفع شده',dismissed:'رد شده',
 ui:'ظاهر و رابط کاربری',booking:'رزرو نوبت',payment:'پرداخت',account:'ورود و حساب کاربری',performance:'کندی یا خطای فنی',other:'سایر موارد',
 landing:'سایت اصلی',app:'پنل درمانگران',contract:'پورتال قرارداد',
 'bugs/in_progress':'شروع بررسی باگ','bugs/resolved':'رفع باگ','bugs/dismissed':'رد گزارش باگ','bugs/open':'بازگشایی گزارش باگ',
 answered:'پاسخ داده شده',general:'پشتیبانی عمومی',technical:'مشکل فنی',
 articles:'مقالات و نویسندگی',workshops:'کارگاه‌های آموزشی',surveys:'پرسشنامه‌های دانشجویی',
 therapist_panel:'پنل درمانگران',admin_panel:'پنل مدیریت',admin:'پنل مدیریت',
 'tickets/reply':'پاسخ به تیکت','tickets/closed':'بستن تیکت','tickets/open':'بازگشایی تیکت',
 'articles/publish':'انتشار مقاله','articles/changes':'درخواست اصلاح مقاله','articles/reject':'رد مقاله',
 'articles/unpublish':'لغو انتشار مقاله','articles/rereview':'بررسی مجدد هوشمند مقاله','articles/author':'تغییر وضعیت نویسنده',
 'articles/comment-approve':'تأیید نظر مقاله','articles/comment-reject':'رد نظر مقاله','articles/comment-delete':'حذف نظر مقاله'
};
const filters:Record<string,string[]>={
 payments:['attention','review','confirmed','waiting','late','expired','cancelled','rejected'],
 gateways:['manual','confirmed','unverified'],clients:['booked','registered','paused'],team:['active','inactive'],
 visits:['open','booked','held','closed','expired'],contracts:['approved','pending'],
 tickets:['open','answered','closed'],
 bugs:['open','in_progress','resolved','dismissed']
};
type Row={id:string;title:string;detail?:string;ref?:string;stamp?:string;visit?:string;state:string;amount?:number};
type Data={rows?:Row[];count?:number;trend?:{day:string;n:number;total:number}[];[k:string]:unknown};
const num=(v:unknown)=>Number(v||0).toLocaleString('fa-IR');
const date=(v?:string)=>v?new Date(v).toLocaleString('fa-IR',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Tehran'}):'';
const nameOf=(key:string)=>labels[key]||key;
const cards=[
 ['total','مبلغ قطعی · تومان','income'],['confirmed','پرداخت قطعی','payments','confirmed'],['payments','سفارش ثبت‌شده','payments'],
 ['clients','حساب مراجع جدید','clients'],['team','درمانگر فعال فعلی','team','active'],['visits','زمان رزروشده','visits','booked'],
 ['tests','آزمون تکمیل‌شده','tests'],['contracts','قرارداد ثبت‌شده','contracts'],['articles_live','مقاله منتشرشده','articles','live']
];
const texts=['title','intro','banner','articleTitle','articleBody'];
type TicketAttachmentMeta={id:string;file_name?:string|null;mime_type:string;byte_size:number};
type TicketMsg={id:string;sender_role:string;body:string;created_at:string;attachments?:TicketAttachmentMeta[]};
type TicketDetails={id:string;ticket_code?:string;subject:string;category:string;status:string;source?:string;contact?:string|null;page_url?:string|null;is_guest?:boolean;user_name?:string|null;user_email?:string|null;created_at?:string;updated_at?:string;messages:TicketMsg[]};
const SAFE_DATA_IMAGE_RE=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

function TicketAttachmentViewer({client,meta}:{client:SupabaseClient;meta:TicketAttachmentMeta}){
 const [dataUrl,setDataUrl]=useState('');
 const [loading,setLoading]=useState(true);
 const [failed,setFailed]=useState(false);
 const [expanded,setExpanded]=useState(false);
 useEffect(()=>{
  let active=true;
  async function load(){
   setLoading(true);setFailed(false);
   try{
    const {data,error}=await client.rpc('panah_ticket_attachment',{p_attachment_id:meta.id});
    if(!active)return;
    const raw=data&&typeof data==='object'&&'data_url' in data?String((data as {data_url:unknown}).data_url||''):'';
    if(error||!SAFE_DATA_IMAGE_RE.test(raw)){setFailed(true);return}
    setDataUrl(raw);
   }catch{if(active)setFailed(true)}
   finally{if(active)setLoading(false)}
  }
  void load();
  return ()=>{active=false};
 },[client,meta.id]);
 const ext=meta.mime_type==='image/png'?'png':meta.mime_type==='image/webp'?'webp':'jpg';
 const downloadName=meta.file_name||`ticket-attachment.${ext}`;
 if(loading)return <div className="mt-2 inline-flex items-center gap-2 rounded-lg border border-[var(--pnh-border)] bg-[var(--pnh-surface-elevated)] px-3 py-2 text-xs text-[var(--pnh-text-muted)]"><ImageIcon size={14}/><span>در حال بارگذاری تصویر پیوست…</span></div>;
 if(failed||!dataUrl)return <div className="mt-2 inline-flex items-center gap-2 rounded-lg border border-[var(--pnh-error-border)] bg-[var(--pnh-error-bg)] px-3 py-2 text-xs text-[var(--pnh-error)]"><ImageIcon size={14}/><span>دریافت تصویر پیوست ممکن نشد.</span></div>;
 return <div className="mt-2.5 space-y-1.5">
  <div className="flex flex-wrap items-center gap-2">
   <button type="button" onClick={()=>setExpanded(x=>!x)} className="!p-0 !border-0 !bg-transparent !min-h-0 !rounded-lg cursor-zoom-in" aria-label={expanded?'کوچک‌نمایی تصویر پیوست':'بزرگ‌نمایی تصویر پیوست'}>
    <img src={dataUrl} alt={downloadName} className={`rounded-lg border border-[var(--pnh-border)] bg-white object-contain transition-all ${expanded?'max-h-[60vh] max-w-full':'max-h-40 max-w-xs'}`}/>
   </button>
  </div>
  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--pnh-text-muted)]">
   <span className="break-all">{downloadName} · {formatPersianBytes(meta.byte_size)}</span>
   <button type="button" onClick={()=>downloadDataUrl(dataUrl,downloadName)} className="inline-flex items-center gap-1 text-[var(--pnh-primary-text)] underline !p-0 !border-0 !bg-transparent !min-h-0 cursor-pointer"><Download size={12}/><span>دانلود تصویر</span></button>
  </div>
 </div>;
}

export function Operations({client}:{client:SupabaseClient}){
 const [area,setArea]=useState(initialArea),[term,setTerm]=useState(''),[state,setState]=useState('');
 const [page,setPage]=useState(0),[from,setFrom]=useState(''),[to,setTo]=useState('');
 const [data,setData]=useState<Data|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [rev,refresh]=useState(0),[busy,setBusy]=useState(false);
 const [pendingAct,setPendingAct]=useState<{op:string;item:string;expected:string;value:string;question:string}|null>(null);
 const [actReason,setActReason]=useState('');
 const [actError,setActError]=useState('');
 const [activeTicket,setActiveTicket]=useState<Row|null>(null);
 const [ticketDetails,setTicketDetails]=useState<TicketDetails|null>(null);
 const [ticketMsgs,setTicketMsgs]=useState<TicketMsg[]>([]);
 const [ticketLoading,setTicketLoading]=useState(false);
 const [ticketReply,setTicketReply]=useState('');
 const [ticketError,setTicketError]=useState('');
 const [activeContract,setActiveContract]=useState<Record<string,any>|null>(null);
 const [contractLoading,setContractLoading]=useState(false);
 const [contractError,setContractError]=useState('');
 const [activeTherapist,setActiveTherapist]=useState<Record<string,any>|null>(null);
 const [therapistLoading,setTherapistLoading]=useState(false);
 const [therapistError,setTherapistError]=useState('');
 const [createTarget,setCreateTarget]=useState<Row|null>(null);
 const [createError,setCreateError]=useState('');
 const [createdAccount,setCreatedAccount]=useState<{username:string;email:string;phone:string;full_name:string;initial_password:string;upgraded?:boolean}|null>(null);
 const [credsCopied,setCredsCopied]=useState(false);
 const dates=!['applications','bank','team','rates','offices','site','push','ledger','articles'].includes(area);
 function go(next:string,status=''){
   const url=new URL(location.href);
   if (['applications','contracts','tickets','articles','push','ledger'].includes(next)) url.searchParams.set('section',next);
   else url.searchParams.delete('section');
   history.replaceState(history.state,'',url);
   setArea(next);setPage(0);setTerm('');setState(status);setNotice('');setError('');setData(null);refresh(x=>x+1);
   document.querySelector('.ops')?.scrollIntoView({block:'start'});
 }
 useEffect(()=>{
   if(area==='ledger'||area==='applications'||area==='bank'||area==='articles')return;
   let active=true;
   setData(null);setError('');
   if(dates&&from&&to&&from>to){setError('تاریخ شروع بعد از پایان است.');return}
   const timer=setTimeout(async()=>{
     try{
       if(area==='push'){
         const res=await client.rpc('panah_push_stats');
         if(res.error||!res.data)throw Error();
         if(active)setData(res.data);
         return;
       }
       const res=await client.rpc('panah_ops',{area,term,filter_state:state,page_no:page,
         since_date:dates&&from||null,until_date:dates&&to||null});
       if(res.error||!res.data)throw Error();
       if(active)setData(res.data);
     }catch{if(active)setError('دریافت اطلاعات ممکن نشد. دسترسی مدیر و اتصال را بررسی کنید.')}
   },term?300:0);
   return ()=>{active=false;clearTimeout(timer)};
 },[area,term,state,page,from,to,rev,client,dates]);
 function act(op:string,item:string,expected:string,value:string,question:string){
   if(busy)return;
   setActReason('');setActError('');
   setPendingAct({op,item,expected,value,question});
 }
 const isContractApproval=pendingAct?.op==='contracts'&&pendingAct?.value==='approved';
 async function confirmAct(e:FormEvent){
   e.preventDefault();
   if(!pendingAct||busy)return;
   const trimmed=actReason.trim();
   const reason=isContractApproval&&!trimmed?'تأیید قرارداد پس از بررسی مدارک و امضا':trimmed;
   if(reason.length<3||reason.length>400){setActError(isContractApproval?'یادداشت باید بین ۳ تا ۴۰۰ نویسه باشد یا خالی بماند.':'دلیل باید بین ۳ تا ۴۰۰ نویسه باشد.');return}
   setBusy(true);setNotice('');setActError('');
   try{
     const res=await client.rpc('panah_manage',{op:pendingAct.op,item:pendingAct.item,expected:pendingAct.expected,new_value:pendingAct.value,reason});
     if(res.error)throw res.error;
     setPendingAct(null);setActReason('');
     setNotice(isContractApproval?'تأیید قرارداد ثبت شد.':'تغییر ثبت شد.');setPage(0);refresh(x=>x+1);
   }catch(err:any){
     const msg=String(err?.message||'');
     if(msg.includes('conflict'))setActError('وضعیت این مورد قبلاً تغییر کرده است. فهرست را تازه کنید.');
     else if(msg.includes('reason'))setActError('دلیل ثبت‌شده معتبر نیست. باید بین ۳ تا ۴۰۰ نویسه باشد.');
     else setActError('تغییر ثبت نشد. ممکن است رکورد تغییر کرده یا دسترسی شما کافی نباشد. فهرست را تازه کنید.');
   }
   finally{setBusy(false)}
 }
 async function openTicket(r:Row){
   setActiveTicket(r);setTicketDetails(null);setTicketMsgs([]);setTicketReply('');setTicketError('');setTicketLoading(true);
   try{
     const det=await client.rpc('panah_ticket_details',{p_ticket_id:r.id});
     if(!det.error&&det.data&&typeof det.data==='object'){
       const info=det.data as TicketDetails;
       setTicketDetails(info);
       setTicketMsgs(Array.isArray(info.messages)?info.messages:[]);
       return;
     }
     const res=await client.rpc('panah_ticket_messages',{p_ticket_id:r.id});
     if(res.error)throw Error();
     setTicketMsgs(Array.isArray(res.data)?(res.data as TicketMsg[]):[]);
   }catch{setTicketError('دریافت پیام‌های تیکت ممکن نشد.')}
   finally{setTicketLoading(false)}
 }
 async function sendTicketReply(e:FormEvent){
   e.preventDefault();
   if(!activeTicket||!ticketReply.trim()||busy)return;
   setBusy(true);setTicketError('');
   try{
     const res=await client.rpc('panah_ticket_reply',{p_ticket_id:activeTicket.id,p_body:ticketReply.trim()});
     if(res.error)throw Error();
     setTicketReply('');
     const det=await client.rpc('panah_ticket_details',{p_ticket_id:activeTicket.id});
     if(!det.error&&det.data&&typeof det.data==='object'){
       const info=det.data as TicketDetails;
       setTicketDetails(info);
       setTicketMsgs(Array.isArray(info.messages)?info.messages:[]);
     }else{
       const msgs=await client.rpc('panah_ticket_messages',{p_ticket_id:activeTicket.id});
       if(!msgs.error&&Array.isArray(msgs.data))setTicketMsgs(msgs.data as TicketMsg[]);
     }
     setNotice('پاسخ تیکت ارسال شد.');refresh(x=>x+1);
   }catch{setTicketError('ارسال پاسخ انجام نشد. دوباره تلاش کنید.')}
   finally{setBusy(false)}
 }
 async function openContract(r:Row){
   setActiveContract({id:r.id,full_name:r.title});setContractError('');setContractLoading(true);
   try{
     const res=await client.rpc('panah_contract_document',{p_contract_id:r.id});
     if(res.error||!res.data)throw Error();
     setActiveContract(res.data);
   }catch{setContractError('دریافت سند حقوقی قرارداد ممکن نشد.')}
   finally{setContractLoading(false)}
 }
 async function openTherapist(r:Row){
   setActiveTherapist({id:r.id,full_name:r.title});setTherapistError('');setTherapistLoading(true);
   try{
     const res=await client.rpc('panah_therapist_details',{p_psychologist_id:r.id});
     if(res.error||!res.data)throw Error();
     setActiveTherapist(res.data);
   }catch{setTherapistError('دریافت اطلاعات کامل درمانگر ممکن نشد.')}
   finally{setTherapistLoading(false)}
 }
 async function createPsychologistFromContract(){
   if(!createTarget||busy)return;
   setBusy(true);setCreateError('');setCredsCopied(false);
   try{
     const {data:resData,error:resErr}=await client.functions.invoke('create-psychologist',{body:{contract_id:createTarget.id}});
     const payload=resData||await resErr?.context?.json?.().catch(()=>null);
     if(resErr||!payload?.success||!payload?.psychologist){
       setCreateError(payload?.error||'ساخت حساب درمانگر انجام نشد. وضعیت قرارداد و ایمیل را بررسی کنید.');
       return;
     }
     setCreatedAccount({...payload.psychologist,upgraded:Boolean(payload.upgraded_existing_account)});
     setNotice('حساب درمانگر با موفقیت ساخته شد.');
     refresh(x=>x+1);
   }catch{
     setCreateError('ارتباط با سرور برقرار نشد. دوباره تلاش کنید.');
   }finally{setBusy(false)}
 }
 function printLegalContract(doc:Record<string,any>){
   const esc=(v:unknown)=>String(v??'—').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
   const snap=doc.archive?.contract_snapshot||{};
   const ref=doc.archive?.verification_reference||doc.acceptance?.verification_reference||'—';
   const vAt=doc.archive?.verified_at||doc.acceptance?.verified_at;
   const vStr=vAt?new Date(vAt).toLocaleString('fa-IR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tehran'}):'—';
   const cAt=doc.created_at?new Date(doc.created_at).toLocaleString('fa-IR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tehran'}):'—';
   const method=doc.archive?.verification_method==='jibit_biometric'||doc.acceptance?'گواهی بایومتریک بایگانی‌شده':doc.archive?.verification_method==='abroad_photo'?'تصویر امضاشده با چهره (بررسی دستی)':'امضای تصویری';
   const licenseLabel=snap.role==='md'?'شماره نظام پزشکی':'شماره نظام روان‌شناسی';
   const html=`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>سند رسمی قرارداد همکاری پناه - ${esc(doc.full_name)}</title><style>body{font-family:Tahoma,Arial,sans-serif;line-height:1.95;color:#111;max-width:820px;margin:24px auto;padding:0 18px;font-size:13px}h1{font-size:18px;text-align:center;border-bottom:2px solid #222;padding-bottom:10px}h2{font-size:14px;border-bottom:1px solid #ccc;padding-bottom:4px;margin-top:18px}.box{border:1px solid #999;border-radius:8px;padding:12px 14px;margin:12px 0;background:#fafafa}.grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 16px}.hash{font-family:monospace;font-size:11px;word-break:break-all}@media print{body{margin:0;padding:0}.no-print{display:none}}</style></head><body>
   <div class="no-print" style="margin-bottom:16px"><button onclick="window.print()" style="padding:8px 18px;cursor:pointer">چاپ / ذخیره PDF</button></div>
   <h1>قرارداد همکاری حرفه‌ای درمانگر با پلتفرم پناه (نسخه ${esc(doc.signed_terms?.version||snap.version||'2.0')})</h1>
   <div class="box"><strong>امضا و بایگانی قرارداد</strong><div class="grid" style="margin-top:8px">
   <div><strong>روش امضا:</strong> ${esc(method)}</div>
   ${ref!=='—'?`<div><strong>شماره گواهی / پیگیری:</strong> <span dir="ltr">${esc(ref)}</span></div>
   <div><strong>زمان تأیید هویت:</strong> ${esc(vStr)}</div>`:''}
   <div><strong>زمان ثبت قرارداد:</strong> ${esc(cAt)}</div>
   <div><strong>بازه قرارداد:</strong> ${esc(snap.start_jalali||doc.signed_terms?.starts)} تا ${esc(snap.end_jalali||doc.signed_terms?.ends)}</div>
   <div><strong>پذیرش آیین‌نامه انضباطی:</strong> تأیید شده ✓</div>
   </div>${doc.archive?.document_sha256?`<div style="margin-top:8px"><strong>شناسه یکپارچگی سند (SHA-256):</strong> <span class="hash" dir="ltr">${esc(doc.archive.document_sha256)}</span></div>`:''}</div>
   <div class="box"><strong>طرفین قرارداد</strong><div class="grid" style="margin-top:8px">
   <div><strong>طرف اول:</strong> پلتفرم پناه (سینا هاشمی · کد ملی 0110597397)</div>
   <div><strong>نشانی قانونی پناه:</strong> ${esc(doc.signed_terms?.legal_address||snap.legal_address)}</div>
   <div><strong>طرف دوم:</strong> ${esc(doc.full_name)} (فرزند: ${esc(doc.father_name||'—')})</div>
   <div><strong>کد ملی:</strong> ${esc(doc.national_id||'—')} · <strong>${esc(licenseLabel)}:</strong> ${esc(doc.medical_id||'—')}</div>
   <div><strong>شماره پروانه:</strong> ${esc(snap.license_id||doc.license_id||'—')}</div>
   <div><strong>موبایل / واتساپ:</strong> <span dir="ltr">${esc(doc.phone||'—')}</span> · <strong>ایمیل:</strong> <span dir="ltr">${esc(doc.email||'—')}</span></div>
   <div><strong>شبا:</strong> <span dir="ltr">${esc(formatSheba(doc.sheba))}</span></div>
   <div style="grid-column:1/-1"><strong>نشانی قانونی درمانگر:</strong> ${esc(doc.address||'—')}</div>
   </div></div>
   <h2>خلاصه تعهدات و مواد اصلی (۱ تا ۲۵)</h2>
   <p>۱. موضوع: همکاری درمانگر جهت ارائه خدمات مشاوره و روان‌درمانی به مراجعین معرفی‌شده از سوی پناه؛ مسئولیت علمی و بالینی با درمانگر است. ۲. مدت: یک سال شمسی از تاریخ امضا تا پایان دوره یادشده. ۳. کمیسیون پناه: ۲۲٪ از مبلغ هر جلسه. ۴. تسویه: حداکثر ظرف ۳۰ روز کاری به شماره شبای اعلام‌شده. ۵. محرمانگی و عدم دور زدن پلتفرم: تا ۱۲ ماه پس از آخرین جلسه، درمانگر مجاز به پذیرش مراجع پناه خارج از پلتفرم نیست. ۶. کلیه ۲۵ ماده قرارداد نسخه ${esc(doc.signed_terms?.version||snap.version||'2.0')} و ۵ پیوست (از جمله آیین‌نامه انضباطی) مورد پذیرش الکترونیکی طرف دوم قرار گرفته است.</p>
   ${doc.signature_data?`<div class="box"><strong>تصویر پیوست امضا:</strong><br><img src="${esc(doc.signature_data)}" style="max-height:140px;margin-top:8px"/></div>`:''}
   </body></html>`;
   const blobUrl=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
   const a=document.createElement('a');
   a.href=blobUrl;
   a.target='_blank';
   a.rel='noopener noreferrer';
   document.body.appendChild(a);
   a.click();
   a.remove();
   window.setTimeout(()=>URL.revokeObjectURL(blobUrl),120000);
 }
 function actions(r:Row){
   const button=(label:string,next:string,extra='')=><button disabled={busy} onClick={()=>act(area==='payments'?'payment':area,r.id,r.state,next,
     label+' برای '+r.title+'؟ '+extra)}>{label}</button>;
   if(area==='payments'&&r.state==='review')return <>{button('تأیید و قطعی کردن نوبت','confirmed','فقط پس از تطبیق واریز '+num(r.amount)+' تومان با کد '+r.ref+' در بلو.')}{button('رد رسید','rejected','این کار پولی برگشت نمی‌دهد.')}</>;
   if(area==='clients')return r.state==='paused'?button('فعال کردن رزرو','resume'):button('توقف رزرو جدید','paused','نوبت‌های قبلی حفظ می‌شوند.');
   if(area==='team')return <>
     <button disabled={busy} onClick={()=>void openTherapist(r)}>جزئیات کامل</button>
     {r.state==='active'?button('غیرفعال کردن','inactive','ورود و رزرو جدید متوقف می‌شود.'):button('فعال کردن','active')}
   </>;
   if(area==='visits'&&['open','closed'].includes(r.state))return r.state==='open'?button('بستن زمان','closed',date(r.stamp)):button('باز کردن زمان','open',date(r.stamp));
   if(area==='contracts'){
     const hasAccount=Boolean(r.detail&&(r.detail.includes('حساب فعال دارد')||r.detail.includes('حساب غیرفعال دارد')));
     return <>
       <button disabled={busy} onClick={()=>void openContract(r)}>مستند حقوقی / PDF</button>
       {r.state==='pending'&&button('ثبت تأیید قرارداد','approved','فقط پس از بررسی دستی اطلاعات، مدارک و امضای قرارداد. حساب جدید ساخته نمی‌شود.')}
       {r.state==='approved'&&!hasAccount&&<button disabled={busy} onClick={()=>{setCreateTarget(r);setCreateError('');setCreatedAccount(null);setCredsCopied(false)}}>ساخت حساب درمانگر</button>}
     </>;
   }
   if(area==='tickets'){
     return <>
       <button disabled={busy} onClick={()=>void openTicket(r)}>مشاهده و پاسخ</button>
       {r.state!=='closed'?button('بستن تیکت','closed'):button('بازگشایی تیکت','open')}
     </>;
   }
   if(area==='bugs'){
     return <>
       {r.state==='open'&&button('شروع بررسی','in_progress')}
       {['open','in_progress'].includes(r.state)&&button('ثبت رفع شده','resolved')}
       {['open','in_progress'].includes(r.state)&&button('رد گزارش','dismissed')}
       {['resolved','dismissed'].includes(r.state)&&button('بازگشایی','open')}
     </>;
   }
 }
 return <div className="ops">
 <select className="ops-menu" disabled={busy} aria-label="انتخاب بخش مدیریت" value={area} onChange={e=>go(e.target.value)}>{sections.map(([k,l])=><option key={k} value={k}>{l}</option>)}</select>
 <nav aria-label="بخش‌های مدیریت">{sections.map(([key,label,Icon])=><button key={key} disabled={busy} aria-current={area===key?'page':undefined} onClick={()=>go(key)}><Icon size={17}/>{label}</button>)}</nav>
 <section className="ops-body">
 <header><h2>{sections.find(s=>s[0]===area)?.[1]}</h2>{area!=='bank'&&<button disabled={busy} aria-label="تازه‌سازی" onClick={()=>refresh(x=>x+1)}><RefreshCw size={16}/></button>}</header>
 {dates&&<div className="ops-tools">
 <label>از <input type="date" value={from} onChange={e=>{setFrom(e.target.value);setPage(0)}}/></label>
 <label>تا <input type="date" value={to} onChange={e=>{setTo(e.target.value);setPage(0)}}/></label>
 <button onClick={()=>{setFrom('');setTo('');setPage(0)}}>همه زمان‌ها</button></div>}
 {!['applications','summary','bank','site','tests','income','push','ledger','articles'].includes(area)&&<div className="ops-tools">
 <input type="search" placeholder="جست‌وجوی نام یا کد…" aria-label="جست‌وجو" value={term} onChange={e=>{setTerm(e.target.value);setPage(0)}}/>
 {filters[area]&&<select aria-label="وضعیت" value={state} onChange={e=>{setState(e.target.value);setPage(0)}}><option value="">همه وضعیت‌ها</option>{filters[area].map(k=><option key={k} value={k}>{labels[k]}</option>)}</select>}
 </div>}
 {notice&&<p role="status">{notice}</p>}
 {area==='push'&&<OwnerNotifications client={client} rev={rev} go={next=>{setFrom('');setTo('');go(next)}}/>}
 {area==='ledger'?<Suspense fallback={<p role="status">در حال دریافت…</p>}><Ledger client={client} rev={rev}/></Suspense>:area==='applications'?<Applications client={client} rev={rev} contracts={()=>go('contracts')}/>:area==='bank'?<Admin client={client}/>:area==='articles'?<ArticlesModeration client={client} initialState={state||'queue'} rev={rev}/>:error?<p role="alert">{error}</p>:!data?<p role="status">در حال دریافت…</p>:area==='summary'?<>
 <h3>نیاز به رسیدگی · همه زمان‌ها</h3>
 <div className="ops-queue">{[['applications_pending','درخواست همکاری منتظر بررسی','applications',''],['contracts_pending','قرارداد منتظر تأیید نهایی','contracts','pending'],['review','رسید و پرداخت دیرهنگام','payments','attention'],['bank','تغییر شبا','bank',''],['manual','پیگیری درگاه','gateways','manual'],['articles_queue','مقاله و نظر منتظر تأیید','articles','queue'],['tickets','تیکت در انتظار پاسخ','tickets','open'],['bugs','گزارش باگ باز','bugs','open']].map(([k,l,a,s])=><button key={k} onClick={()=>{setFrom('');setTo('');go(a,s)}}><b>{num(data[k])}</b>{l}<ArrowLeft size={15}/></button>)}</div>
 <h3>عملکرد در بازه انتخابی</h3>
 <div className="ops-cards">{cards.map(([k,l,a,s])=><button key={k} onClick={()=>go(a,s)}><span>{l}</span><strong>{num(data[k])}</strong></button>)}</div>
 <p>مبالغ بر اساس تاریخ ثبت سفارش و نوبت‌ها بر اساس زمان جلسه، به وقت تهران محاسبه می‌شوند.</p>
 {!!data.trend?.length&&<><h3>آخرین روزهای دارای پرداخت قطعی</h3>{data.trend.map(t=><div className="ops-trend" key={t.day}><span>{new Date(t.day).toLocaleDateString('fa-IR')}</span><meter min={0} max={Math.max(...data.trend!.map(x=>x.total))} value={t.total}/><span>{num(t.n)} مورد · {num(t.total)} تومان</span></div>)}</>}
 </>:area==='push'?<>

 <p>آمار کاربران و درمانگرانی که اجازه دریافت اعلان مرورگر (Web Push) را فعال کرده‌اند.</p>
 <div className="ops-cards">
   <div><span>کل مشترکین فعال</span><strong>{num(data.total)}</strong></div>
   <div><span>مراجعین</span><strong>{num(data.client)}</strong></div>
   <div><span>درمانگران</span><strong>{num(data.therapist)}</strong></div>
   <div><span>مهمان‌ها</span><strong>{num(data.guest)}</strong></div>
 </div>

 </>:area==='site'?<>
 <p>تغییرات در بازدید بعدی اعمال می‌شوند. نمایش درگاه به تنظیمات سرور هم وابسته است. لینک بلو را فقط وقتی ببندید که روش دیگری در دسترس است.</p>
 {texts.map(k=><form key={k} onSubmit={e=>{e.preventDefault();const v=String(new FormData(e.currentTarget).get('v')||'').trim();void act('site',k,String(data[k]),v,'انتشار تغییر «'+labels[k]+'» روی سایت؟')}}>
 <label>{labels[k]}<textarea name="v" rows={k==='articleBody'?8:2} maxLength={k==='articleBody'?10000:500} defaultValue={String(data[k]||'')}/></label>
 <button disabled={busy}>ذخیره و انتشار</button></form>)}
 {Object.keys(data).filter(k=>!texts.includes(k)).sort().map(k=><div className="ops-toggle" key={k}><span>{labels[k]||k.toUpperCase()}</span><button role="switch" aria-checked={data[k]==='on'} disabled={busy} onClick={()=>act('site',k,String(data[k]),data[k]==='on'?'off':'on','نمایش '+nameOf(k)+' تغییر کند؟')}>{data[k]==='on'?'روشن':'خاموش'}</button></div>)}
 </>:<>
 {area==='income'&&<p>ناخالص پرداخت‌های قطعی هر درمانگر، پیش از کسر سهم پناه. این گزارش به معنی تسویه نیست.</p>}
 {area==='tests'&&<p>تعداد تکمیل و کاربران یکتا به تفکیک آزمون، بدون محتوای پاسخ‌ها.</p>}
 {area==='gateways'&&<p>مبالغ تلاش‌های درگاه لزوماً وصول نشده‌اند. موارد پیگیری دستی را با گزارش پذیرنده تطبیق دهید.</p>}
 {area==='rates'&&<p>تعرفه را خود درمانگر تعیین می‌کند.</p>}
 <p>{num(data.count??data.rows?.length)} مورد</p>
 {data.rows?.map(r=><article key={r.id}>
 <div><strong>{['log','bugs'].includes(area)?nameOf(r.title):r.title}</strong>{r.detail&&<p dir="auto">{area==='tickets'?r.detail.split(' · ').map(part=>SUPPORT_SECTION_LABELS[part]||SUPPORT_SOURCE_LABELS[part]||part).join(' · '):r.detail.replace(/^(online|in_person|phone)\b/,nameOf)}</p>}
 {r.stamp&&<small>{date(r.stamp)}</small>}{r.visit&&<p>جلسه · {date(r.visit)}</p>}</div>
 <div>{r.state&&<span className="ops-tag">{nameOf(r.state)}</span>}
 {r.amount!=null&&<p>{num(r.amount)} {area==='tests'?'تکمیل':'تومان'}</p>}
 {r.ref&&<small>{area==='tests'?'کاربر یکتا ':['clients','income'].includes(area)?'نوبت قطعی ':area==='rates'?'دقیقه ':['payments','gateways'].includes(area)?'کد پیگیری ':area==='contracts'?'کد گواهی: ':area==='bugs'?'منبع: ':''}<bdi>{area==='bugs'?nameOf(r.ref):r.ref}</bdi></small>}</div>
 <div className="ops-actions">{actions(r)}</div></article>)}
 {!data.rows?.length&&<p>موردی با این مشخصات پیدا نشد.</p>}
 {(data.count||0)>30&&<div className="ops-tools"><button disabled={!page} onClick={()=>setPage(page-1)}>قبلی</button>{num(page+1)} از {num(Math.ceil(data.count!/30))}<button disabled={(page+1)*30>=data.count!} onClick={()=>setPage(page+1)}>بعدی</button></div>}
 </>}
 </section>
 <Modal
   open={Boolean(pendingAct)}
   onClose={()=>{if(!busy){setPendingAct(null);setActError('')}}}
   title={isContractApproval?'ثبت تأیید قرارداد':'تأیید عملیات مدیریت'}
   description={pendingAct?.question}
   closeLabel="بستن"
   size="sm"
 >
   <form onSubmit={confirmAct} className="space-y-4">
     <Field label={isContractApproval?'یادداشت برای تاریخچه مدیریت (اختیاری)':'دلیل تغییر برای تاریخچه مدیریت (بدون اطلاعات محرمانه)'} htmlFor="ops-action-reason">
       <Textarea
         id="ops-action-reason"
         rows={3}
         maxLength={400}
         required={!isContractApproval}
         placeholder={isContractApproval?'در صورت نیاز توضیح کوتاهی بنویسید...':'مثلاً: بررسی و رفع مشکل گزارش‌شده...'}
         value={actReason}
         onChange={e=>setActReason(e.target.value)}
         disabled={busy}
       />
     </Field>
     {actError&&<Alert tone="error">{actError}</Alert>}
     <div className="flex items-center justify-end gap-2 pt-2">
       <Button type="button" variant="ghost" onClick={()=>{setPendingAct(null);setActError('')}} disabled={busy}>انصراف</Button>
       <Button type="submit" variant="primary" loading={busy}>تأیید و ثبت</Button>
     </div>
   </form>
 </Modal>
 <Modal
   open={Boolean(activeTicket)}
   onClose={()=>{if(!busy){setActiveTicket(null);setTicketDetails(null);setTicketError('')}}}
   title={ticketDetails?.ticket_code?`${activeTicket?.title??''} · ${ticketDetails.ticket_code}`:(activeTicket?.title??'')}
   description={ticketDetails?`${SUPPORT_SOURCE_LABELS[ticketDetails.source||'']||ticketDetails.source||''} · ${SUPPORT_SECTION_LABELS[ticketDetails.category]||nameOf(ticketDetails.category)}`:activeTicket?.detail}
   closeLabel="بستن"
   size="md"
 >
   {activeTicket&&<div className="space-y-4">
     {ticketDetails&&(()=>{
       const safeUrl=safeExternalUrl(ticketDetails.page_url);
       const rawContact=ticketDetails.contact||ticketDetails.user_email||'';
       const contactLink=safeContactHref(rawContact);
       return <div className="p-3.5 rounded-[var(--pnh-radius-md)] border border-[var(--pnh-border)] bg-[var(--pnh-surface)] grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
         <div className="min-w-0"><strong>فرستنده:</strong> {ticketDetails.is_guest?'کاربر مهمان':(ticketDetails.user_name||ticketDetails.user_email||'کاربر عضو')}</div>
         <div className="min-w-0"><strong>منبع:</strong> {SUPPORT_SOURCE_LABELS[ticketDetails.source||'']||ticketDetails.source||'—'}</div>
         <div className="min-w-0"><strong>بخش:</strong> {SUPPORT_SECTION_LABELS[ticketDetails.category]||nameOf(ticketDetails.category)}</div>
         <div className="min-w-0 break-all"><strong>راه ارتباطی:</strong>{' '}{contactLink?<a href={contactLink.href} dir="ltr" className="underline text-[var(--pnh-primary-text)] break-all">{contactLink.label}</a>:<bdi dir="ltr">{rawContact||'—'}</bdi>}</div>
         {safeUrl&&<div className="sm:col-span-2 min-w-0 break-all"><strong>صفحه ارسال:</strong>{' '}<a href={safeUrl} target="_blank" rel="noopener noreferrer" dir="ltr" className="inline-flex items-center gap-1 underline text-[var(--pnh-primary-text)] break-all">{safeUrl}<ExternalLink size={11} className="shrink-0"/></a></div>}
       </div>;
     })()}
     {ticketDetails?.is_guest&&<Alert tone="info">این تیکت توسط کاربر مهمان ثبت شده است. پاسخ شما در تاریخچه ثبت می‌شود؛ برای اطلاع‌رسانی از راه ارتباطی درج‌شده استفاده کنید.</Alert>}
     {ticketLoading?<p className="text-sm text-[var(--pnh-text-muted)]">در حال دریافت پیام‌ها…</p>:<div className="space-y-3 max-h-[45vh] overflow-y-auto pe-1">
       {ticketMsgs.map(m=><div key={m.id} className={`p-3 rounded-[var(--pnh-radius-md)] border ${m.sender_role==='admin'?'bg-[var(--pnh-surface-elevated)] border-[var(--pnh-primary)]/40':'bg-[var(--pnh-surface)] border-[var(--pnh-border)]'}`}>
         <div className="flex items-center justify-between gap-2 mb-1 text-xs">
           <span className="font-bold text-[var(--pnh-text)]">{m.sender_role==='admin'?'پشتیبانی (شما)':(ticketDetails?.is_guest?'کاربر مهمان':'کاربر')}</span>
           <span className="text-[var(--pnh-text-muted)]">{date(m.created_at)}</span>
         </div>
         <p className="text-sm text-[var(--pnh-text)] whitespace-pre-wrap">{m.body}</p>
         {Array.isArray(m.attachments)&&m.attachments.map(att=><div key={att.id}><TicketAttachmentViewer client={client} meta={att}/></div>)}
       </div>)}
       {!ticketMsgs.length&&<p className="text-sm text-[var(--pnh-text-muted)]">پیامی یافت نشد.</p>}
     </div>}
     <form onSubmit={sendTicketReply} className="space-y-3 pt-2 border-t border-[var(--pnh-divider)]">
       <Field label={ticketDetails?.is_guest?'ثبت یادداشت / پاسخ در تاریخچه':'پاسخ به کاربر'} htmlFor="ops-ticket-reply">
         <Textarea id="ops-ticket-reply" rows={3} maxLength={2000} required placeholder="پاسخ خود را بنویسید..." value={ticketReply} onChange={e=>setTicketReply(e.target.value)} disabled={busy}/>
       </Field>
       {ticketError&&<Alert tone="error">{ticketError}</Alert>}
       <div className="flex justify-end gap-2">
         <Button type="button" variant="ghost" onClick={()=>{setActiveTicket(null);setTicketDetails(null)}} disabled={busy}>بستن</Button>
         <Button type="submit" variant="primary" loading={busy}><Send size={15}/> ارسال پاسخ</Button>
       </div>
     </form>
   </div>}
 </Modal>
 <Modal
   open={Boolean(activeTherapist)}
   onClose={()=>{if(!busy){setActiveTherapist(null);setTherapistError('')}}}
   title={`پرونده کامل درمانگر · ${activeTherapist?.full_name??''}`}
   closeLabel="بستن"
   size="lg"
 >
   {activeTherapist&&<div className="space-y-4 text-sm">
     {therapistLoading?<p className="text-[var(--pnh-text-muted)]">در حال دریافت اطلاعات کامل درمانگر…</p>:therapistError?<Alert tone="error">{therapistError}</Alert>:<>
       <div className="p-3.5 rounded-[var(--pnh-radius-md)] border border-[var(--pnh-border)] bg-[var(--pnh-surface)] grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
         <div><strong>نام کامل:</strong> {activeTherapist.full_name||'—'}</div>
         <div><strong>وضعیت:</strong> {nameOf(activeTherapist.status||'')}</div>
         <div><strong>نام کاربری:</strong> <bdi dir="ltr">{activeTherapist.username||'—'}</bdi></div>
         <div><strong>ایمیل ورود:</strong> <bdi dir="ltr">{activeTherapist.email||'—'}</bdi></div>
         <div><strong>شماره تماس حساب:</strong> <bdi dir="ltr">{activeTherapist.phone||'—'}</bdi></div>
         <div><strong>تخصص اصلی:</strong> {activeTherapist.specialty||'—'}</div>
         <div><strong>تغییر رمز اولیه:</strong> {activeTherapist.must_change_password?'هنوز انجام نشده':'انجام شده ✓'}</div>
         <div><strong>تاریخ ساخت حساب:</strong> {date(activeTherapist.created_at)||'—'}</div>
       </div>
       <div className="p-3.5 rounded-[var(--pnh-radius-md)] border border-[var(--pnh-border)] bg-[var(--pnh-surface)] grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
         <div className="sm:col-span-2 font-bold text-sm text-[var(--pnh-text)]">اطلاعات پروفایل حرفه‌ای</div>
         <div><strong>مدرک تحصیلی:</strong> {activeTherapist.profile?.degree||'—'}</div>
         <div><strong>شماره پروانه / نظام:</strong> <bdi dir="ltr">{activeTherapist.profile?.license||'—'}</bdi></div>
         <div><strong>سابقه کار:</strong> {activeTherapist.profile?.experience||'—'}</div>
         <div><strong>تخصص پروفایل:</strong> {activeTherapist.profile?.specialty||'—'}</div>
         <div><strong>شماره تماس پروفایل:</strong> <bdi dir="ltr">{activeTherapist.profile?.phone||'—'}</bdi></div>
         <div><strong>تاریخ تولد:</strong> <bdi dir="ltr">{activeTherapist.profile?.birth||'—'}</bdi></div>
         <div><strong>شبا (تنظیم‌شده در پنل):</strong> <bdi dir="ltr">{formatSheba(activeTherapist.profile?.iban)}</bdi></div>
         <div><strong>وضعیت تکمیل پروفایل:</strong> {activeTherapist.profile?.completed_at?date(activeTherapist.profile.completed_at):'ناقص'}</div>
         <div className="sm:col-span-2"><strong>خدمات:</strong> {Array.isArray(activeTherapist.profile?.services)&&activeTherapist.profile.services.length?activeTherapist.profile.services.join('، '):'—'}</div>
         <div className="sm:col-span-2"><strong>نشانی:</strong> {activeTherapist.profile?.address||'—'}</div>
       </div>
       {activeTherapist.contract&&<div className="p-3.5 rounded-[var(--pnh-radius-md)] border border-[var(--pnh-border)] bg-[var(--pnh-surface)] grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
         <div className="sm:col-span-2 font-bold text-sm text-[var(--pnh-text)]">اطلاعات قرارداد ({activeTherapist.contract.is_approved?'تأیید شده':'در انتظار تأیید'})</div>
         <div><strong>نام پدر:</strong> {activeTherapist.contract.father_name||'—'}</div>
         <div><strong>کد ملی:</strong> <bdi dir="ltr">{activeTherapist.contract.national_id||'—'}</bdi></div>
         <div><strong>شماره عضویت نظام:</strong> <bdi dir="ltr">{activeTherapist.contract.medical_id||'—'}</bdi></div>
         <div><strong>شماره پروانه:</strong> <bdi dir="ltr">{activeTherapist.contract.license_id||'—'}</bdi></div>
         <div><strong>موبایل قرارداد:</strong> <bdi dir="ltr">{activeTherapist.contract.phone||'—'}</bdi></div>
         <div><strong>شبا قرارداد:</strong> <bdi dir="ltr">{formatSheba(activeTherapist.contract.sheba)}</bdi></div>
         <div className="sm:col-span-2"><strong>نشانی قانونی قرارداد:</strong> {activeTherapist.contract.address||'—'}</div>
       </div>}
       <div className="p-3.5 rounded-[var(--pnh-radius-md)] border border-[var(--pnh-border)] bg-[var(--pnh-surface)] space-y-2 text-xs">
         <div className="font-bold text-sm text-[var(--pnh-text)]">تعرفه‌ها و نوبت‌ها</div>
         <div><strong>آمار نوبت‌ها:</strong> {num(activeTherapist.visits?.booked)} رزرو قطعی · {num(activeTherapist.visits?.open)} باز آینده · {num(activeTherapist.visits?.total)} کل</div>
         {Array.isArray(activeTherapist.rates)&&activeTherapist.rates.length>0?<ul className="list-disc pr-5 space-y-1">{activeTherapist.rates.map((rt:{kind:string;duration_minutes:number;fee_toman:number},idx:number)=><li key={idx}>{nameOf(rt.kind)} · {num(rt.duration_minutes)} دقیقه · {num(rt.fee_toman)} تومان</li>)}</ul>:<p className="text-[var(--pnh-text-muted)] m-0">تعرفه‌ای ثبت نشده است.</p>}
       </div>
       {Array.isArray(activeTherapist.offices)&&activeTherapist.offices.length>0&&<div className="p-3.5 rounded-[var(--pnh-radius-md)] border border-[var(--pnh-border)] bg-[var(--pnh-surface)] space-y-1.5 text-xs">
         <div className="font-bold text-sm text-[var(--pnh-text)]">مطب‌ها</div>
         <ul className="list-disc pr-5 space-y-1">{activeTherapist.offices.map((o:{id:string;name:string;city?:string;province?:string;country?:string;address?:string})=><li key={o.id}><strong>{o.name}</strong> — {[o.city,o.province,o.country,o.address].filter(Boolean).join('، ')}</li>)}</ul>
       </div>}
       <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--pnh-divider)]">
         {activeTherapist.contract?.id&&<Button type="button" variant="secondary" onClick={()=>{const cid=activeTherapist.contract.id;const fname=activeTherapist.full_name;setActiveTherapist(null);void openContract({id:cid,title:fname,state:activeTherapist.contract.is_approved?'approved':'pending'})}}>مشاهده سند حقوقی / PDF قرارداد</Button>}
         <Button type="button" variant="ghost" onClick={()=>setActiveTherapist(null)}>بستن</Button>
       </div>
     </>}
   </div>}
 </Modal>
 <Modal
   open={Boolean(activeContract)}
   onClose={()=>{if(!busy){setActiveContract(null);setContractError('')}}}
   title={`پرونده حقوقی قرارداد · ${activeContract?.full_name??''}`}
   closeLabel="بستن"
   size="lg"
 >
   {activeContract&&<div className="space-y-4 text-sm">
     {contractLoading?<p className="text-[var(--pnh-text-muted)]">در حال دریافت مستندات حقوقی و فایل PDF…</p>:contractError?<Alert tone="error">{contractError}</Alert>:<>
       <div className="p-3.5 rounded-[var(--pnh-radius-md)] border border-[var(--pnh-border)] bg-[var(--pnh-surface)] space-y-1.5">
         <div className="font-bold text-[var(--pnh-text)]">روش امضا و بایگانی قرارداد</div>
         <div><strong>روش امضا:</strong> {activeContract.archive?.verification_method==='jibit_biometric'||activeContract.acceptance?'گواهی بایومتریک بایگانی‌شده':activeContract.archive?.verification_method==='abroad_photo'?'عکس امضادار با چهره':'امضای تصویری'}</div>
         {(activeContract.archive?.verification_reference||activeContract.acceptance?.verification_reference)&&<>
           <div><strong>شماره گواهی بایگانی‌شده:</strong> <bdi dir="ltr">{activeContract.archive?.verification_reference||activeContract.acceptance?.verification_reference}</bdi></div>
           <div><strong>زمان تأیید هویت:</strong> {date(activeContract.archive?.verified_at||activeContract.acceptance?.verified_at)||'—'}</div>
         </>}
         <div><strong>تاریخ ثبت قرارداد:</strong> {date(activeContract.created_at)||'—'}</div>
         {activeContract.archive?.document_sha256&&<div className="text-xs break-all"><strong>SHA-256:</strong> <bdi dir="ltr">{activeContract.archive.document_sha256}</bdi></div>}
       </div>
       <div className="p-3.5 rounded-[var(--pnh-radius-md)] border border-[var(--pnh-border)] bg-[var(--pnh-surface)] grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
         <div><strong>نام کامل:</strong> {activeContract.full_name}</div>
         <div><strong>نام پدر:</strong> {activeContract.father_name||'—'}</div>
         <div><strong>کد ملی:</strong> <bdi dir="ltr">{activeContract.national_id}</bdi></div>
         <div><strong>شماره نظام:</strong> <bdi dir="ltr">{activeContract.medical_id||'—'}</bdi></div>
         <div><strong>شماره پروانه:</strong> <bdi dir="ltr">{activeContract.archive?.contract_snapshot?.license_id||activeContract.license_id||'—'}</bdi></div>
         <div><strong>موبایل:</strong> <bdi dir="ltr">{activeContract.phone||'—'}</bdi></div>
         <div><strong>ایمیل:</strong> <bdi dir="ltr">{activeContract.email}</bdi></div>
         <div><strong>شبا:</strong> <bdi dir="ltr">{formatSheba(activeContract.sheba)}</bdi></div>
         <div><strong>بازه قرارداد:</strong> {activeContract.signed_terms?`${activeContract.signed_terms.starts} تا ${activeContract.signed_terms.ends}`:'—'}</div>
         <div className="sm:col-span-2"><strong>نشانی قانونی:</strong> {activeContract.address||'—'}</div>
       </div>
       {/^data:image\/(?:jpeg|png);base64,/.test(activeContract.signature_data||'')&&(
         <figure className="m-0 space-y-2">
           <figcaption className="font-bold">تصویر امضای ارسالی برای بررسی مدیریت</figcaption>
           <img src={activeContract.signature_data} alt="تصویر امضای قرارداد" className="w-full max-h-80 object-contain rounded-xl bg-white"/>
         </figure>
       )}
       <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--pnh-divider)]">
         {!(activeContract.has_pdf&&activeContract.pdf_data)&&<span className="text-xs text-[var(--pnh-text-muted)]">نسخه PDF خودکار برای این قرارداد بایگانی نشده است؛ از دکمه چاپ / ذخیره PDF رسمی استفاده کنید.</span>}
         <div className="flex flex-wrap items-center justify-end gap-2 ms-auto">
           {activeContract.has_pdf&&activeContract.pdf_data&&<Button type="button" variant="secondary" onClick={()=>downloadDataUrl(activeContract.pdf_data,`Panah-Contract-${activeContract.national_id||activeContract.id}.pdf`)}>دانلود PDF بایگانی‌شده</Button>}
           <Button type="button" variant="primary" onClick={()=>printLegalContract(activeContract)}>چاپ / ذخیره PDF رسمی کامل (A4)</Button>
           <Button type="button" variant="ghost" onClick={()=>setActiveContract(null)}>بستن</Button>
         </div>
       </div>
     </>}
   </div>}
 </Modal>
 <Modal
   open={Boolean(createTarget)}
   onClose={()=>{if(!busy){setCreateTarget(null);setCreateError('');setCreatedAccount(null);setCredsCopied(false)}}}
   title={createdAccount?'حساب درمانگر آماده است':`ساخت حساب درمانگر · ${createTarget?.title??''}`}
   description={createdAccount?'این رمز موقت فقط یک بار نمایش داده می‌شود. پس از کپی، آن را از کانال امن برای درمانگر ارسال کنید.':'بر اساس قرارداد تأییدشده، حساب ورود با ایمیل و رمز یک‌بارمصرف امن برای این درمانگر ساخته می‌شود و در اولین ورود ملزم به تغییر رمز خواهد بود.'}
   closeLabel="بستن"
   size="sm"
 >
   {createdAccount?<div className="space-y-4 text-sm">
     {createdAccount.upgraded&&<Alert tone="info">این ایمیل پیش‌تر حساب کاربری داشت؛ حساب به درمانگر ارتقا یافت و رمز موقت جدید تنظیم شد.</Alert>}
     <div className="p-3.5 rounded-[var(--pnh-radius-md)] border border-[var(--pnh-border)] bg-[var(--pnh-surface)] space-y-2 text-xs">
       <div><strong>نام درمانگر:</strong> {createdAccount.full_name}</div>
       <div><strong>ایمیل ورود (app.panahpsych.ir):</strong> <bdi dir="ltr">{createdAccount.email}</bdi></div>
       <div><strong>نام کاربری:</strong> <bdi dir="ltr">{createdAccount.username}</bdi></div>
       <div><strong>رمز عبور موقت:</strong> <code dir="ltr" className="font-bold select-all">{createdAccount.initial_password}</code></div>
     </div>
     <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
       <Button type="button" variant="secondary" onClick={async()=>{
         const msg=`سلام ${createdAccount.full_name} گرامی،\nحساب پنل درمانگران پناه برای شما فعال شد:\nنشانی ورود: https://app.panahpsych.ir\nایمیل ورود: ${createdAccount.email}\nرمز عبور موقت: ${createdAccount.initial_password}\nلطفاً در اولین ورود، رمز عبور خود را تغییر دهید.`;
         try{await navigator.clipboard.writeText(msg);setCredsCopied(true)}catch{setCreateError('کپی خودکار انجام نشد؛ مشخصات را از کادر بالا کپی کنید.')}
       }}>{credsCopied?'کپی شد ✓':'کپی پیام و مشخصات ورود'}</Button>
       <Button type="button" variant="primary" onClick={()=>{setCreateTarget(null);setCreatedAccount(null);setCredsCopied(false)}}>بستن</Button>
     </div>
   </div>:<div className="space-y-4 text-sm">
     {createError&&<Alert tone="error">{createError}</Alert>}
     <div className="flex items-center justify-end gap-2 pt-2">
       <Button type="button" variant="ghost" onClick={()=>{setCreateTarget(null);setCreateError('')}} disabled={busy}>انصراف</Button>
       <Button type="button" variant="primary" loading={busy} onClick={()=>void createPsychologistFromContract()}>تأیید و ساخت حساب</Button>
     </div>
   </div>}
 </Modal>
 </div>
}

type Candidate={manual_ticket:string|null,id:string,form:Record<string,string|null|undefined>,approved:string|null,sent:string|null,signed:boolean,phase:string,rev:number,deadline:string|null,trail:{id:string,kind:string,at_time:string,status:string,body:string,detail:string,subject:string,dest:string,provider:string,fields:string[]}[]}
const reviewLabels:Record<string,string>={signed:'امضای درمانگر',finalized:'تأیید نهایی مدیریت',pending:'در انتظار بررسی',revised:'اصلاحات ثبت شد',invited:'در انتظار امضا',correction:'ثبت مشکل و درخواست اصلاح',offline:'ثبت مشکل با لینک خصوصی',rejected:'رد شده',approved:'تأیید اولیه',invite:'تأیید درخواست و ارسال دعوت‌نامه',resend:'ارسال مجدد دعوت‌نامه',message:'ارسال پیام',cancel:'لغو لینک',email:'تغییر ایمیل توسط مدیر',reject:'رد درخواست',reopen:'بازگشت به بررسی',kyc_started:'شروع احراز هویت قبلی',kyc_verified:'تأیید احراز هویت قبلی',kyc_failed:'رد احراز هویت قبلی',sending:'در حال ارسال',sent:'پذیرفته‌شده توسط سرویس ایمیل',delivered:'تحویل به سرور گیرنده',delivery_delayed:'تأخیر در تحویل',bounced:'برگشت خورده',suppressed:'ارسال مسدود شده',failed:'ارسال ناموفق',unknown:'تحویل نامشخص',complained:'گزارش هرزنامه'}
const systemFormFields=new Set(['Timestamp','منبع','مسیر','نوع متقاضی','گزارش بررسی','زمان استعلام'])
const faTime=(s:string)=>new Date(s).toLocaleString('fa-IR',{timeZone:'Asia/Tehran'})
const candidateEmail=(r:Candidate)=>String(r.form['ایمیل']||'').toLowerCase().trim()
const blocked=(r:Candidate)=>{const mail=candidateEmail(r);return Boolean(mail)&&r.trail.some(t=>['bounced','complained','suppressed'].includes(t.status)&&t.dest?.toLowerCase().trim()===mail)}
const secondary='rounded-xl border border-current/25 px-3 py-2 text-sm disabled:opacity-50'
function contactNumber(raw:string){
 const value=numeric(raw).replace(/[()\u200e\u200f]/g,'').replace(/^00/,'+')
 if(/^0?9\d{9}$/.test(value))return '98'+value.slice(-10)
 if(/^\+?980?9\d{9}$/.test(value))return '98'+value.slice(-10)
 if(/^\+(?!98)[1-9]\d{7,14}$/.test(value))return value.slice(1)
 return ''
}
function Review({r,run,busy}:{r:Candidate,run:(op:string,note:string,fields:string[],email:string)=>void,busy:boolean}){
 const [op,set]=useState('')
 const isSigned=r.signed||r.phase==='signed'
 const invalid=blocked(r)
 const [manual,choose]=useState(invalid)
 const manualMode=manual||invalid
 const number=contactNumber(String(r.form['واتساپ']||r.form['شماره موبایل']||''))
 const [call,showCall]=useState(false)
 const active=['invited','correction'].includes(r.phase)
 const inviteExpired=r.phase==='invited'&&!isSigned&&!!r.deadline&&Date.parse(r.deadline)<=Date.now()
 const correctionExpired=r.phase==='correction'&&!isSigned&&!!r.deadline&&Date.parse(r.deadline)<=Date.now()
 const [copied,mark]=useState(false)
 const mail=candidateEmail(r)
 const latest=mail?r.trail.find(t=>t.status&&t.dest?.toLowerCase().trim()===mail):undefined
 const fail=mail?r.trail.find(t=>['bounced','suppressed','complained'].includes(t.status)&&t.dest?.toLowerCase().trim()===mail):undefined
 const fixUrl=r.manual_ticket?'https://contract.panahpsych.ir/#fix='+r.manual_ticket:''
 const followup=r.phase==='correction'&&!!r.deadline&&Date.parse(r.deadline)-Date.now()<=6*86400000
 const draft='سلام، وقت بخیر. از طرف پناه پیام می‌دهیم. برای ادامه بررسی درخواست همکاری، لطفاً اطلاعات مشخص‌شده را از طریق لینک اختصاصی زیر اصلاح کنید. این لینک را در اختیار دیگران نگذارید.\n'+fixUrl
 const revised=r.trail.some(t=>t.kind==='invite'||t.kind==='resend')
 const actions=isSigned?[]:r.phase==='rejected'?['reopen']:['correction',...(invalid?[]:['message',...(r.phase==='correction'?[]:[r.phase==='invited'?'resend':'invite'])]),'email',...(active?['cancel']:[]),'reject']
 return <>
 <p dir="ltr" style={{textAlign:'right',overflowWrap:'anywhere'}}>{r.form['ایمیل']||'—'}</p>
 {fail?<div role="alert" style={{background:'#fff1ed',color:'#872719',borderRadius:12,padding:12,margin:'12px 0'}}>
 <strong>Resend · {reviewLabels[fail.status]}</strong>
 <p>{fail.detail||'تحویل به این نشانی ممکن نیست.'}</p>
 <p>برای ارسال مجدد ابتدا ایمیل را تغییر دهید یا لینک اصلاح را از راه دیگری به متقاضی بدهید.</p>
 </div>:latest&&<p role="status">Resend · {reviewLabels[latest.status]||latest.status} · {faTime(latest.at_time)} {latest.detail}</p>}
 {!isSigned&&r.phase!=='rejected'&&(invalid||r.phase==='correction'||op==='correction')&&<div className="my-3 space-y-2">
 <p>شماره فرم · <bdi>{r.form['واتساپ']||r.form['شماره موبایل']||'ثبت نشده'}</bdi></p>
 {(call||followup||!number)&&<p role="alert" style={{background:'#fff2d6',padding:10,color:'#704412',borderRadius:10}}>{!number?'شماره قابل استفاده نیست. شماره را بررسی و تلفنی پیگیری کنید.':followup?'هنوز اصلاحی ثبت نشده. تلفنی پیگیری کنید.':'اگر واتساپ در دسترس نبود، تلفنی اطلاع بدهید.'}</p>}
 {number&&<a className="underline" href={'tel:+'+number}>تماس تلفنی</a>}
 </div>}
 {fixUrl&&<div className="space-y-2 p-3 border rounded-xl"><strong>لینک خصوصی اصلاح · یک‌بارمصرف</strong>
 {number&&<><button type="button" style={{display:'block',background:'#166448',color:'white'}} onClick={()=>{
 showCall(true)
 window.open('https://wa.me/'+number+'?text='+encodeURIComponent(draft),'_blank','noopener,noreferrer')
 }}>باز کردن واتساپ با متن آماده</button><small>پیش از زدن ارسال در واتساپ، شماره را تأیید کنید. وضعیت عضویت و تحویل از طریق این دکمه قابل تشخیص نیست.</small></>}<p>لینک را فقط برای خود متقاضی از طریق پیامک یا واتساپ بفرستید. پس از اصلاح، نشانی جدید را با متقاضی بررسی کنید.</p>
 <input aria-label="لینک اصلاح" className="block w-full" dir="ltr" readOnly value={fixUrl} onFocus={e=>e.target.select()}/>
 <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(fixUrl);mark(true)}catch{alert('لینک را از کادر بالا کپی کنید.')}}}>{copied?'کپی شد':'کپی لینک اصلاح'}</button></div>}
  {active&&!isSigned&&r.deadline&&<p className={inviteExpired||correctionExpired?'font-bold text-[var(--pnh-error)]':''}>{inviteExpired?`مهلت لینک در ${faTime(r.deadline)} به پایان رسیده است — از «ارسال مجدد دعوت‌نامه» لینک جدید صادر کنید.`:correctionExpired?`مهلت لینک اصلاح در ${faTime(r.deadline)} به پایان رسیده است — از «ثبت مشکل» لینک اصلاح جدید صادر کنید.`:`اعتبار لینک تا ${faTime(r.deadline)}`}</p>}
 <div className="flex flex-wrap gap-2 my-3">{actions.map(k=><button type="button" style={k==='offline'||k==='correction'||op===k?{background:'#20301e',color:'#fff'}:{}} className={op===k?'bg-teal-800 text-white rounded-xl px-3 py-2':secondary} key={k} disabled={busy} onClick={()=>{choose(invalid);set(op===k?'':k)}}>{k==='correction'?'ثبت مشکل':k==='invite'&&revised?'تأیید و ارسال مجدد دعوت‌نامه':k==='offline'&&fixUrl?'صدور مجدد لینک اصلاح':reviewLabels[k]}</button>)}</div>
 {op&&<form key={op} className="space-y-3 rounded-xl border p-4" onSubmit={e=>{
 e.preventDefault()
 const f=new FormData(e.currentTarget),fields=f.getAll('field').map(String),note=String(f.get('note')||'').trim(),email=String(f.get('email')||'').trim()
 const action=op==='correction'&&manualMode?'offline':op
 if(op==='correction'&&!fields.length)return alert('دست‌کم یک مورد را انتخاب کنید.')
 if(['message','correction','offline'].includes(op)&&!note)return alert('متن پیام را بنویسید.')
 const sends=['invite','resend','message','correction'].includes(action)||(op==='reject'&&note)
 if(window.confirm(reviewLabels[action]+' برای '+(r.form['نام و نام خانوادگی']||'متقاضی')+'؟\n'+(sends?'ایمیل به '+(r.form['ایمیل']||'')+' فرستاده می‌شود.':'ایمیلی ارسال نمی‌شود.')+(active&&op!=='message'?'\nلینک قبلی باطل می‌شود.':'')))run(action,note,fields,email)
 }}>
 <strong>{reviewLabels[op]}</strong>
 {active&&op!=='message'&&<p>لینک قبلی باطل می‌شود. ایمیل قبلی در صندوق گیرنده باقی می‌ماند.</p>}
 {['invite','resend'].includes(op)&&<p>دعوت‌نامه با لینک هفت‌روزه ارسال می‌شود. پس از امضای متقاضی، قرارداد برای تأیید نهایی شما بازمی‌گردد.</p>}
 {op==='email'&&<label className="block">نشانی جدید را پس از تأیید هویت وارد کنید. پرونده برای بررسی مجدد برمی‌گردد.<input name="email" type="email" dir="ltr" className="w-full border rounded-lg p-2 bg-transparent" required defaultValue={r.form['ایمیل']||''}/></label>}
 {op==='correction'&&<>
 <fieldset><legend>روش اطلاع‌رسانی</legend>
 <label className="block"><input type="radio" name="channel" disabled={invalid} checked={!manualMode} onChange={()=>choose(false)}/> ایمیل {invalid?'(نشانی مسدود است)':''}</label>
 <label className="block"><input type="radio" name="channel" checked={manualMode} onChange={()=>choose(true)}/> واتساپ یا لینک خصوصی</label></fieldset>
 {manualMode&&<p>پس از ثبت، لینک اصلاح و دکمه واتساپ ظاهر می‌شوند. متن توضیح فقط در صفحهٔ خصوصی اصلاح نمایش داده می‌شود.</p>}
 <fieldset><legend>موارد نیازمند اصلاح را انتخاب کنید.</legend><div className="grid gap-2 sm:grid-cols-2">{Object.keys(r.form).filter(k=>!systemFormFields.has(k)&&(manualMode||k!=='ایمیل')).map(k=><label key={k}><input type="checkbox" name="field" defaultChecked={invalid&&k==='ایمیل'} value={k}/> {k}</label>)}</div></fieldset></>}
  {(['message','correction','offline'].includes(op)||(op==='reject'&&!invalid))&&<label className="block">{op==='reject'?'دلیل اختیاری برای متقاضی؛ اگر خالی باشد ایمیلی نمی‌فرستیم.':'متن پیام برای متقاضی'}<textarea defaultValue={op==='correction'&&invalid?'دعوت‌نامه به آدرس ثبت‌شده تحویل نشد. لطفاً نشانی صحیح ایمیل خود را وارد کنید.':''} name="note" rows={4} maxLength={3000} required={op!=='reject'} className="block w-full border rounded-xl p-3 bg-transparent"/></label>}
 <button type="submit" className="px-4 py-2 bg-teal-800 text-white rounded-xl" disabled={busy}>{busy?'در حال ثبت…':op==='correction'&&manualMode?'ثبت مشکل و ساخت لینک اصلاح':op==='correction'?'ارسال درخواست اصلاح':'تأیید و اجرا'}</button> <button type="button" disabled={busy} onClick={()=>set('')}>انصراف</button>
 </form>}
 <details className="my-4"><summary className="cursor-pointer font-bold">تاریخچه و متن ایمیل‌ها</summary>
 {r.trail.map(t=><details key={t.id} className="border-b border-current/20 py-3"><summary className="cursor-pointer">{reviewLabels[t.kind]||t.kind} · {faTime(t.at_time)} {t.status&&' · '+(reviewLabels[t.status]||t.status)}</summary>
 <bdi>{t.dest}</bdi><p>{t.subject}</p><p className="text-red-600">{t.detail}</p><p>{t.fields?.join('، ')}</p><div style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{t.body}</div>
 {t.provider&&<a href={'https://resend.com/emails/'+t.provider} target="_blank" rel="noopener noreferrer" className="underline">مشاهده نسخه اصلی در Resend</a>}</details>)}
 <p className="text-sm mt-2">ثبت درخواست · <bdi>{r.form.Timestamp}</bdi></p></details>
 </>
}
function numeric(value:string){
 return String(value||'').replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)%16)).replace(/[\s-]/g,'')
}
function formatCheck(key:string,value:string|null|undefined){
 const raw=String(value||'').trim()
 if(!raw)return null
 const n=numeric(raw)
 if(key==='شماره کارت'){
  if(/^\*{4}\d{4}$/.test(raw))return null
  return /^\d{16}$/.test(n)&&!/^(\d)\1+$/.test(n)&&[...n].reduce((sum,d,i)=>{
   const v=Number(d)*(i%2?1:2)
   return sum+(v>9?v-9:v)
  },0)%10===0
 }
 if(key==='شماره شبا'){
  const b=n.replace(/^IR/i,'')
  return /^\d{24}$/.test(b)&&[...b.slice(2)+'1827'+b.slice(0,2)].reduce((r,d)=>(r*10+Number(d))%97,0)===1
 }
 if(key==='کد ملی'){
  if(!/^\d{10}$/.test(n)||/^(\d)\1+$/.test(n))return false
  const rem=[...n.slice(0,9)].reduce((sum,d,i)=>sum+Number(d)*(10-i),0)%11
  return Number(n[9])===(rem<2?rem:11-rem)
 }
 if(key==='شماره نظام روانشناسی')return /^[1-9]\d*$/.test(n)
 return null
}
function Applications({client,rev,contracts}:{client:SupabaseClient,rev:number,contracts:()=>void}){
 const [rows,setRows]=useState<Candidate[]|null>(null)
 const [msg,message]=useState(''),[busy,lock]=useState(false),[version,reload]=useState(0)
 useEffect(()=>{
  let active=true

  client.rpc('panah_applications').then(({data,error})=>{
   if(active){if(error)message('دریافت فرم‌ها ناموفق بود. دوباره تلاش کنید.');else setRows(data)}
  })
  return ()=>{active=false}
 },[client,rev,version])
 useEffect(()=>{
 const refresh=()=>{if(!document.hidden&&!busy)reload(x=>x+1)}
 const id=window.setInterval(refresh,20000)
 window.addEventListener('focus',refresh)
 return ()=>{window.clearInterval(id);window.removeEventListener('focus',refresh)}
 },[busy])
 async function run(r:Candidate,operation:string,note:string,selected:string[],recipient:string){
 if(busy)return
 lock(true)
 const errMessages:Record<string,string>={
   duplicate:'این ایمیل قبلاً استفاده شده است.',
   same:'آدرس تغییری نکرده است.',
   blocked:'ارسال به این نشانی مسدود است.',
   email:'نشانی ایمیل معتبر نیست.',
   stale:'پرونده تغییر کرده است. دوباره بررسی کنید.',
   closed:'این پرونده بسته شده است.',
   invalid:'این عملیات در وضعیت فعلی پرونده مجاز نیست.',
   signed:'قرارداد این متقاضی قبلاً ثبت شده است.',
   busy:'در حال ارسال ایمیل قبلی؛ لطفاً چند لحظه صبر کنید.',
   empty:'متن پیام را وارد کنید.',
   fields:'موارد انتخاب‌شده برای اصلاح معتبر نیستند.',
   mail_not_configured:'کلید سرویس ایمیل (Resend) روی سرور تنظیم نشده است.',
   mail_failed:'ارسال ایمیل توسط سرویس Resend ناموفق بود. تاریخچه را بررسی کنید.',
 }
 try{
 if(operation==='offline'){
 const {error}=await client.rpc('partner_action_v2',{candidate_id:r.id,expected_rev:r.rev,operation,note,selected,recipient:''})
 message(error?(errMessages[error.message]||'ساخت لینک انجام نشد. وضعیت پرونده را بررسی کنید.'):'لینک اصلاح آماده است. واتساپ را باز کنید یا لینک را کپی کنید.')
 return
 }
 const {error}=await client.functions.invoke('owner-invite',{body:{candidate:r.id,revision:r.rev,operation,note,selected,recipient}})
 if(error){
 const why=await error.context?.json?.().catch(()=>null)
 message(errMessages[why?.reason]||'عملیات کامل نشد. پیش از تلاش دوباره تاریخچه را بررسی کنید.')
 }else message('عملیات ثبت شد. وضعیت تحویل ایمیل را با تازه‌سازی تاریخچه بررسی کنید.')
 }catch{message('ارتباط قطع شد. وضعیت را از تاریخچه بررسی کنید.')}
 finally{lock(false);reload(v=>v+1)}
 }
 async function file(id:string){
 const {data,error}=await client.rpc('partner_file',{file_id:id})
 if(error||typeof data!=='string'||!data)return message('دریافت مدرک ممکن نشد.')
 downloadDataUrl(data,'document.'+(data.startsWith('data:image/png')?'png':data.startsWith('data:image/jpeg')?'jpg':'pdf'))
 }
 return <div dir="rtl" className="space-y-4">
  <Backup client={client}/>
  {msg&&<p role="status">{msg}</p>}
  {!rows&&!msg&&<p>در حال دریافت فرم‌ها…</p>}
  {rows?.length===0&&<p>درخواستی ثبت نشده است.</p>}
  {rows?.map(r=>{
   const isSigned=r.signed||r.phase==='signed'
   return <article key={r.id} className="rounded-2xl border border-current/20 p-4">
   <h3 className="font-bold">{r.form['نام و نام خانوادگی']||'بدون نام'} · {r.form['شهر محل فعالیت']||'—'} · {isSigned?'قرارداد ثبت شد':blocked(r)?'ایمیل برگشتی یا مسدود':r.phase==='correction'?'در انتظار اصلاح':reviewLabels[r.phase]||r.phase}</h3>
   {r.phase==='invited'&&!isSigned&&<InviteChat {...{key:'chat:'+r.id+':'+r.rev}} client={client} r={r}/>}
   <Review {...{key:r.rev}} r={r} busy={busy} run={(...args)=>run(r,...args)}/>
   <details><summary className="cursor-pointer font-bold">مشاهده فرم کامل و مدارک</summary>
   <dl className="my-4">{Object.entries(r.form as Record<string,string|null|undefined>).sort(([a],[b])=>groupFor(a).localeCompare(groupFor(b),'fa')).map(([k,raw],index,entries)=>{
    const v=typeof raw==='string'?raw:''
    const ok=formatCheck(k,v)
    return <div key={k} className="grid gap-1 border-b border-current/10 py-3 sm:grid-cols-3">
     {(!index||groupFor(entries[index-1][0])!==groupFor(k))&&<dt className="sm:col-span-3 font-bold pt-2">{groupFor(k)}</dt>}
     <dt className="opacity-75">{k==='Timestamp'?'زمان ثبت':k}</dt>
     <dd className="sm:col-span-2 whitespace-pre-wrap break-words" style={{overflowWrap:'anywhere'}}>
      {v.startsWith('private:')?<button type="button" className="underline" onClick={()=>file(v.slice(8))}>دریافت مدرک</button>:/^https:\/\/drive\.google\.com\//.test(v)?v.split(/,\s*/).map((u,i)=>/^https:\/\/drive\.google\.com\//.test(u)&&<a key={i} href={u} target="_blank" rel="noopener noreferrer" className="underline ml-3">مشاهده مدرک {i+1}</a>):<bdi>{v||'—'}</bdi>}
      {ok!==null&&<small className="block font-bold">{ok?'ساختار قابل قبول':'نیاز به بررسی ساختار شماره'}</small>}
     </dd></div>
   })}</dl>
   </details>
   {isSigned&&<button type="button" onClick={contracts}>بررسی در بخش قراردادها</button>}
  </article>})}
 </div>
}

function groupFor(key:string){
 if(/آپلود|تصویر|فایل/.test(key))return 'مدارک'
 if(/شبا|شماره کارت|تعرفه/.test(key))return 'اطلاعات مالی'
 if(/استعلام|تطبیق|بررسی/.test(key))return 'سوابق بررسی'
 if(/دانشگاه|مدرک|رشته|سابقه|تخصص|مشاوره|نظام|پروانه|شهر/.test(key))return 'مشخصات حرفه‌ای'
 return 'مشخصات و ارتباط'
}
const viewer = `<!doctype html><html dir="rtl" lang="fa"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; form-action 'none'; base-uri 'none'">
<title>پناه | بایگانی خصوصی</title><style>body{font:16px/2 Tahoma;max-width:800px;margin:6vh auto;padding:18px;background:#eff5fa;color:#143556}input,button,details{padding:12px;border:1px solid #ccc;border-radius:12px;margin:6px;background:white;font:inherit;overflow-wrap:anywhere}button,summary{cursor:pointer}a{display:block;color:#154996}</style>
<h2>پناه · بایگانی خصوصی همکاری</h2><section><input type="password" placeholder="رمز بایگانی" autocomplete="off"><button>باز کردن</button></section><p></p><main></main>
<script>
const bytes=v=>Uint8Array.from(atob(v),c=>c.charCodeAt(0)),q=s=>document.querySelector(s)
q('button').onclick=async()=>{
try{
const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(q('input').value),'PBKDF2',false,['deriveKey'])
const aes=await crypto.subtle.deriveKey({name:'PBKDF2',salt:bytes('SALT_VALUE'),iterations:600000,hash:'SHA-256'},key,{name:'AES-GCM',length:256},false,['decrypt'])
const data=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes('IV_VALUE')},aes,bytes('DATA_VALUE'))))
q('section').remove();q('p').textContent=data.date+' · '+data.records.length+' پرونده · برای مشاهده فایل‌های قدیمی گوگل به اینترنت نیاز دارید.'
for(const r of data.records){
const d=document.createElement('details'),s=document.createElement('summary');s.textContent=r.form['نام و نام خانوادگی']+' · '+r.phase;d.append(s)
for(const [k,v] of Object.entries({...r.form,'شناسه':r.id,'زمان تأیید':r.approved,'قرارداد امضا شد':r.signed?'بله':'خیر'})){
const t=document.createElement('div');t.textContent=k+' — '+(v||'—');d.append(t)
if(typeof v==='string'&&v.startsWith('private:')&&data.files[v]){const a=document.createElement('a');a.textContent='ذخیره '+k;a.href=data.files[v];a.download=k+(a.href.startsWith('data:image/png')?'.png':a.href.startsWith('data:image/jpeg')?'.jpg':'.pdf');d.append(a)}
}
q('main').append(d)
}
}catch{q('p').textContent='رمز یا فایل معتبر نیست. فایل را با مرورگر به‌روز باز کنید.'}}
</script></html>`
function encode(a:Uint8Array){
 let v=''
 for(let i=0;i<a.length;i+=16384)v+=String.fromCharCode(...a.subarray(i,i+16384))
 return btoa(v)
}
export function Backup({client}:{client:SupabaseClient}){
 const [msg,set]=useState(''),[busy,lock]=useState(false)
 return <details className="rounded-2xl border border-current/20 p-4"><summary className="cursor-pointer font-bold">پشتیبان رمزدار برای مشاهده آفلاین</summary>
 <p>اطلاعات درخواست‌ها و مدارک ذخیره‌شده در پناه. مدارک گوگل فقط با لینک ذخیره می‌شوند. شامل خود قراردادها نیست. رمز را جدا نگه دارید، بازیابی نمی‌شود.</p>
 <form onSubmit={async e=>{
 e.preventDefault();if(busy)return
 const form=e.currentTarget,fields=new FormData(form),pass=String(fields.get('password'))
 if(pass.length<12||pass!==fields.get('repeat'))return set('رمزها باید یکسان و حداقل ۱۲ کاراکتر باشند.')
 lock(true);set('دریافت پرونده‌ها…')
 try{
 const {data,error}=await client.rpc('panah_applications')
 if(error||!Array.isArray(data))throw Error()
 const records=data.map(({id,form,phase,approved,signed,rev,sent})=>({id,form,phase,approved,signed,rev,sent}))
 const files:Record<string,string>={}
 let size=0
 for(const r of records)for(const v of Object.values(r.form)){
 if(typeof v!=='string'||!v.startsWith('private:')||files[v])continue
 const f=await client.rpc('partner_file',{file_id:v.slice(8)})
 if(f.error||typeof f.data!=='string'||!/^data:(application\/pdf|image\/(png|jpeg));base64,/.test(f.data))throw Error()
 size+=f.data.length
 if(size>60000000)return set('حجم مدارک بیش از ظرفیت خروجی یک‌جا است. فایلی ذخیره نشد.')
 files[v]=f.data
 }
 set('رمزگذاری روی همین دستگاه…')
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),enc=new TextEncoder()
 const key=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey'])
 const aes=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},key,{name:'AES-GCM',length:256},false,['encrypt'])
 const date=new Date().toISOString()
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},aes,enc.encode(JSON.stringify({date,records,files})))
 const html=viewer.replace('SALT_VALUE',encode(salt)).replace('IV_VALUE',encode(iv)).replace('DATA_VALUE',encode(new Uint8Array(cipher)))
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));a.download='Panah-private-'+date.slice(0,10)+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 form.reset();set('دانلود شروع شد. فایل را در مرورگر باز کنید و با رمز خودتان بررسی کنید.')
 }catch{set('دریافت همه پرونده‌ها یا رمزگذاری ممکن نشد. خروجی ناقص ذخیره نشد.')}finally{lock(false)}
 }} className="grid gap-3 mt-4">
 <input required minLength={12} type="password" name="password" autoComplete="new-password" placeholder="رمز فایل، حداقل ۱۲ کاراکتر" className="p-3 rounded-xl text-slate-900 bg-white border"/>
 <input required type="password" name="repeat" autoComplete="new-password" placeholder="تکرار رمز" className="p-3 rounded-xl text-slate-900 bg-white border"/>
 <button disabled={busy} className="bg-blue-800 text-white rounded-xl p-3">دانلود بایگانی خصوصی</button><span role="status">{msg}</span></form></details>
}

function InviteChat({client,r}:{client:SupabaseClient,r:Candidate}){
 const number=contactNumber(String(r.form['واتساپ']||r.form['شماره موبایل']||''))
 const expired=Boolean(r.deadline&&Date.parse(r.deadline)<=Date.now())
 const [busy,lock]=useState(false),[msg,say]=useState('')
 if(!number)return null
 if(expired)return <p className="text-sm text-[var(--pnh-error)]">دعوت‌نامه منقضی شده؛ پیش از ارسال در واتساپ، «ارسال مجدد دعوت‌نامه» را بزنید.</p>
 async function open(){
  if(!confirm('لینک خصوصی همین قرارداد برای شماره +'+number+' در واتساپ آماده شود؟ ارسال نهایی با شماست.'))return
  lock(true)
  try{
   const {data,error}=await client.rpc('contract_whatsapp_invite',{candidate_id:r.id,expected_rev:r.rev})
   if(error||!data)throw Error()
   const draft='سلام، برای مطالعه و امضای قرارداد همکاری پناه از لینک خصوصی زیر استفاده کنید. لطفاً لینک را در اختیار دیگران قرار ندهید.\nhttps://contract.panahpsych.ir/?invite='+data
   await navigator.clipboard.writeText(draft)
   say('متن و لینک خصوصی کپی شد. در گفت‌وگوی متقاضی جای‌گذاری و ارسال کنید.')
  }catch{say('اعتبار دعوت‌نامه و دسترسی کپی را بررسی کنید.')}finally{lock(false)}
 }
 return <div><button type="button" disabled={busy} onClick={open} className="underline">آماده‌سازی قرارداد برای واتساپ</button>
 {msg&&<p role="status">{msg} {msg.includes('کپی شد')&&<a href={'https://wa.me/'+number} target="_blank" rel="noopener noreferrer" className="underline">باز کردن واتساپ</a>}</p>}</div>
}
