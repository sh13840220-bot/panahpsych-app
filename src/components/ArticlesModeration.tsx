import { useEffect, useState, type FormEvent } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { BadgeCheck, Ban, CheckCircle2, ExternalLink, RefreshCw, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import { Alert, Badge, Button, Field, Modal, Textarea } from '../ui';

interface ArticleRow {
  id: string; title: string; slug: string | null; status: string; is_live: boolean;
  ai_score: number | null; ai_decision: string | null; word_count: number; views: number; likes: number;
  submitted_at: string | null; updated_at: string; published_at: string | null;
  author: { id: string; name: string; email: string | null; slug: string; verified: boolean; trusted: boolean; banned: boolean };
}
interface ArticleDetail {
  id: string; slug: string | null; status: string; is_live: boolean;
  title: string; excerpt: string; body: string; word_count: number;
  cover_url: string | null; cover_alt: string; category_name: string | null; tags: string[];
  refs: { title: string; authors?: string; year?: string; doi?: string; url?: string }[];
  seo_title: string; meta_description: string; focus_keyword: string;
  ai_review: {
    model?: string; reviewed_at?: string; crisis_resources_needed?: boolean; summary_fa?: string; suggestions_fa?: string[]; scores?: Record<string, number>;
    flags?: { category: string; severity: string; explanation_fa: string; excerpt?: string }[];
  } | null;
  ai_score: number | null; ai_decision: string | null; editor_note: string;
  author: { id: string; name: string; slug: string; bio: string; credentials: string; trusted: boolean; banned: boolean; verified: boolean; email: string | null; published_count: number } | null;
}
interface CommentRow {
  id: string; body: string; status: string; created_at: string;
  article_title: string | null; article_slug: string | null;
  author_name: string; author_email: string | null;
  ai_flags?: { reasons_fa?: string[]; self_harm_risk?: boolean } | null;
}

const STATUS: Record<string, string> = {
  queue: 'صف بررسی', submitted: 'در انتظار گزارش جدید', in_review: 'منتظر تأیید شما',
  live: 'منتشرشده در سایت', changes_requested: 'نیازمند اصلاح', rejected: 'رد شده', draft: 'پیش‌نویس',
};
const SCORE_LABEL: Record<string, string> = {
  scientific_accuracy: 'دقت علمی', evidence_and_references: 'منابع علمی', clinical_safety: 'ایمنی بالینی',
  ethics_privacy: 'اخلاق و حریم خصوصی', originality: 'اصالت', readability: 'خوانایی', seo: 'سئو',
};
const num = (v: unknown) => Number(v || 0).toLocaleString('fa-IR');
const date = (v?: string | null) => v ? new Date(v).toLocaleString('fa-IR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Tehran' }) : '';

