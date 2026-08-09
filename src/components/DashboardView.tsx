import React, { useState } from 'react';
import { 
  Video, 
  MapPin, 
  Clock, 
  Calendar, 
  Users, 
  Star, 
  ArrowLeft, 
  CheckCircle2, 
  FileText, 
  HeartHandshake,
  Sparkles,
  ChevronLeft
} from 'lucide-react';
import { Appointment, Client, Review, TherapistProfile, NavTab } from '../types';

interface DashboardViewProps {
  therapist: TherapistProfile;
  appointments: Appointment[];
  clients: Client[];
  reviews: Review[];
  onNavigateTab: (tab: NavTab) => void;
  onStartOnlineSession: (apt: Appointment) => void;
  onOpenNotesModal: (apt: Appointment) => void;
  onUpdateStatus: (aptId: string, newStatus: Appointment['status']) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  therapist,
  appointments,
  clients,
  reviews,
  onNavigateTab,
  onStartOnlineSession,
  onOpenNotesModal
}) => {
  // Local scratchpad for quick therapist notes
  const [scratchpadText, setScratchpadText] = useState(
    '• پیگیری تکالیف بازسازی شناختی مریم رضایی قبل از جلسه ۱۴:۳۰\n• ارسال لینک مقاله ذهن‌آگاهی پناه برای علی کاظمی'
  );
  const [scratchpadSaved, setScratchpadSaved] = useState(false);

  // Today's appointments (for demo date 1403/05/20)
  const todayAppointments = appointments.filter(a => a.date === '۱۴۰۳/۰۵/۲۰');
  const nextAppointment = todayAppointments.find(a => a.status === 'confirmed' || a.status === 'pending') || appointments[0];

  const handleSaveScratchpad = () => {
    setScratchpadSaved(true);
    setTimeout(() => setScratchpadSaved(false), 2000);
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* 1. Calm Greeting & Sanctuary Banner */}
      <section className="glass-panel rounded-[32px] p-6 md:p-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-64 h-64 bg-[#8FA89B]/10 rounded-full blur-3xl -translate-x-20 -translate-y-20 pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-[#8FA89B]">
              <Sparkles className="w-3.5 h-3.5 text-[#8FA89B]" />
              <span>اتاق کار امن روانشناس</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-[#ECECE6] tracking-tight">
              روز به‌خیر، {therapist.name}
            </h2>
            <p className="text-sm text-[#A2A59C] leading-relaxed">
              امروز <strong className="text-[#ECECE6] font-bold">{todayAppointments.length} جلسه درمانی</strong> در برنامه کاری شما ثبت شده است. فضای آنلاین پناه آماده میزبانی امن از مراجعین شماست.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigateTab('appointments')}
              className="px-6 py-2.5 rounded-full bg-[#8FA89B] hover:bg-[#738A7E] text-[#141513] text-xs font-bold shadow-md shadow-[#8FA89B]/15 transition-all flex items-center gap-2 cursor-pointer"
            >
              <span>تقویم کامل نوبت‌ها</span>
              <ChevronLeft className="w-4 h-4 text-[#141513]" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. Key Metrics - Quiet Japandi Stats Bar */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5 rounded-[28px] flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#8FA89B]/15 border border-[#8FA89B]/20 flex items-center justify-center text-[#8FA89B]">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#ECECE6]">{todayAppointments.length}</p>
            <p className="text-xs text-[#A2A59C] mt-0.5">نوبت‌های امروز</p>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-[28px] flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#8FA89B]/15 border border-[#8FA89B]/20 flex items-center justify-center text-[#8FA89B]">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#ECECE6]">{clients.length}</p>
            <p className="text-xs text-[#A2A59C] mt-0.5">مراجعین فعال</p>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-[28px] flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#8FA89B]/15 border border-[#8FA89B]/20 flex items-center justify-center text-[#8FA89B]">
            <Video className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#ECECE6]">
              {appointments.filter(a => a.type === 'online').length}
            </p>
            <p className="text-xs text-[#A2A59C] mt-0.5">جلسات آنلاین این هفته</p>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-[28px] flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Star className="w-6 h-6 fill-amber-400/20" />
          </div>
          <div>
            <div className="flex items-center gap-1">
              <span className="text-2xl font-bold text-[#ECECE6]">{therapist.rating}</span>
              <span className="text-xs text-[#A2A59C]">/ ۵</span>
            </div>
            <p className="text-xs text-[#A2A59C] mt-0.5">{therapist.reviewCount} نظر مراجعین</p>
          </div>
        </div>
      </section>

      {/* 3. Next Consultation Highlight Section */}
      {nextAppointment && (
        <section className="glass-panel rounded-[32px] p-6 md:p-8 border border-[#8FA89B]/30 relative overflow-hidden shadow-lg">
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/10">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#8FA89B] animate-pulse" />
              <h3 className="text-base font-bold text-[#ECECE6]">جلسه درمانی بعدی شما</h3>
            </div>
            <span className="text-xs px-3 py-1 rounded-full bg-[#8FA89B]/20 text-[#8FA89B] font-medium border border-[#8FA89B]/30">
              {nextAppointment.type === 'online' ? 'جلسه تصویری آنلاین' : 'مطب - مشاوره حضوری'}
            </span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Client Info */}
            <div className="flex items-start sm:items-center gap-4">
              <img
                src={nextAppointment.clientAvatar}
                alt={nextAppointment.clientName}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-white/10 shadow-xs flex-shrink-0"
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-lg font-bold text-[#ECECE6]">{nextAppointment.clientName}</h4>
                  <span className="text-xs text-[#A2A59C] font-medium">
                    (جلسه {nextAppointment.sessionNumber || 1})
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-[#A2A59C]">
                  <div className="flex items-center gap-1 font-semibold text-[#ECECE6]">
                    <Clock className="w-3.5 h-3.5 text-[#8FA89B]" />
                    <span>ساعت {nextAppointment.time}</span>
                  </div>
                  <span>•</span>
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#8FA89B]" />
                    <span>امروز ({nextAppointment.date})</span>
                  </div>
                </div>

                {nextAppointment.clientNotes && (
                  <p className="text-xs text-[#A2A59C] pt-1 leading-relaxed bg-white/5 px-3 py-1.5 rounded-xl border border-white/10">
                    <span className="font-semibold text-[#ECECE6]">یادداشت مراجع:</span> {nextAppointment.clientNotes}
                  </p>
                )}
              </div>
            </div>

            {/* Actions for Next Session */}
            <div className="flex flex-wrap items-center gap-3 self-stretch lg:self-auto justify-end">
              <button
                onClick={() => onOpenNotesModal(nextAppointment)}
                className="px-4 py-2.5 rounded-2xl bg-white/5 hover:bg-white/10 text-[#ECECE6] border border-white/10 text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer"
              >
                <FileText className="w-4 h-4 text-[#A2A59C]" />
                <span>پرونده و یادداشت بالینی</span>
              </button>

              {nextAppointment.type === 'online' ? (
                <button
                  onClick={() => onStartOnlineSession(nextAppointment)}
                  className="px-6 py-2.5 rounded-full bg-[#8FA89B] hover:bg-[#738A7E] text-[#141513] text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                  <span>ورود به اتاق جلسه آنلاین</span>
                </button>
              ) : (
                <div className="px-4 py-2.5 rounded-2xl bg-[#8FA89B]/15 text-[#8FA89B] text-xs font-semibold flex items-center gap-2 border border-[#8FA89B]/25">
                  <MapPin className="w-4 h-4 text-[#8FA89B]" />
                  <span>آماده‌سازی مطب حضوری</span>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 4. Main Two Column Grid: Today's Appointments & Scratchpad */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column (2 cols): Today's Appointments List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-lg font-bold text-[#ECECE6]">برنامه جلسات امروز</h3>
            <button
              onClick={() => onNavigateTab('appointments')}
              className="text-xs text-[#8FA89B] hover:text-[#738A7E] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <span>مشاهده همه</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {todayAppointments.length === 0 ? (
              <div className="glass-panel rounded-[28px] p-8 text-center space-y-3">
                <HeartHandshake className="w-10 h-10 text-[#8FA89B] mx-auto opacity-60" />
                <p className="text-sm font-semibold text-[#ECECE6]">امروز هیچ نوبتی ثبت نشده است</p>
                <p className="text-xs text-[#A2A59C]">می‌توانید ساعات کاری خود را از بخش تنظیمات ویرایش کنید.</p>
              </div>
            ) : (
              todayAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="glass-panel glass-panel-hover rounded-[28px] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5">
                    <img
                      src={apt.clientAvatar}
                      alt={apt.clientName}
                      className="w-12 h-12 rounded-2xl object-cover border border-white/10 shadow-2xs flex-shrink-0"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-[#ECECE6]">{apt.clientName}</h4>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                          apt.type === 'online' 
                            ? 'bg-[#8FA89B]/20 text-[#8FA89B] border border-[#8FA89B]/30' 
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}>
                          {apt.type === 'online' ? 'آنلاین' : 'حضوری'}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-[#A2A59C] mt-1">
                        <div className="flex items-center gap-1 font-medium text-[#ECECE6]">
                          <Clock className="w-3.5 h-3.5 text-[#8FA89B]" />
                          <span>ساعت {apt.time}</span>
                        </div>
                        <span>•</span>
                        <span>{apt.durationMinutes} دقیقه</span>
                      </div>
                    </div>
                  </div>

                  {/* Status & Quick Action Buttons */}
                  <div className="flex items-center gap-2 self-end sm:self-center">
                    {/* Status badge */}
                    <span className={`text-xs px-3 py-1 rounded-full font-medium ${
                      apt.status === 'confirmed'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : apt.status === 'completed'
                        ? 'bg-slate-500/20 text-slate-300 border border-slate-500/30'
                        : apt.status === 'pending'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    }`}>
                      {apt.status === 'confirmed' && 'تأیید شده'}
                      {apt.status === 'completed' && 'انجام شد'}
                      {apt.status === 'pending' && 'در انتظار'}
                      {apt.status === 'canceled' && 'لغو شد'}
                    </span>

                    {/* Action buttons */}
                    {apt.type === 'online' && (apt.status === 'confirmed' || apt.status === 'pending') && (
                      <button
                        onClick={() => onStartOnlineSession(apt)}
                        className="p-2 rounded-xl bg-[#8FA89B]/20 hover:bg-[#8FA89B] text-[#8FA89B] hover:text-[#141513] transition-all cursor-pointer"
                        title="ورود به جلسه تصویری"
                      >
                        <Video className="w-4 h-4" />
                      </button>
                    )}

                    <button
                      onClick={() => onOpenNotesModal(apt)}
                      className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-[#ECECE6] border border-white/10 transition-all cursor-pointer"
                      title="یادداشت بالینی"
                    >
                      <FileText className="w-4 h-4 text-[#A2A59C]" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column (1 col): Scratchpad & Recent Feedback */}
        <div className="space-y-6">
          {/* Clinical Scratchpad */}
          <div className="glass-panel rounded-[28px] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#ECECE6] flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#8FA89B]" />
                <span>یادداشت فوری روانشناس</span>
              </h3>
              {scratchpadSaved && (
                <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-semibold animate-fade-in">
                  <CheckCircle2 className="w-3 h-3" />
                  ذخیره شد
                </span>
              )}
            </div>

            <textarea
              value={scratchpadText}
              onChange={(e) => setScratchpadText(e.target.value)}
              rows={4}
              placeholder="یادداشت شخصی و محرمانه برای پیگیری‌های بعدی..."
              className="w-full p-3 rounded-2xl bg-[#141513]/70 border border-white/10 text-xs text-[#ECECE6] focus:border-[#8FA89B] focus:outline-none resize-none leading-relaxed"
            />

            <button
              onClick={handleSaveScratchpad}
              className="w-full py-2.5 rounded-full bg-[#8FA89B] hover:bg-[#738A7E] text-[#141513] text-xs font-bold transition-all cursor-pointer"
            >
              ذخیره یادداشت
            </button>
          </div>

          {/* Recent Reviews Snippet */}
          <div className="glass-panel rounded-[28px] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#ECECE6]">آخرین نظرات مراجعین</h3>
              <button
                onClick={() => onNavigateTab('reviews')}
                className="text-xs text-[#8FA89B] hover:text-[#738A7E] font-semibold cursor-pointer"
              >
                همه ({reviews.length})
              </button>
            </div>

            <div className="space-y-3">
              {reviews.slice(0, 2).map((rev) => (
                <div key={rev.id} className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#ECECE6]">{rev.clientDisplayName}</span>
                    <div className="flex items-center gap-1 text-amber-400 font-bold">
                      <Star className="w-3 h-3 fill-amber-400" />
                      <span>{rev.rating}</span>
                    </div>
                  </div>
                  <p className="text-[#A2A59C] line-clamp-2 leading-relaxed">{rev.comment}</p>
                  <span className="text-[10px] text-[#A2A59C]/70 block pt-1">{rev.date}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

