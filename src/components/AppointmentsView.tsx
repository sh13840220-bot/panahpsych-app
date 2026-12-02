import React, { useState } from 'react';
import { 
  Calendar as CalendarIcon, 
  User,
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
  onOpenAvailability: () => void;
  searchQuery?: string;
}

export const AppointmentsView: React.FC<AppointmentsViewProps> = ({
  appointments,
  onStartOnlineSession,
  onOpenNotesModal,
  onUpdateStatus,
  onOpenAvailability,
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
            <Search className="w-4 h-4 text-[#D3DDD0] absolute right-3.5 top-3 pointer-events-none" />
            <input
              type="text"
              placeholder="جستجو بر اساس نام مراجع..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              className="w-full pr-10 pl-4 py-2.5 text-xs rounded-2xl bg-[#5A564F] border border-white/10 text-[#F8F5EF] focus:border-[#A3B69A] focus:outline-none transition-all placeholder:text-[#D8D2C8]/60"
            />
          </div>

          {/* View Toggle & New Appointment */}
          <div className="flex items-center gap-3">
            <div className="flex items-center p-1 rounded-2xl bg-white/5 border border-white/10">
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'list' ? 'bg-[#A3B69A] text-[#47443E] font-bold shadow-xs' : 'text-[#D8D2C8] hover:text-[#F8F5EF]'
                }`}
              >
                <ListFilter className="w-3.5 h-3.5" />
                <span>نمایش لیستی</span>
              </button>
              <button
                onClick={() => setViewMode('calendar')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'calendar' ? 'bg-[#A3B69A] text-[#47443E] font-bold shadow-xs' : 'text-[#D8D2C8] hover:text-[#F8F5EF]'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>تقویم هفتگی</span>
              </button>
            </div>

            <button
              aria-label="اعلام زمان ویزیت" onClick={onOpenAvailability}
              className="px-5 py-2.5 rounded-full bg-[#A3B69A] hover:opacity-90 text-[#47443E] text-xs font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>اعلام زمان ویزیت</span>
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10 text-xs">
          {/* Status filters */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[#D8D2C8] font-medium ml-2">وضعیت:</span>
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
                    ? 'bg-[#A3B69A] text-[#47443E] border-[#A3B69A] font-bold'
                    : 'bg-white/5 text-[#D8D2C8] border-white/10 hover:bg-white/10 hover:text-[#F8F5EF]'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Session type filters */}
          <div className="flex items-center gap-1.5">
            <span className="text-[#D8D2C8] font-medium ml-2">نوع جلسه:</span>
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1 rounded-full border transition-all cursor-pointer ${
                filterType === 'all'
                  ? 'bg-[#A3B69A]/20 text-[#D3DDD0] border-[#A3B69A] font-bold'
                  : 'bg-white/5 text-[#D8D2C8] border-white/10'
              }`}
            >
              همه
            </button>
            <button
              onClick={() => setFilterType('online')}
              className={`px-3 py-1 rounded-full border transition-all cursor-pointer ${
                filterType === 'online'
                  ? 'bg-[#A3B69A]/20 text-[#D3DDD0] border-[#A3B69A] font-bold'
                  : 'bg-white/5 text-[#D8D2C8] border-white/10'
              }`}
            >
              آنلاین
            </button>
            <button
              onClick={() => setFilterType('in_person')}
              className={`px-3 py-1 rounded-full border transition-all cursor-pointer ${
                filterType === 'in_person'
                  ? 'bg-[#A3B69A]/20 text-[#D3DDD0] border-[#A3B69A] font-bold'
                  : 'bg-white/5 text-[#D8D2C8] border-white/10'
              }`}
            >
              حضوری
            </button>
            <button
              onClick={() => setFilterType('phone')}
              className={`px-3 py-1 rounded-full border transition-all cursor-pointer ${
                filterType === 'phone'
                  ? 'bg-[#A3B69A]/20 text-[#D3DDD0] border-[#A3B69A] font-bold'
                  : 'bg-white/5 text-[#D8D2C8] border-white/10'
              }`}
            >
              تلفنی
            </button>
          </div>
        </div>
      </div>

      {/* Appointments Render Mode */}
      {filteredAppointments.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center max-w-md mx-auto space-y-3">
          <CalendarIcon className="w-12 h-12 text-[#A3B69A] mx-auto opacity-60" />
          <h3 className="text-base font-bold text-[#F8F5EF]">نوبتی یافت نشد</h3>
          <p className="text-xs text-[#D8D2C8] leading-relaxed">
            هیچ نوبتی با فیلترهای انتخاب شده مطابقت ندارد. می‌توانید فیلتر را تغییر داده.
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
                {apt.clientAvatar ? (
                  <img
                    src={apt.clientAvatar}
                    alt={apt.clientName}
                    className="w-14 h-14 rounded-2xl object-cover border border-white/10 shadow-2xs flex-shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-[#A3B69A]/20 border border-[#A3B69A]/30 flex items-center justify-center flex-shrink-0 text-[#D3DDD0]">
                    <User className="w-7 h-7" />
                  </div>
                )}
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <h4 className="text-base font-bold text-[#F8F5EF]">{apt.clientName}</h4>
                    <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold ${
                      apt.type === 'online'
                        ? 'bg-[#A3B69A]/20 text-[#D3DDD0] border border-[#A3B69A]/30'
                        : 'bg-[#B69472]/20 text-[#D8D2C8] border border-[#B69472]/30'
                    }`}>
                      {apt.type === 'online' ? 'مشاوره تصویری آنلاین' : apt.type === 'phone' ? 'تلفنی' : apt.officeName || 'حضوری'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#D8D2C8]">
                    <div className="flex items-center gap-1 font-semibold text-[#F8F5EF]">
                      <CalendarIcon className="w-3.5 h-3.5 text-[#D3DDD0]" />
                      <span>{apt.date}</span>
                    </div>
                    <span>•</span>
                    <div className="flex items-center gap-1 font-semibold text-[#F8F5EF]">
                      <Clock className="w-3.5 h-3.5 text-[#D3DDD0]" />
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
                    <p className="text-xs text-[#D8D2C8] pt-1">
                      <span className="font-semibold text-[#F8F5EF]">توضیحات مراجع:</span> {apt.clientNotes}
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
                  className={`text-xs px-3 py-2 rounded-2xl font-semibold border focus:outline-none transition-all cursor-pointer bg-[#5A564F] text-[#F8F5EF] ${
                    apt.status === 'confirmed'
                      ? 'border-[#A3B69A] text-[#D3DDD0]'
                      : apt.status === 'completed'
                      ? 'border-white/20 text-[#D8D2C8]'
                      : apt.status === 'pending'
                      ? 'border-[#B69472] text-[#D8D2C8]'
                      : 'border-[#B69472] text-[#F8F5EF]'
                  }`}
                >
                  <option value="confirmed" className="bg-[#5A564F] text-[#F8F5EF]">تأیید شده</option>
                  <option value="pending" className="bg-[#5A564F] text-[#F8F5EF]">در انتظار تأیید</option>
                  <option value="completed" className="bg-[#5A564F] text-[#F8F5EF]">انجام شد</option>
                  <option value="canceled" className="bg-[#5A564F] text-[#F8F5EF]">لغو شد</option>
                </select>

                {/* Notes Button */}
                <button
                  onClick={() => onOpenNotesModal(apt)}
                  className="px-3.5 py-2 rounded-2xl bg-white/5 hover:bg-white/10 text-[#F8F5EF] border border-white/10 text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-[#D3DDD0]" />
                  <span>پرونده / یادداشت</span>
                </button>

                {/* Start Video Button */}
                {apt.type === 'online' && (apt.status === 'confirmed' || apt.status === 'pending') && (
                  <button
                    onClick={() => onStartOnlineSession(apt)}
                    className="px-5 py-2 rounded-full bg-[#A3B69A] hover:opacity-90 text-[#47443E] text-xs font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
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
                <CalendarDays className="w-4 h-4 text-[#D3DDD0]" />
                <h3 className="text-sm font-bold text-[#F8F5EF]">{dateKey}</h3>
                <span className="text-xs text-[#D8D2C8]">({groupedByDate[dateKey].length} نوبت)</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {groupedByDate[dateKey].map((apt) => (
                  <div key={apt.id} className="glass-panel rounded-3xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {apt.clientAvatar ? (
                          <img
                            src={apt.clientAvatar}
                            alt={apt.clientName}
                            className="w-10 h-10 rounded-xl object-cover border border-white/10"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-[#A3B69A]/20 border border-[#A3B69A]/30 flex items-center justify-center flex-shrink-0 text-[#D3DDD0]">
                            <User className="w-5 h-5" />
                          </div>
                        )}
                        <div>
                          <h4 className="text-sm font-bold text-[#F8F5EF]">{apt.clientName}</h4>
                          <span className="text-xs text-[#D8D2C8] font-semibold">ساعت {apt.time}</span>
                        </div>
                      </div>

                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                        apt.type === 'online' ? 'bg-[#A3B69A]/20 text-[#D3DDD0]' : 'bg-[#B69472]/20 text-[#D8D2C8]'
                      }`}>
                        {apt.type === 'online' ? 'آنلاین' : apt.type === 'phone' ? 'تلفنی' : apt.officeName || 'حضوری'}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                      <span className="text-xs text-[#D8D2C8]">
                        وضعیت: {apt.status === 'confirmed' ? 'تأیید شده' : apt.status === 'completed' ? 'انجام شد' : 'در انتظار'}
                      </span>
                      {apt.type === 'online' && (
                        <button
                          onClick={() => onStartOnlineSession(apt)}
                          className="text-xs text-[#A3B69A] hover:text-[#D3DDD0] font-bold flex items-center gap-1 cursor-pointer"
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

