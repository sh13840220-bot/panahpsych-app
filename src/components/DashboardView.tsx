import React, { useState } from 'react';
import { 
  Video, 
  User,
  MapPin, 
  Clock, 
  Calendar, 
  Users, 
  ArrowLeft, 
  CheckCircle2, 
  FileText, 
  HeartHandshake,
  Sparkles,
  ChevronLeft
} from 'lucide-react';
import { Appointment, Client, TherapistProfile, NavTab } from '../types';
import { FinancialRevenueChart } from './FinancialRevenueChart';

interface DashboardViewProps {
  userName?: string;
  therapist: TherapistProfile;
  appointments: Appointment[];
  clients: Client[];
  onNavigateTab: (tab: NavTab) => void;
  onStartOnlineSession: (apt: Appointment) => void;
  onOpenNotesModal: (apt: Appointment) => void;
  onUpdateStatus: (aptId: string, newStatus: Appointment['status']) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  userName = 'روانشناس',
  therapist,
  appointments,
  clients,
  onNavigateTab,
  onStartOnlineSession,
  onOpenNotesModal
}) => {
  // Local scratchpad for quick therapist notes
  const [scratchpadText, setScratchpadText] = useState('');
  const [scratchpadSaved, setScratchpadSaved] = useState(false);

  // Today's appointments (for demo date 1403/05/20)
  const todayAppointments = appointments.filter(a => a.date === new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()));
  const nextAppointment = todayAppointments.find(a => a.status === 'confirmed' || a.status === 'pending') || appointments[0];

  const handleSaveScratchpad = () => {
    setScratchpadSaved(true);
    setTimeout(() => setScratchpadSaved(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* 1. Calm Greeting & Sanctuary Banner */}
      <section className="glass-panel rounded-3xl p-5 md:p-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-64 h-64 bg-[#A3B69A]/10 rounded-full blur-3xl -translate-x-20 -translate-y-20 pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm font-semibold text-[#D3DDD0]">
              <Sparkles className="w-3.5 h-3.5 text-[#A3B69A]" />
              <span>اتاق کار امن روانشناس</span>
            </div>
            <h1 className="text-2xl md:text-[28px] font-bold text-[#F8F5EF] tracking-tight">
              روز به‌خیر، {userName}
            </h1>
            <p className="text-sm text-[#D8D2C8] leading-7">
              امروز <strong className="text-[#F8F5EF] font-bold">{todayAppointments.length} جلسه درمانی</strong> در برنامه کاری شما ثبت شده است. فضای آنلاین پناه آماده میزبانی امن از مراجعین شماست.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigateTab('appointments')}
              className="min-h-11 px-5 rounded-xl bg-[#A3B69A] hover:bg-[#B8C7B0] text-[#47443E] text-sm font-bold shadow-sm transition-all flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A3B69A]"
            >
              <span>تقویم کامل نوبت‌ها</span>
              <ChevronLeft className="w-4 h-4 text-[#47443E]" />
            </button>
          </div>
        </div>
      </section>

      {/* 3. Next Consultation Highlight Section */}
      {nextAppointment && (
        <section className="glass-panel rounded-3xl p-5 md:p-6 border border-[#A3B69A]/40 relative overflow-hidden shadow-lg">
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/10">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#A3B69A] animate-pulse" />
              <h3 className="text-lg font-bold text-[#F8F5EF]">جلسه بعدی</h3>
            </div>
            <span className="text-sm px-3 py-1 rounded-full bg-[#B69472]/20 text-[#D3DDD0] font-medium border border-[#B69472]/30">
              {nextAppointment.type === 'online' ? 'جلسه تصویری آنلاین' : nextAppointment.type === 'phone' ? 'تلفنی' : nextAppointment.officeName || 'حضوری'}
            </span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Client Info */}
            <div className="flex items-start sm:items-center gap-4">
              {nextAppointment.clientAvatar ? (
                <img
                  src={nextAppointment.clientAvatar}
                  alt={nextAppointment.clientName}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-white/10 shadow-xs flex-shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-[#A3B69A]/20 border border-[#A3B69A]/30 flex items-center justify-center text-[#D3DDD0] flex-shrink-0">
                  <User className="w-8 h-8" />
                </div>
              )}
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-lg font-bold text-[#F8F5EF]">{nextAppointment.clientName}</h4>
                  <span className="text-sm text-[#D8D2C8] font-medium">
                    (جلسه {nextAppointment.sessionNumber || 1})
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-sm text-[#D8D2C8]">
                  <div className="flex items-center gap-1 font-semibold text-[#F8F5EF]">
                    <Clock className="w-3.5 h-3.5 text-[#D3DDD0]" />
                    <span>ساعت {nextAppointment.time}</span>
                  </div>
                  <span>•</span>
                  <div className="flex items-center gap-1 text-[#D8D2C8]">
                    <Calendar className="w-3.5 h-3.5 text-[#D3DDD0]" />
                    <span>امروز ({nextAppointment.date})</span>
                  </div>
                </div>

                {nextAppointment.clientNotes && (
                  <p className="text-sm text-[#D8D2C8] pt-1 leading-relaxed bg-white/5 px-3 py-1.5 rounded-xl border border-white/10">
                    <span className="font-semibold text-[#F8F5EF]">یادداشت مراجع:</span> {nextAppointment.clientNotes}
                  </p>
                )}
              </div>
            </div>

            {/* Actions for Next Session */}
            <div className="flex flex-wrap items-center gap-3 self-stretch lg:self-auto justify-end">
              <button
                onClick={() => onOpenNotesModal(nextAppointment)}
                className="min-h-11 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-[#F8F5EF] border border-white/10 text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer"
              >
                <FileText className="w-4 h-4 text-[#D3DDD0]" />
                <span>پرونده و یادداشت بالینی</span>
              </button>

              {nextAppointment.type === 'online' ? (
                <button
                  onClick={() => onStartOnlineSession(nextAppointment)}
                  className="min-h-11 px-5 rounded-xl bg-[#A3B69A] hover:bg-[#B8C7B0] text-[#47443E] text-sm font-bold shadow-sm transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                  <span>ورود به اتاق جلسه آنلاین</span>
                </button>
              ) : (
                <div className="px-4 py-2.5 rounded-2xl bg-[#B69472]/20 text-[#D3DDD0] text-sm font-semibold flex items-center gap-2 border border-[#B69472]/30">
                  <MapPin className="w-4 h-4 text-[#B69472]" />
                  <span>{nextAppointment.type === 'phone' ? 'جلسه تلفنی' : nextAppointment.officeName || 'آماده‌سازی مطب حضوری'}</span>
                </div>
              )}
            </div>
          </div>
        </section>
      )}


      {/* 2. Key Metrics - Quiet Japandi Stats Bar */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="glass-panel p-4 rounded-2xl flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#A3B69A]/15 border border-[#A3B69A]/20 flex items-center justify-center text-[#D3DDD0]">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xl font-bold text-[#F8F5EF]">{todayAppointments.length}</p>
            <p className="text-sm text-[#D8D2C8] mt-0.5">نوبت‌های امروز</p>
          </div>
        </div>

        <div className="glass-panel p-4 rounded-2xl flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#A3B69A]/15 border border-[#A3B69A]/20 flex items-center justify-center text-[#D3DDD0]">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xl font-bold text-[#F8F5EF]">{clients.length}</p>
            <p className="text-sm text-[#D8D2C8] mt-0.5">مراجعین فعال</p>
          </div>
        </div>

        <div className="glass-panel p-4 rounded-2xl flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#A3B69A]/15 border border-[#A3B69A]/20 flex items-center justify-center text-[#D3DDD0]">
            <Video className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xl font-bold text-[#F8F5EF]">
              {appointments.filter(a => a.type === 'online').length}
            </p>
            <p className="text-sm text-[#D8D2C8] mt-0.5">جلسات آنلاین این هفته</p>
          </div>
        </div>
      </section>

      {/* 5. Main Two Column Grid: Today's Appointments & Scratchpad */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 cols): Today's Appointments List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-lg font-bold text-[#F8F5EF]">برنامه جلسات امروز</h3>
            <button
              onClick={() => onNavigateTab('appointments')}
              className="text-xs text-[#A3B69A] hover:text-[#D3DDD0] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <span>مشاهده همه</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {todayAppointments.length === 0 ? (
              <div className="glass-panel rounded-2xl p-8 text-center space-y-3">
                <HeartHandshake className="w-10 h-10 text-[#A3B69A] mx-auto opacity-60" />
                <p className="text-sm font-semibold text-[#F8F5EF]">امروز هیچ نوبتی ثبت نشده است</p>
                <p className="text-sm text-[#D8D2C8]">می‌توانید ساعات کاری خود را از بخش تنظیمات ویرایش کنید.</p>
              </div>
            ) : (
              todayAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="glass-panel glass-panel-hover rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5">
                    {apt.clientAvatar ? (
                      <img
                        src={apt.clientAvatar}
                        alt={apt.clientName}
                        className="w-11 h-11 rounded-xl object-cover border border-white/10 shadow-2xs flex-shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-[#A3B69A]/20 border border-[#A3B69A]/30 flex items-center justify-center text-[#D3DDD0] flex-shrink-0">
                        <User className="w-6 h-6" />
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-[#F8F5EF]">{apt.clientName}</h4>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                          apt.type === 'online' 
                            ? 'bg-[#A3B69A]/20 text-[#D3DDD0] border border-[#A3B69A]/30' 
                            : 'bg-[#B69472]/20 text-[#D8D2C8] border border-[#B69472]/30'
                        }`}>
                          {apt.type === 'online' ? 'آنلاین' : apt.type === 'phone' ? 'تلفنی' : apt.officeName || 'حضوری'}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-sm text-[#D8D2C8] mt-1">
                        <div className="flex items-center gap-1 font-medium text-[#D8D2C8]">
                          <Clock className="w-3.5 h-3.5 text-[#D3DDD0]" />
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
                    <span className={`text-sm px-3 py-1 rounded-full font-medium ${
                      apt.status === 'confirmed'
                        ? 'bg-[#A3B69A]/20 text-[#D3DDD0] border border-[#A3B69A]/30'
                        : apt.status === 'completed'
                        ? 'bg-white/10 text-[#D8D2C8] border border-white/20'
                        : apt.status === 'pending'
                        ? 'bg-[#B69472]/20 text-[#D8D2C8] border border-[#B69472]/30'
                        : 'bg-[#B69472]/15 text-[#F8F5EF] border border-[#B69472]/20'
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
                        className="p-2 rounded-xl bg-[#A3B69A]/20 hover:bg-[#A3B69A] text-[#D3DDD0] hover:text-[#47443E] transition-all cursor-pointer"
                        title="ورود به جلسه تصویری"
                      >
                        <Video className="w-4 h-4" />
                      </button>
                    )}

                    <button
                      onClick={() => onOpenNotesModal(apt)}
                      className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-[#F8F5EF] border border-white/10 transition-all cursor-pointer"
                      title="یادداشت بالینی"
                    >
                      <FileText className="w-4 h-4 text-[#D3DDD0]" />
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
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#F8F5EF] flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#D3DDD0]" />
                <span>یادداشت فوری روانشناس</span>
              </h3>
              {scratchpadSaved && (
                <span className="text-[10px] text-[#A3B69A] flex items-center gap-1 font-semibold animate-fade-in">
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
              className="w-full p-3 rounded-2xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] placeholder:text-[#D8D2C8]/60 focus:border-[#A3B69A] focus:outline-none resize-none leading-relaxed"
            />

            <button
              onClick={handleSaveScratchpad}
              className="w-full py-2.5 rounded-full bg-[#A3B69A] hover:opacity-90 text-[#47443E] text-sm font-bold transition-all cursor-pointer"
            >
              ذخیره یادداشت
            </button>
          </div>
        </div>
      </div>

      <section aria-label="گزارش مالی">
        <FinancialRevenueChart appointments={appointments} therapist={therapist} />
      </section>
    </div>
  );
};

