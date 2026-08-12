import React, { useState } from 'react';
import { 
  Bell, 
  Video, 
  Clock, 
  Headphones, 
  CheckCircle2, 
  Lock,
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  Power
} from 'lucide-react';

interface ScheduleItem {
  id: string;
  day: string;
  time: string;
  status: 'فعال' | 'غیرفعال';
}

export const SettingsView: React.FC = () => {
  const [emailNotif, setEmailNotif] = useState(true);
  const [autoHd, setAutoHd] = useState(true);
  const [saved, setSaved] = useState(false);

  // Editable Schedule State
  const [schedules, setSchedules] = useState<ScheduleItem[]>([
    { id: '1', day: 'شنبه تا چهارشنبه', time: '۱۴:۰۰ الی ۲۰:۰۰', status: 'فعال' },
    { id: '2', day: 'پنج‌شنبه‌ها', time: '۱۰:۰۰ الی ۱۴:۰۰', status: 'فعال' },
    { id: '3', day: 'جمعه‌ها', time: 'تعطیل', status: 'غیرفعال' }
  ]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDay, setEditDay] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editStatus, setEditStatus] = useState<'فعال' | 'غیرفعال'>('فعال');

  const [isAdding, setIsAdding] = useState(false);
  const [newDay, setNewDay] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newStatus, setNewStatus] = useState<'فعال' | 'غیرفعال'>('فعال');

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleStartEdit = (item: ScheduleItem) => {
    setEditingId(item.id);
    setEditDay(item.day);
    setEditTime(item.time);
    setEditStatus(item.status);
  };

  const handleSaveEdit = (id: string) => {
    if (!editDay.trim()) return;
    setSchedules(prev => prev.map(s => s.id === id ? {
      ...s,
      day: editDay.trim(),
      time: editTime.trim() || 'تعطیل',
      status: editStatus
    } : s));
    setEditingId(null);
  };

  const handleToggleStatus = (id: string) => {
    setSchedules(prev => prev.map(s => s.id === id ? {
      ...s,
      status: s.status === 'فعال' ? 'غیرفعال' : 'فعال'
    } : s));
  };

  const handleDelete = (id: string) => {
    setSchedules(prev => prev.filter(s => s.id !== id));
  };

  const handleAddSchedule = () => {
    if (!newDay.trim()) return;
    const newSlot: ScheduleItem = {
      id: Date.now().toString(),
      day: newDay.trim(),
      time: newTime.trim() || '۱۶:۰۰ الی ۲۰:۰۰',
      status: newStatus
    };
    setSchedules(prev => [...prev, newSlot]);
    setNewDay('');
    setNewTime('');
    setNewStatus('فعال');
    setIsAdding(false);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Toast Notification */}
      {saved && (
        <div className="glass-panel rounded-2xl p-4 border border-[#A3B69A]/30 text-[#D3DDD0] font-semibold text-xs flex items-center justify-between animate-fade-in bg-[#A3B69A]/10">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#A3B69A]" />
            <span>تنظیمات و برنامه زمان‌بندی با موفقیت ذخیره شدند.</span>
          </div>
        </div>
      )}

      {/* 1. Working Hours Schedule (Editable) */}
      <div className="glass-panel rounded-[28px] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#D3DDD0]" />
            <h3 className="text-base font-bold text-[#F8F5EF]">تنظیمات زمان‌بندی و نوبت‌دهی</h3>
          </div>

          <button
            onClick={() => setIsAdding(!isAdding)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#A3B69A]/20 hover:bg-[#A3B69A] text-[#D3DDD0] hover:text-[#47443E] border border-[#A3B69A]/30 text-xs font-bold transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>افزودن بازه کاری جدید</span>
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <p className="text-[#D8D2C8] leading-relaxed">
            مراجعین تنها در بازه‌های زمانی تعیین‌شده زیر امکان رزرو نوبت مشاوره آنلاین یا حضوری را خواهند داشت.
          </p>

          {/* Form for adding a new slot */}
          {isAdding && (
            <div className="p-4 rounded-2xl bg-white/10 border border-[#A3B69A]/40 space-y-3 animate-in fade-in duration-200">
              <h4 className="font-bold text-[#F8F5EF] flex items-center gap-2 text-xs">
                <Plus className="w-4 h-4 text-[#A3B69A]" />
                تعریف روز و بازه زمانی جدید
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="عنوان روز (مثلاً: دوشنبه‌ها)"
                  value={newDay}
                  onChange={(e) => setNewDay(e.target.value)}
                  className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A]"
                />
                <input
                  type="text"
                  placeholder="ساعت (مثلاً: ۱۶:۰۰ الی ۲۰:۰۰)"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A]"
                />
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as 'فعال' | 'غیرفعال')}
                  className="p-2.5 rounded-xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none"
                >
                  <option value="فعال">وضعیت: فعال</option>
                  <option value="غیرفعال">وضعیت: غیرفعال</option>
                </select>
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  onClick={() => setIsAdding(false)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#D8D2C8] hover:bg-white/10"
                >
                  انصراف
                </button>
                <button
                  onClick={handleAddSchedule}
                  className="px-4 py-1.5 rounded-full bg-[#A3B69A] text-[#47443E] text-xs font-bold hover:opacity-90 flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  ثبت بازه
                </button>
              </div>
            </div>
          )}

          {/* Schedule Slots List */}
          <div className="grid grid-cols-1 gap-3 pt-2">
            {schedules.map((schedule) => (
              <div 
                key={schedule.id} 
                className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-all hover:bg-white/10"
              >
                {editingId === schedule.id ? (
                  /* Edit Form Mode */
                  <div className="w-full space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={editDay}
                        onChange={(e) => setEditDay(e.target.value)}
                        className="p-2 rounded-xl bg-white/5 border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A]"
                      />
                      <input
                        type="text"
                        value={editTime}
                        onChange={(e) => setEditTime(e.target.value)}
                        className="p-2 rounded-xl bg-white/5 border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A]"
                      />
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as 'فعال' | 'غیرفعال')}
                        className="p-2 rounded-xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none"
                      >
                        <option value="فعال">فعال</option>
                        <option value="غیرفعال">غیرفعال</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setEditingId(null)}
                        className="p-1.5 rounded-lg text-[#D8D2C8] hover:bg-white/10 cursor-pointer"
                        title="انصراف"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleSaveEdit(schedule.id)}
                        className="px-3 py-1 rounded-lg bg-[#A3B69A] text-[#47443E] font-bold text-xs flex items-center gap-1 cursor-pointer"
                        title="ذخیره تغییرات"
                      >
                        <Check className="w-3.5 h-3.5" />
                        ذخیره
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Normal View Mode */
                  <>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleToggleStatus(schedule.id)}
                        className={`p-2 rounded-xl transition-colors cursor-pointer ${
                          schedule.status === 'فعال' 
                            ? 'bg-[#A3B69A]/20 text-[#A3B69A] border border-[#A3B69A]/30' 
                            : 'bg-white/5 text-[#D8D2C8] border border-white/10'
                        }`}
                        title={schedule.status === 'فعال' ? 'غیرفعال‌سازی این روز' : 'فعال‌سازی این روز'}
                      >
                        <Power className="w-4 h-4" />
                      </button>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#F8F5EF]">{schedule.day}</span>
                          <span className={`px-2 py-0.2 rounded-full text-[10px] font-semibold ${
                            schedule.status === 'فعال' 
                              ? 'bg-[#A3B69A]/20 text-[#D3DDD0] border border-[#A3B69A]/30' 
                              : 'bg-[#B69472]/20 text-[#D8D2C8] border border-[#B69472]/30'
                          }`}>
                            {schedule.status}
                          </span>
                        </div>
                        <span className="text-[#D8D2C8] mt-0.5 block font-mono">{schedule.time}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 self-end sm:self-center">
                      <button
                        onClick={() => handleStartEdit(schedule)}
                        className="p-2 rounded-xl text-[#D8D2C8] hover:text-[#F8F5EF] hover:bg-white/10 transition-colors cursor-pointer"
                        title="ویرایش این بازه"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(schedule.id)}
                        className="p-2 rounded-xl text-rose-400/80 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        title="حذف بازه"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Notification Preferences */}
      <div className="glass-panel rounded-[28px] p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Bell className="w-5 h-5 text-[#D3DDD0]" />
          <h3 className="text-base font-bold text-[#F8F5EF]">تنظیمات پیام‌رسانی و اطلاع‌رسانی</h3>
        </div>

        <div className="space-y-3 text-xs">
          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition-colors">
            <div>
              <span className="font-bold text-[#F8F5EF] block">اعلام ثبت نوبت جدید از طریق ایمیل</span>
              <span className="text-[#D8D2C8]">دریافت ایمیل تأییدیه فوری هنگام درخواست نوبت مراجع</span>
            </div>
            <input
              type="checkbox"
              checked={emailNotif}
              onChange={(e) => setEmailNotif(e.target.checked)}
              className="w-4 h-4 accent-[#A3B69A] cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* 3. Secure Video Room & Confidentiality */}
      <div className="glass-panel rounded-[28px] p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Video className="w-5 h-5 text-[#D3DDD0]" />
          <h3 className="text-base font-bold text-[#F8F5EF]">تنظیمات اتاق تصویری و امنیت جلسه</h3>
        </div>

        <div className="space-y-3 text-xs">
          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition-colors">
            <div>
              <span className="font-bold text-[#F8F5EF] block">تنظیم خودکار کیفیت وضوح تصویر (HD)</span>
              <span className="text-[#D8D2C8]">تطبیق خودکار بیت‌ریت با سرعت اینترنت برای جلوگیری از قطعی</span>
            </div>
            <input
              type="checkbox"
              checked={autoHd}
              onChange={(e) => setAutoHd(e.target.checked)}
              className="w-4 h-4 accent-[#A3B69A] cursor-pointer"
            />
          </label>

          <div className="p-3.5 rounded-2xl bg-[#A3B69A]/15 border border-[#A3B69A]/25 text-xs text-[#D8D2C8] flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-[#D3DDD0] flex-shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong className="text-[#F8F5EF]">محرمانه بودن کامل جلسات:</strong> کلیه ارتباطات تصویری در سامانه پناه بر پایه رمزنگاری سرتاسری (End-to-End Encryption) پیاده‌سازی شده‌اند و هیچ داده تصویری یا صوتی ذخیره نمی‌شود.
            </p>
          </div>
        </div>
      </div>

      {/* 4. Panah Therapist Dedicated Support */}
      <div className="glass-panel rounded-[28px] p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#A3B69A]/20 flex items-center justify-center text-[#D3DDD0]">
            <Headphones className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#F8F5EF]">پشتیبانی اختصاصی روانشناسان پناه</h4>
            <p className="text-xs text-[#D8D2C8] mt-0.5">پاسخگویی سریع ۲۴/۷ برای کادر درمانی</p>
          </div>
        </div>

        <a
          href="https://wa.me/message/Y66NTLALSOLTJ1"
          target="_blank"
          rel="noopener noreferrer"
          className="px-6 py-2.5 rounded-full bg-[#A3B69A]/20 hover:bg-[#A3B69A] text-[#D3DDD0] hover:text-[#47443E] border border-[#A3B69A]/30 text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-2"
        >
          ارتباط در واتس‌اپ
        </a>
      </div>

      <div className="pt-2 text-left">
        <button
          onClick={handleSave}
          className="px-8 py-3 rounded-full bg-[#A3B69A] hover:opacity-90 text-[#47443E] text-xs font-bold shadow-md transition-all cursor-pointer"
        >
          ذخیره کلیه تنظیمات
        </button>
      </div>
    </div>
  );
};


