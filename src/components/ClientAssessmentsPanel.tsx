import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Compass,
  Info,
  MessageSquareHeart,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { Badge } from '../ui';

export interface StoredAssessmentDetails {
  version: 2;
  testKey: string;
  testTitleFa?: string;
  headline: string;
  severityTone: 'normal' | 'mild' | 'moderate' | 'severe';
  severityLabel: string;
  executiveSummary: string;
  clinicalSummaryLine: string;
  readinessLevel?: 'routine_self_knowledge' | 'recommended_consultation' | 'priority_clinical_review';
  readinessLabel?: string;
  safetyAlert?: {
    level: 'urgent' | 'elevated';
    title: string;
    message: string;
  };
  validityNote?: {
    status: 'valid' | 'caution' | 'invalid';
    title: string;
    detail: string;
  };
  dimensions?: Array<{
    label: string;
    value: number;
    max: number;
    displayValue: string;
    levelLabel: string;
    tone: string;
  }>;
  radarAxes?: Array<{
    label: string;
    shortLabel?: string;
    value: number;
    max: number;
  }>;
  patternInsights?: Array<{
    title: string;
    badge?: string;
    tone?: string;
    body: string;
  }>;
  strengths?: string[];
  attentionAreas?: string[];
  suggestedSessionQuestions?: string[];
  instrumentCitation?: string;
  timeframeNote?: string;
}

export interface TherapistAssessmentRow {
  id: string;
  client_id: string;
  test_type: string;
  result: string;
  details: StoredAssessmentDetails | null;
  completed_at: string;
}

export function groupAssessmentsByClient(
  rows: ReadonlyArray<TherapistAssessmentRow>,
): Record<string, TherapistAssessmentRow[]> {
  const map: Record<string, TherapistAssessmentRow[]> = {};
  for (const row of rows) {
    if (!row?.client_id) continue;
    if (!map[row.client_id]) map[row.client_id] = [];
    map[row.client_id].push(row);
  }
  return map;
}

export function clientHasSafetyFlag(rows: ReadonlyArray<TherapistAssessmentRow> | undefined): boolean {
  if (!rows || rows.length === 0) return false;
  return rows.some((r) => Boolean(r.details?.safetyAlert));
}