export function ArticlesModeration({ client, initialState = 'queue', rev }: { client: SupabaseClient; initialState?: string; rev: number }) {
  const [subTab, setSubTab] = useState<'articles' | 'comments'>('articles');
  const [filter, setFilter] = useState(initialState || 'queue');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<{ counts: Record<string, number>; count: number; rows: ArticleRow[] } | null>(null);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [commentState, setCommentState] = useState('pending');
  const [detail, setDetail] = useState<ArticleDetail | null>(null);
  const [note, setNote] = useState('');
  const [authorReason, setAuthorReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    const t = setTimeout(async () => {
      try {
        if (subTab === 'articles') {
          const res = await client.rpc('panah_articles', { p_state: filter, p_term: term, p_page: page });
          if (res.error || !res.data) throw Error();
          if (active) setData(res.data);
        } else {
          const res = await client.rpc('panah_article_comments', { p_state: commentState, p_page: page });
          if (res.error || !res.data) throw Error();
          if (active) setComments(res.data.rows || []);
        }
      } catch {
        if (active) setErr('دریافت فهرست مقالات ممکن نشد.');
      }
    }, term ? 250 : 0);
    return () => { active = false; clearTimeout(t); };
  }, [client, subTab, filter, term, page, commentState, rev, tick]);

  async function openArticle(id: string) {
    setBusy(true); setErr(''); setNote(''); setAuthorReason('');
    try {
      const res = await client.rpc('panah_article', { p_id: id });
      if (res.error || !res.data) throw Error();
      setDetail(res.data);
      setNote(res.data.editor_note || '');
    } catch { setErr('دریافت جزئیات مقاله ممکن نشد.'); }
    finally { setBusy(false); }
  }

  async function decide(action: 'publish' | 'changes' | 'reject' | 'unpublish' | 'rereview') {
    if (!detail || busy) return;
    if (['changes', 'reject', 'unpublish'].includes(action) && note.trim().length < 5) {
      setErr('برای درخواست اصلاح، رد یا لغو انتشار، یادداشت توضیحی (حداقل ۵ نویسه) الزامی است.');
      return;
    }
    setBusy(true); setErr(''); setMsg('');
    try {
      if (action !== 'rereview' || detail.status === 'in_review') {
        const res = await client.rpc('panah_article_decide', { p_id: detail.id, p_action: action, p_note: note });
        if (res.error) throw Error();
      }
      if (action === 'rereview') {
        const result = await client.functions.invoke('article-review', { body: { mode: 'article', id: detail.id } }).catch(() => null);
        const refreshed = await client.rpc('panah_article', { p_id: detail.id });
        if (refreshed.error || !refreshed.data) {
          setDetail(null);
          setErr('وضعیت جدید دریافت نشد. مقاله را دوباره باز کنید.');
        } else {
          setDetail(refreshed.data);
          if (refreshed.data.status === 'submitted' || result?.data?.outcome === 'manual') {
            setErr('گزارش جدیدی ثبت نشد. می‌توانید دستی تصمیم بگیرید یا بعداً دوباره تلاش کنید.');
          }
        }
        setTick((x) => x + 1);
        return;
      }
      setDetail(null);
      setMsg('تصمیم تحریریه ثبت شد.');
      setTick((x) => x + 1);
    } catch { setErr('ثبت تصمیم انجام نشد. وضعیت مقاله را بررسی کنید.'); }
    finally { setBusy(false); }
  }

  async function updateAuthor(e: FormEvent, trusted: boolean | null, banned: boolean | null) {
    e.preventDefault();
    if (!detail?.author || busy) return;
    if (authorReason.trim().length < 3) { setErr('دلیل تغییر وضعیت نویسنده (حداقل ۳ نویسه) الزامی است.'); return; }
    setBusy(true); setErr('');
    try {
      const res = await client.rpc('panah_article_author', {
        p_user: detail.author.id, p_trusted: trusted, p_banned: banned, p_reason: authorReason.trim(),
      });
      if (res.error) throw Error();
      setAuthorReason('');
      await openArticle(detail.id);
      setTick((x) => x + 1);
      setMsg('وضعیت نویسنده به‌روزرسانی شد.');
    } catch { setErr('تغییر وضعیت نویسنده انجام نشد.'); }
    finally { setBusy(false); }
  }

  async function decideComment(id: string, action: 'approve' | 'reject' | 'delete') {
    if (busy) return;
    setBusy(true); setErr('');
    try {
      const res = await client.rpc('panah_article_comment_decide', { p_id: id, p_action: action });
      if (res.error) throw Error();
      setTick((x) => x + 1);
    } catch { setErr('ثبت وضعیت نظر انجام نشد.'); }
    finally { setBusy(false); }
  }

  const counts = data?.counts || {};

  return (
    <div>
      <div className="ops-tools">
        <button aria-current={subTab === 'articles' ? 'page' : undefined} onClick={() => { setSubTab('articles'); setPage(0); }}>
          مقالات ({num((counts.submitted || 0) + (counts.in_review || 0))} در صف)
        </button>
        <button aria-current={subTab === 'comments' ? 'page' : undefined} onClick={() => { setSubTab('comments'); setPage(0); }}>
          نظرات مقالات ({num(counts.pending_comments || 0)} در انتظار)
        </button>
      </div>

      {msg && <p role="status">{msg}</p>}
      {err && !detail && <Alert tone="error">{err}</Alert>}

      {subTab === 'articles' ? (
        <>
          <div className="ops-tools">
            <input type="search" placeholder="جست‌وجوی عنوان، نویسنده یا نامک…" value={term} onChange={(e) => { setTerm(e.target.value); setPage(0); }} />
            <select aria-label="فیلتر وضعیت مقالات" value={filter} onChange={(e) => { setFilter(e.target.value); setPage(0); }}>
              <option value="queue">صف بررسی ({num((counts.submitted || 0) + (counts.in_review || 0))})</option>
              <option value="">همه مقالات</option>
              <option value="live">منتشرشده ({num(counts.live)})</option>
              <option value="changes_requested">نیازمند اصلاح ({num(counts.changes_requested)})</option>
              <option value="rejected">رد شده ({num(counts.rejected)})</option>
              <option value="draft">پیش‌نویس ({num(counts.draft)})</option>
            </select>
          </div>

          {!data ? <p role="status">در حال دریافت…</p> : (
            <>
              <p>{num(data.count)} مقاله</p>
              {data.rows.map((r) => (
                <article key={r.id}>
                  <div>
                    <strong>{r.title || 'بدون عنوان'}</strong>
                    <p>
                      {r.author.name || 'نویسنده'}
                      {r.author.verified ? ' · متخصص تأییدشده' : ''}
                      {r.author.trusted ? ' · نویسنده معتمد' : ''}
                      {r.author.banned ? ' · مسدود' : ''}
                      {r.author.email ? ` · ${r.author.email}` : ''}
                    </p>
                    <small>{date(r.submitted_at || r.updated_at)} · {num(r.word_count)} کلمه{r.is_live ? ` · ${num(r.views)} بازدید` : ''}</small>
                  </div>
                  <div>
                    <span className="ops-tag">{STATUS[r.status] || r.status}</span>
                    {r.ai_score !== null && <p>امتیاز هوش مصنوعی: {num(r.ai_score)} از ۱۰۰ ({r.ai_decision === 'pass' ? 'تأیید' : r.ai_decision === 'reject' ? 'رد' : 'بررسی انسانی'})</p>}
                  </div>
                  <div className="ops-actions">
                    <button disabled={busy} onClick={() => void openArticle(r.id)}>بررسی کامل و تصمیم‌گیری</button>
                    {r.is_live && r.slug && (
                      <a href={`https://panahpsych.ir/articles/${encodeURIComponent(r.slug)}`} target="_blank" rel="noopener noreferrer">
                        <ExternalLink size={14} /> مشاهده در سایت
                      </a>
                    )}
                  </div>
                </article>
              ))}
              {!data.rows.length && <p>مقاله‌ای در این وضعیت وجود ندارد.</p>}
              {data.count > 30 && (
                <div className="ops-tools">
                  <button disabled={!page} onClick={() => setPage(page - 1)}>قبلی</button>
                  {num(page + 1)} از {num(Math.ceil(data.count / 30))}
                  <button disabled={(page + 1) * 30 >= data.count} onClick={() => setPage(page + 1)}>بعدی</button>
                </div>
              )}
            </>
          )}
        </>
      ) : (
        <>
          <div className="ops-tools">
            <select aria-label="وضعیت نظرات" value={commentState} onChange={(e) => { setCommentState(e.target.value); setPage(0); }}>
              <option value="pending">در انتظار بررسی</option>
              <option value="approved">تأییدشده</option>
              <option value="rejected">ردشده</option>
              <option value="">همه</option>
            </select>
          </div>
          {comments.map((c) => (
            <article key={c.id}>
              <div>
                <strong>{c.author_name}{c.author_email ? ` (${c.author_email})` : ''}</strong>
                <p style={{ whiteSpace: 'pre-wrap' }}>{c.body}</p>
                {c.ai_flags?.self_harm_risk && <p style={{ color: 'var(--pnh-error)' }}>هشدار هوش مصنوعی: احتمال خطر خودآسیبی در متن نظر</p>}
                {!!c.ai_flags?.reasons_fa?.length && <small>یادداشت هوشمند: {c.ai_flags.reasons_fa.join(' · ')}</small>}
                <small>{date(c.created_at)} · مقاله: {c.article_title || c.article_slug}</small>
              </div>
              <div><span className="ops-tag">{c.status === 'approved' ? 'تأییدشده' : c.status === 'rejected' ? 'ردشده' : 'در انتظار'}</span></div>
              <div className="ops-actions">
                {c.status !== 'approved' && <button disabled={busy} onClick={() => void decideComment(c.id, 'approve')}><CheckCircle2 size={15} /> تأیید نظر</button>}
                {c.status !== 'rejected' && <button disabled={busy} onClick={() => void decideComment(c.id, 'reject')}><Ban size={15} /> رد نظر</button>}
                <button disabled={busy} onClick={() => void decideComment(c.id, 'delete')}><Trash2 size={15} /> حذف</button>
              </div>
            </article>
          ))}
          {!comments.length && <p>نظری در این بخش وجود ندارد.</p>}
        </>
      )}

      <Modal
        open={Boolean(detail)}
        onClose={() => { if (!busy) { setDetail(null); setErr(''); } }}
        title={detail?.title || 'بررسی مقاله'}
        description={detail ? `${detail.category_name || 'بدون دسته'} · ${num(detail.word_count)} کلمه` : ''}
        closeLabel="بستن"
        size="lg"
      >
        {detail && (
          <div className="space-y-4 max-h-[75vh] overflow-y-auto pe-1">
            {err && <Alert tone="error">{err}</Alert>}

            {detail.author && (
              <div className="p-3.5 rounded-[var(--pnh-radius-md)] border border-[var(--pnh-border)] bg-[var(--pnh-surface-elevated)] space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <strong>{detail.author.name}</strong>
                  {detail.author.verified && <Badge tone="success"><BadgeCheck className="w-3.5 h-3.5" /> متخصص تأییدشده</Badge>}
                  {detail.author.trusted && <Badge tone="primary"><ShieldCheck className="w-3.5 h-3.5" /> انتشار خودکار (معتمد)</Badge>}
                  {detail.author.banned && <Badge tone="error">مسدود</Badge>}
                  <span className="text-xs text-[var(--pnh-text-muted)] ms-auto">{num(detail.author.published_count)} مقاله منتشرشده</span>
                </div>
                {detail.author.credentials && <p className="text-xs text-[var(--pnh-text-muted)]">{detail.author.credentials}</p>}
                <form className="flex flex-wrap items-center gap-2 pt-1" onSubmit={(e) => e.preventDefault()}>
                  <input
                    type="text"
                    placeholder="دلیل تغییر وضعیت نویسنده…"
                    value={authorReason}
                    onChange={(e) => setAuthorReason(e.target.value)}
                    className="flex-1 min-w-[180px] text-xs px-3 py-1.5 rounded-[var(--pnh-radius-sm)] border border-[var(--pnh-border)] bg-[var(--pnh-surface)]"
                  />
                  <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={(e) => void updateAuthor(e, !detail.author!.trusted, null)}>
                    {detail.author.trusted ? 'لغو انتشار خودکار' : 'اعطای نشان نویسنده معتمد'}
                  </Button>
                  <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={(e) => void updateAuthor(e, null, !detail.author!.banned)}>
                    {detail.author.banned ? 'رفع مسدودیت' : 'مسدود کردن نویسنده'}
                  </Button>
                </form>
              </div>
            )}

            <div className="p-3.5 rounded-[var(--pnh-radius-md)] border border-[var(--pnh-border)] bg-[var(--pnh-surface)] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-sm flex items-center gap-1.5"><Sparkles className="w-4 h-4" /> گزارش نظارت هوشمند (Gemini)</strong>
                {detail.ai_score !== null && <Badge tone={detail.ai_decision === 'pass' ? 'success' : detail.ai_decision === 'reject' ? 'error' : 'warning'}>امتیاز {num(detail.ai_score)} / ۱۰۰</Badge>}
              </div>
              {detail.ai_review ? (
                <>
                  {detail.status === 'submitted' && <Alert tone="warning">این گزارش مربوط به بررسی قبلی است.</Alert>}
                  <small>{detail.ai_review.model} {detail.ai_review.reviewed_at && date(detail.ai_review.reviewed_at)}</small>
                  {detail.ai_review.crisis_resources_needed && <Alert tone="warning">نیاز به درج منابع کمک در بحران را بررسی کنید.</Alert>}
                  {!!detail.ai_review.suggestions_fa?.length && <ul className="list-disc ps-5 text-sm">{detail.ai_review.suggestions_fa.map((tip, i) => <li key={i}>{tip}</li>)}</ul>}
                  <p className="text-sm leading-relaxed">{detail.ai_review.summary_fa}</p>
                  {detail.ai_review.scores && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      {Object.entries(detail.ai_review.scores).map(([k, v]) => (
                        <div key={k} className="p-2 rounded bg-[var(--pnh-surface-muted)]">{SCORE_LABEL[k] || k}: <b>{num(v)}</b></div>
                      ))}
                    </div>
                  )}
                  {!!detail.ai_review.flags?.length && (
                    <ul className="space-y-1.5 text-xs">
                      {detail.ai_review.flags.map((f, i) => (
                        <li key={i}>
                          <Badge tone={f.severity === 'high' ? 'error' : f.severity === 'medium' ? 'warning' : 'neutral'}>{f.category}</Badge>{' '}
                          {f.explanation_fa}
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <p className="text-xs text-[var(--pnh-text-muted)]">هنوز گزارشی ثبت نشده. بررسی دستی هم امکان‌پذیر است.</p>
              )}
              {['submitted', 'in_review'].includes(detail.status) && (
                <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => void decide('rereview')}>
                  <RefreshCw className="w-3.5 h-3.5" /> اجرای مجدد بررسی هوشمند
                </Button>
              )}
            </div>

            {detail.author?.trusted && ['submitted', 'in_review'].includes(detail.status) && <p>داوری مجدد برای نویسنده معتمد ممکن است به انتشار خودکار مقاله منجر شود.</p>}
            {detail.cover_url && <img src={detail.cover_url} alt={detail.cover_alt} className="w-full max-h-56 object-cover rounded-[var(--pnh-radius-md)]" />}
            <div className="space-y-2">
              <p className="text-sm font-semibold">{detail.excerpt}</p>
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed p-3.5 rounded-[var(--pnh-radius-md)] bg-[var(--pnh-surface-elevated)] border border-[var(--pnh-border)] max-h-72 overflow-y-auto">{detail.body}</pre>
            </div>

            {!!detail.refs?.length && (
              <div className="text-xs space-y-1">
                <strong>منابع علمی ({num(detail.refs.length)}):</strong>
                <ol className="list-decimal ps-5 space-y-1" dir="auto">
                  {detail.refs.map((r, i) => (
                    <li key={i}>{[r.authors, r.year, r.title, r.doi && `DOI:${r.doi}`].filter(Boolean).join(' — ')} {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="underline">لینک</a>}</li>
                  ))}
                </ol>
              </div>
            )}

            <Field label="یادداشت تحریریه برای نویسنده (در صورت درخواست اصلاح، رد یا لغو انتشار الزامی است)" htmlFor="ops-article-note">
              <Textarea id="ops-article-note" rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} disabled={busy} />
            </Field>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[var(--pnh-divider)]">
              {['submitted', 'in_review'].includes(detail.status) && (
                <>
                  <Button type="button" variant="primary" loading={busy} onClick={() => void decide('publish')}>تأیید و انتشار مقاله</Button>
                  <Button type="button" variant="secondary" disabled={busy} onClick={() => void decide('changes')}>درخواست اصلاح از نویسنده</Button>
                  <Button type="button" variant="ghost" disabled={busy} onClick={() => void decide('reject')}>رد مقاله</Button>
                </>
              )}
              {detail.is_live && (
                <Button type="button" variant="secondary" disabled={busy} onClick={() => void decide('unpublish')}>لغو انتشار از سایت</Button>
              )}
              <Button type="button" variant="ghost" disabled={busy} onClick={() => setDetail(null)}>بستن</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
