import React, { useState } from 'react';
import { 
  Calendar as CalendarIcon, 
  ListFilter, 
  Clock, 
  Video, 
  Search, 
  FileText, 
  Plus, 
  CalendarDays
} from 'lucide-react';
import { Appointment, SessionType, AppointmentStatus } from '../types';

interface AppointmentsViewProps {
  appointments: Appointment[];
  onStartOnlineSession: (apt: Appointment) => void;
  onOpenNotesModal: (apt: Appointment) => void;
  onUpdateStatus: (aptId: string, newStatus: AppointmentStatus) => void;
  onOpenNewAppointmentModal: () => void;
  searchQuery?: string;
}

export const AppointmentsView: React.FC<AppointmentsViewProps> = ({
  appointments,
  onStartOnlineSession,
  onOpenNotesModal,
  onUpdateStatus,
  onOpenNewAppointmentModal,
  searchQuery = ''
}) => {
  const [filterType, setFilterType] = useState<'all' | SessionType>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | AppointmentStatus>('all');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [localSearch, setLocalSearch] = useState(searchQuery);

  // Filter logic
  const filteredAppointments = appointments.filter((apt) => {
    const matchesSearch = apt.clientName.toLowerCase().includes(localSearch.toLowerCase());
    const matchesType = filterType === 'all' || apt.type === filterType;
    const matchesStatus = filterStatus === 'all' || apt.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  // Calendar grouping by date
  const groupedByDate: { [date: string]: Appointment[] } = {};
  filteredAppointments.forEach((apt) => {
    if (!groupedByDate[apt.date]) {
      groupedByDate[apt.date] = [];
    }
    groupedByDate[apt.date].push(apt);
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Bar: Controls & Filters */}
      <div className="glass-panel rounded-3xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Search box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#A2A59C] absolute right-3.5 top-3 pointer-events-none" />
            <input
              type="text"
              placeholder="جستجو بر اساس نام مراجع..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              className="w-full pr-10 pl-4 py-2.5 text-xs rounded-2xl bg-[#141513]/70 border border-white/10 text-[#ECECE6] focus:border-[#8FA89B] focus:outline-none transition-all placeholder:text-[#A2A59C]/60"
            />
          </div>

          {/* View Toggle & New Appointment */}
          <div className="flex items-center gap-3">
            <div className="flex items-center p-1 rounded-2xl bg-white/5 border border-white/10">
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'list' ? 'bg-[#8FA89B] text-[#141513] font-bold shadow-xs' : 'text-[#A2A59C] hover:text-[#ECECE6]'
                }`}
              >
                <ListFilter className="w-3.5 h-3.5" />
                <span>نمایش لیستی</span>
              </button>
              <button
                onClick={() => setViewMode('calendar')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'calendar' ? 'bg-[#8FA89B] text-[#141513] font-bold shadow-xs' : 'text-[#A2A59C] hover:text-[#ECECE6]'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>تقویم هفتگی</span>
              </button>
            </div>

            <button
              onClick={onOpenNewAppointmentModal}
              className="px-5 py-2.5 rounded-full bg-[#8FA89B] hover:bg-[#738A7E] text-[#141513] text-xs font-bold shadow-md shadow-[#8FA89B]/15 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن نوبت دستی</span>
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10 text-xs">
          {/* Status filters */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[#A2A59C] font-medium ml-2">وضعیت:</span>
            {[
              { id: 'all', label: 'همه' },
              { id: 'confirmed', label: 'تأیید شده' },
              { id: 'pending', label: 'در انتظار' },
              { id: 'completed', label: 'انجام شده' },
              { id: 'canceled', label: 'لغو شده' },
            ].map((st) => (
              <button
                key={st.id}
                onClick={() => setFilterStatus(st.id as any)}
                className={`px-3 py-1 rounded-full border transition-all cursor-pointer ${
                  filterStatus === st.id
                    ? 'bg-[#8FA89B] text-[#141513] border-[#8FA89B] font-bold'
                    : 'bg-white/5 text-[#A2A59C] border-white/10 hover:bg-white/10 hover:text-[#ECECE6]'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Session type filters */}
          <div className="flex items-center gap-1.5">
            <span className="text-[#A2A59C] font-medium ml-2">نوع جلسه:</span>
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1 rounded-full border transition-all cursor-pointer ${
                filterType === 'all'
                  ? 'bg-[#8FA89B]/20 text-[#8FA89B] border-[#8FA89B] font-bold'
                  : 'bg-white/5 text-[#A2A59C] border-white/10'
              }`}
            >
              همه
            </button>
            <button
              onClick={() => setFilterType('online')}
              className={`px-3 py-1 rounded-full border transition-all cursor-pointer ${
                filterType === 'online'
                  ? 'bg-[#8FA89B]/20 text-[#8FA89B] border-[#8FA89B] font-bold'
                  : 'bg-white/5 text-[#A2A59C] border-white/10'
              }`}
            >
              آنلاین
            </button>
            <button
              onClick={() => setFilterType('in_person')}
              className={`px-3 py-1 rounded-full border transition-all cursor-pointer ${
                filterType === 'in_person'
                  ? 'bg-[#8FA89B]/20 text-[#8FA89B] border-[#8FA89B] font-bold'
                  : 'bg-white/5 text-[#A2A59C] border-white/10'
              }`}
            >
              حضوری
            </button>
          </div>
        </div>
      </div>

      {/* Appointments Render Mode */}
      {filteredAppointments.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center max-w-md mx-auto space-y-3">
          <CalendarIcon className="w-12 h-12 text-[#8FA89B] mx-auto opacity-60" />
          <h3 className="text-base font-bold text-[#ECECE6]">نوبتی یافت نشد</h3>
          <p className="text-xs text-[#A2A59C] leading-relaxed">
            هیچ نوبتی با فیلترهای انتخاب شده مطابقت ندارد. می‌توانید فیلتر را تغییر داده یا نوبت جدیدی تعریف کنید.
          </p>
        </div>
      ) : viewMode === 'list' ? (
        /* List View */
        <div className="space-y-3">
          {filteredAppointments.map((apt) => (
            <div
              key={apt.id}
              className="glass-panel glass-panel-hover rounded-[28px] p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-5"
            >
              {/* Left: Avatar & Main info */}
              <div className="flex items-start gap-4">
                <img
                  src={apt.clientAvatar}
                  alt={apt.clientName}
                  className="w-14 h-14 rounded-2xl object-cover border border-white/10 shadow-2xs flex-shrink-0"
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <h4 className="text-base font-bold text-[#ECECE6]">{apt.clientName}</h4>
                    <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold ${
                      apt.type === 'online'
                        ? 'bg-[#8FA89B]/20 text-[#8FA89B] border border-[#8FA89B]/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}>
                      {apt.type === 'online' ? 'مشاوره تصویری آنلاین' : 'حضوری مطب'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#A2A59C]">
                    <div className="flex items-center gap-1 font-semibold text-[#ECECE6]">
                      <CalendarIcon className="w-3.5 h-3.5 text-[#8FA89B]" />
                      <span>{apt.date}</span>
                    </div>
                    <span>•</span>
                    <div className="flex items-center gap-1 font-semibold text-[#ECECE6]">
                      <Clock className="w-3.5 h-3.5 text-[#8FA89B]" />
                      <span>ساعت {apt.time} ({apt.durationMinutes} دقیقه)</span>
                    </div>
                    {apt.sessionNumber && (
                      <>
                        <span>•</span>
                        <span>جلسه {apt.sessionNumber}</span>
                      </>
                    )}
                  </div>

                  {apt.clientNotes && (
                    <p className="text-xs text-[#A2A59C] pt-1">
                      <span className="font-semibold text-[#ECECE6]">توضیحات مراجع:</span> {apt.clientNotes}
                    </p>
                  )}
                </div>
              </div>

              {/* Right: Actions & Status dropdown */}
              <div className="flex flex-wrap items-center gap-3 self-end md:self-center">
                {/* Status selector */}
                <select
                  value={apt.status}
                  onChange={(e) => onUpdateStatus(apt.id, e.target.value as AppointmentStatus)}
                  className={`text-xs px-3 py-2 rounded-2xl font-semibold border focus:outline-none transition-all cursor-pointer bg-[#141513] text-[#ECECE6] ${
                    apt.status === 'confirmed'
                      ? 'border-emerald-500/40 text-emerald-300'
                      : apt.status === 'completed'
                      ? 'border-slate-500/40 text-slate-300'
                      : apt.status === 'pending'
                      ? 'border-amber-500/40 text-amber-300'
                      : 'border-rose-500/40 text-rose-300'
                  }`}
                >
                  <option value="confirmed">تأیید شده</option>
                  <option value="pending">در انتظار تأیید</option>
                  <option value="completed">انجام شد</option>
                  <option value="canceled">لغو شد</option>
                </select>

                {/* Notes Button */}
                <button
                  onClick={() => onOpenNotesModal(apt)}
                  className="px-3.5 py-2 rounded-2xl bg-white/5 hover:bg-white/10 text-[#ECECE6] border border-white/10 text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-[#A2A59C]" />
                  <span>پرونده / یادداشت</span>
                </button>

                {/* Start Video Button */}
                {apt.type === 'online' && (apt.status === 'confirmed' || apt.status === 'pending') && (
                  <button
                    onClick={() => onStartOnlineSession(apt)}
                    className="px-5 py-2 rounded-full bg-[#8FA89B] hover:bg-[#738A7E] text-[#141513] text-xs font-bold shadow-md shadow-[#8FA89B]/15 transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>ورود به جلسه</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Calendar Grouped View */
        <div className="space-y-6">
          {Object.keys(groupedByDate).map((dateKey) => (
            <div key={dateKey} className="space-y-3">
              <div className="flex items-center gap-2 pb-1 border-b border-white/10">
                <CalendarDays className="w-4 h-4 text-[#8FA89B]" />
                <h3 className="text-sm font-bold text-[#ECECE6]">{dateKey}</h3>
                <span className="text-xs text-[#A2A59C]">({groupedByDate[dateKey].length} نوبت)</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {groupedByDate[dateKey].map((apt) => (
                  <div key={apt.id} className="glass-panel rounded-3xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img
                          src={apt.clientAvatar}
                          alt={apt.clientName}
                          className="w-10 h-10 rounded-xl object-cover border border-white/10"
                        />
                        <div>
                          <h4 className="text-sm font-bold text-[#ECECE6]">{apt.clientName}</h4>
                          <span className="text-xs text-[#A2A59C] font-semibold">ساعت {apt.time}</span>
                        </div>
                      </div>

                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                        apt.type === 'online' ? 'bg-[#8FA89B]/20 text-[#8FA89B]' : 'bg-amber-500/20 text-amber-300'
                      }`}>
                        {apt.type === 'online' ? 'آنلاین' : 'حضوری'}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                      <span className="text-xs text-[#A2A59C]">
                        وضعیت: {apt.status === 'confirmed' ? 'تأیید شده' : apt.status === 'completed' ? 'انجام شد' : 'در انتظار'}
                      </span>
                      {apt.type === 'online' && (
                        <button
                          onClick={() => onStartOnlineSession(apt)}
                          className="text-xs text-[#8FA89B] hover:text-[#ECECE6] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>شروع</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