function splitMetrics(raw: string): string[] {
  return (raw || '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);
}

function formatDateFa(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function toneColor(tone?: string): string {
  if (tone === 'error' || tone === 'severe') return 'var(--pnh-error)';
  if (tone === 'warning' || tone === 'moderate') return 'var(--pnh-warning)';
  if (tone === 'info' || tone === 'mild') return 'var(--pnh-info)';
  if (tone === 'success' || tone === 'normal') return 'var(--pnh-success)';
  return 'var(--pnh-primary)';
}

function mapBadgeTone(tone?: string): 'success' | 'info' | 'warning' | 'error' | 'neutral' {
  if (tone === 'error' || tone === 'severe') return 'error';
  if (tone === 'warning' || tone === 'moderate') return 'warning';
  if (tone === 'info' || tone === 'mild') return 'info';
  if (tone === 'success' || tone === 'normal') return 'success';
  return 'neutral';
}

const MiniRadarSvg: React.FC<{
  axes: Array<{ label: string; shortLabel?: string; value: number; max: number }>;
}> = ({ axes }) => {
  if (axes.length < 3) return null;
  const size = 250;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 74;
  const n = axes.length;
  const polar = (a: number, r: number) => ({
    x: cx + r * Math.cos(a),
    y: cy + r * Math.sin(a),
  });
  const angles = axes.map((_, i) => -Math.PI / 2 + (i * 2 * Math.PI) / n);
  const pts = axes.map((ax, i) => {
    const ratio = Math.max(0.06, Math.min(1, ax.max > 0 ? ax.value / ax.max : 0));
    return polar(angles[i], radius * ratio);
  });

  return (
    <div className="flex justify-center p-3 rounded-[var(--pnh-radius-md)] bg-[var(--pnh-surface)] border border-[var(--pnh-border)]">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full max-w-[240px] h-auto overflow-visible"
        role="img"
        aria-label="نمودار راداری ابعاد آزمون مراجع"
      >
        {[0.33, 0.66, 1].map((lvl) => (
          <polygon
            key={lvl}
            points={angles
              .map((a) => {
                const p = polar(a, radius * lvl);
                return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
              })
              .join(' ')}
            fill="none"
            stroke="var(--pnh-border)"
            strokeWidth="0.9"
          />
        ))}
        {angles.map((a, idx) => {
          const end = polar(a, radius);
          return (
            <line
              key={idx}
              x1={cx}
              y1={cy}
              x2={end.x}
              y2={end.y}
              stroke="var(--pnh-border)"
              strokeWidth="0.8"
              opacity="0.7"
            />
          );
        })}
        <polygon
          points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
          fill="var(--pnh-primary)"
          fillOpacity="0.24"
          stroke="var(--pnh-primary-strong)"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        {pts.map((p, idx) => (
          <circle
            key={idx}
            cx={p.x}
            cy={p.y}
            r="3.2"
            fill="var(--pnh-surface)"
            stroke="var(--pnh-primary-strong)"
            strokeWidth="1.8"
          />
        ))}
        {axes.map((ax, idx) => {
          const lp = polar(angles[idx], radius + 22);
          const pct = ax.max > 0 ? Math.round((ax.value / ax.max) * 100) : 0;
          const anchor = Math.abs(lp.x - cx) < 10 ? 'middle' : lp.x > cx ? 'start' : 'end';
          return (
            <g key={idx}>
              <text
                x={lp.x}
                y={lp.y - 2}
                textAnchor={anchor}
                fill="var(--pnh-text)"
                fontSize="10"
                fontWeight="700"
              >
                {ax.shortLabel || ax.label}
              </text>
              <text
                x={lp.x}
                y={lp.y + 10}
                textAnchor={anchor}
                fill="var(--pnh-text-muted)"
                fontSize="9.5"
                fontWeight="600"
              >
                {pct.toLocaleString('fa-IR')}٪
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export interface ClientAssessmentsPanelProps {
  assessments: ReadonlyArray<TherapistAssessmentRow>;
  loading?: boolean;
  error?: string;
}

export const ClientAssessmentsPanel: React.FC<ClientAssessmentsPanelProps> = ({
  assessments,
  loading = false,
  error = '',
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(
    assessments[0]?.id ?? null,
  );
  const [touched, setTouched] = useState(false);
  const activeExpandedId = touched
    ? expandedId
    : (expandedId ?? assessments[0]?.id ?? null);

  if (loading) {
    return (
      <p role="status" className="text-xs text-[var(--pnh-text-muted)] py-2">
        در حال دریافت کارنامه آزمون‌های مراجع…
      </p>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="p-3 rounded-[var(--pnh-radius-md)] bg-[var(--pnh-warning-bg)] border border-[var(--pnh-warning-border)] text-xs text-[var(--pnh-warning)]"
      >
        {error}
      </div>
    );
  }

  if (assessments.length === 0) {
    return (
      <div className="p-4 rounded-[var(--pnh-radius-md)] bg-[var(--pnh-surface-elevated)] border border-dashed border-[var(--pnh-border)] text-xs text-[var(--pnh-text-muted)] flex items-center gap-2.5">
        <ClipboardList className="w-4 h-4 shrink-0 text-[var(--pnh-primary-text)]" aria-hidden="true" />
        <span>این مراجع هنوز آزمون روان‌شناختی ثبت‌شده‌ای در پرونده خود ندارد.</span>
      </div>
    );
  }

  const flagged = assessments.filter((a) => Boolean(a.details?.safetyAlert));

  return (
    <div className="assessment-panel space-y-3 text-start">
      {flagged.length > 0 && (
        <div
          role="alert"
          className="p-3.5 rounded-[var(--pnh-radius-md)] bg-[var(--pnh-error-bg)] border border-[var(--pnh-error-border)] text-[var(--pnh-error)] flex items-start gap-2.5 text-xs leading-relaxed"
        >
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong className="block mb-0.5">
              نشانگر ایمنی بالینی در {flagged.length.toLocaleString('fa-IR')} آزمون این مراجع ثبت شده است
            </strong>
            <span>
              لطفاً پیش از آغاز جلسه، گویه‌های حساس ثبت‌شده در کارنامه زیر را بررسی فرمایید.
            </span>
          </div>
        </div>
      )}

      <div className="space-y-2.5">
        {assessments.map((row) => {
          const isOpen = activeExpandedId === row.id;
          const details = row.details && row.details.version === 2 ? row.details : null;
          const metrics = splitMetrics(row.result);

          return (
            <div
              key={row.id}
              className="rounded-[var(--pnh-radius-md)] bg-[var(--pnh-surface-elevated)] border border-[var(--pnh-border)] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => {
                  setTouched(true);
                  setExpandedId(isOpen ? null : row.id);
                }}
                aria-expanded={isOpen}
                className="assessment-card-toggle w-full p-3.5 flex flex-wrap items-center justify-between gap-2.5 text-start cursor-pointer"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-[10px] bg-[var(--pnh-surface-muted)] border border-[var(--pnh-border)] text-[var(--pnh-primary-text)] flex items-center justify-center shrink-0 mt-0.5">
                    <ClipboardList className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs sm:text-sm font-extrabold text-[var(--pnh-text)]">
                      {details?.testTitleFa || row.test_type}
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] text-[var(--pnh-text-muted)]">
                      <CalendarDays className="w-3 h-3" aria-hidden="true" />
                      <span>{formatDateFa(row.completed_at)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {details?.safetyAlert && (
                    <Badge tone="error">
                      <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                      <span>نشانگر ایمنی</span>
                    </Badge>
                  )}
                  {details?.severityLabel && (
                    <Badge tone={mapBadgeTone(details.severityTone)}>
                      {details.severityLabel}
                    </Badge>
                  )}
                  <ChevronDown
                    className={`w-4 h-4 text-[var(--pnh-text-muted)] transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </div>
              </button>

              {isOpen && (
                <div className="px-4 pb-4 pt-3 border-t border-[var(--pnh-divider)] space-y-4 text-xs sm:text-sm">
                  {details ? (
                    <>
                      {/* Safety alert inside the specific test */}
                      {details.safetyAlert && (
                        <div className="p-3 rounded-[var(--pnh-radius-sm)] bg-[var(--pnh-error-bg)] border border-[var(--pnh-error-border)] text-[var(--pnh-error)] space-y-1 text-xs">
                          <strong className="flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{details.safetyAlert.title}</span>
                          </strong>
                          <p className="m-0 opacity-95 leading-relaxed">
                            {details.safetyAlert.message}
                          </p>
                        </div>
                      )}

                      {/* Validity indicator if present */}
                      {details.validityNote && (
                        <div className="p-3 rounded-[var(--pnh-radius-sm)] bg-[var(--pnh-surface)] border border-[var(--pnh-border)] flex items-start gap-2 text-xs">
                          {details.validityNote.status === 'valid' ? (
                            <CheckCircle2 className="w-4 h-4 text-[var(--pnh-success)] shrink-0 mt-0.5" aria-hidden="true" />
                          ) : (
                            <Info className="w-4 h-4 text-[var(--pnh-warning)] shrink-0 mt-0.5" aria-hidden="true" />
                          )}
                          <div>
                            <strong className="block text-[var(--pnh-text)]">
                              {details.validityNote.title}
                            </strong>
                            <span className="text-[var(--pnh-text-muted)]">
                              {details.validityNote.detail}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Headline + Executive Summary */}
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <strong className="text-[var(--pnh-text)]">{details.headline}</strong>
                          {details.readinessLabel && (
                            <Badge
                              tone={
                                details.readinessLevel === 'priority_clinical_review'
                                  ? 'error'
                                  : details.readinessLevel === 'recommended_consultation'
                                    ? 'warning'
                                    : 'success'
                              }
                            >
                              {details.readinessLabel}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-[var(--pnh-text-muted)] leading-relaxed m-0">
                          {details.executiveSummary}
                        </p>
                      </div>

                      {/* Standardized clinical metrics strip */}
                      <div className="p-2.5 rounded-[var(--pnh-radius-sm)] bg-[var(--pnh-surface-muted)] border border-[var(--pnh-border)] flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                        <span className="font-bold text-[var(--pnh-text-muted)]">خلاصه روان‌سنجی:</span>
                        <code dir="ltr" className="font-semibold text-[var(--pnh-text)] break-words">
                          {details.clinicalSummaryLine}
                        </code>
                      </div>

                      {/* Radar + Dimension Profile Bars */}
                      {((details.radarAxes && details.radarAxes.length >= 3) ||
                        (details.dimensions && details.dimensions.length > 0)) && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
                          {details.radarAxes && details.radarAxes.length >= 3 && (
                            <MiniRadarSvg axes={details.radarAxes} />
                          )}

                          {details.dimensions && details.dimensions.length > 0 && (
                            <div className="p-3 rounded-[var(--pnh-radius-md)] bg-[var(--pnh-surface)] border border-[var(--pnh-border)] space-y-2.5">
                              {details.dimensions.map((d, idx) => {
                                const pct = Math.max(
                                  0,
                                  Math.min(100, d.max > 0 ? (d.value / d.max) * 100 : 0),
                                );
                                return (
                                  <div key={idx} className="space-y-1 text-xs">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-bold text-[var(--pnh-text)]">{d.label}</span>
                                      <span className="text-[11px] font-semibold text-[var(--pnh-text-muted)]">
                                        {d.displayValue} ({d.levelLabel})
                                      </span>
                                    </div>
                                    <div
                                      className="w-full h-2 rounded-full bg-[var(--pnh-surface-muted)] overflow-hidden"
                                      dir="ltr"
                                    >
                                      <div
                                        className="h-full rounded-full"
                                        style={{
                                          width: `${pct}%`,
                                          backgroundColor: toneColor(d.tone),
                                        }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Key Pattern Insights */}
                      {details.patternInsights && details.patternInsights.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="text-xs font-extrabold text-[var(--pnh-text)] flex items-center gap-1.5 m-0">
                            <Sparkles className="w-3.5 h-3.5 text-[var(--pnh-primary-text)]" aria-hidden="true" />
                            <span>الگوها و تعامل‌های کلیدی</span>
                          </h4>
                          <div className="space-y-2">
                            {details.patternInsights.map((ins, i) => (
                              <div
                                key={i}
                                className="p-3 rounded-[var(--pnh-radius-sm)] bg-[var(--pnh-surface)] border border-[var(--pnh-border)] space-y-1 text-xs"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <strong className="text-[var(--pnh-text)]">{ins.title}</strong>
                                  {ins.badge && (
                                    <Badge tone={mapBadgeTone(ins.tone)}>{ins.badge}</Badge>
                                  )}
                                </div>
                                <p className="text-[var(--pnh-text-muted)] leading-relaxed m-0">
                                  {ins.body}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Strengths & Attention Areas */}
                      {((details.strengths && details.strengths.length > 0) ||
                        (details.attentionAreas && details.attentionAreas.length > 0)) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                          {details.strengths && details.strengths.length > 0 && (
                            <div className="p-3 rounded-[var(--pnh-radius-sm)] bg-[var(--pnh-surface)] border border-[var(--pnh-border)] space-y-1.5">
                              <strong className="flex items-center gap-1.5 text-[var(--pnh-success)]">
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>نقاط قوت و عوامل محافظ</span>
                              </strong>
                              <ul className="m-0 pe-0 ps-4 space-y-1 text-[var(--pnh-text-muted)]">
                                {details.strengths.map((s, idx) => (
                                  <li key={idx}>{s}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {details.attentionAreas && details.attentionAreas.length > 0 && (
                            <div className="p-3 rounded-[var(--pnh-radius-sm)] bg-[var(--pnh-surface)] border border-[var(--pnh-border)] space-y-1.5">
                              <strong className="flex items-center gap-1.5 text-[var(--pnh-text)]">
                                <Compass className="w-3.5 h-3.5 text-[var(--pnh-accent-strong)]" aria-hidden="true" />
                                <span>محورهای نیازمند توجه</span>
                              </strong>
                              <ul className="m-0 pe-0 ps-4 space-y-1 text-[var(--pnh-text-muted)]">
                                {details.attentionAreas.map((a, idx) => (
                                  <li key={idx}>{a}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Client's Suggested Session Questions */}
                      {details.suggestedSessionQuestions &&
                        details.suggestedSessionQuestions.length > 0 && (
                          <div className="p-3 rounded-[var(--pnh-radius-sm)] bg-[var(--pnh-surface)] border border-[var(--pnh-border)] space-y-1.5 text-xs">
                            <strong className="flex items-center gap-1.5 text-[var(--pnh-primary-text)]">
                              <MessageSquareHeart className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>محورهای پیشنهادی برای گفت‌وگو در جلسه</span>
                            </strong>
                            <ul className="m-0 pe-0 ps-4 space-y-1 text-[var(--pnh-text-muted)]">
                              {details.suggestedSessionQuestions.map((q, idx) => (
                                <li key={idx}>{q}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                      {details.instrumentCitation && (
                        <div className="text-[11px] text-[var(--pnh-text-muted)]">
                          مبنای ابزار: {details.instrumentCitation}
                        </div>
                      )}
                    </>
                  ) : (
                    /* Graceful rendering for legacy rows saved before structured details v2 */
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold text-[var(--pnh-text-muted)]">
                        خلاصه نتیجه ثبت‌شده:
                      </span>
                      {metrics.length > 1 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {metrics.map((m, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-1 rounded-[var(--pnh-radius-sm)] bg-[var(--pnh-surface)] border border-[var(--pnh-border)] text-xs font-semibold text-[var(--pnh-text)]"
                            >
                              {m}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-[var(--pnh-text)] leading-relaxed m-0">
                          {row.result}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
