import React, { useState } from 'react';
import { 
  Bell, 
  Video, 
  Clock, 
  Headphones, 
  CheckCircle2, 
  Lock
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const [smsNotif, setSmsNotif] = useState(true);
  const [emailNotif, setEmailNotif] = useState(true);
  const [autoHd, setAutoHd] = useState(true);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Toast Notification */}
      {saved && (
        <div className="glass-panel rounded-2xl p-4 border border-emerald-500/30 text-emerald-300 font-semibold text-xs flex items-center justify-between animate-fade-in bg-emerald-500/10">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>تنظیمات با موفقیت ذخیره شدند.</span>
          </div>
        </div>
      )}

      {/* 1. Working Hours Schedule */}
      <div className="glass-panel rounded-[28px] p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Clock className="w-5 h-5 text-[#8FA89B]" />
          <h3 className="text-base font-bold text-[#ECECE6]">تنظیمات زمان‌بندی و نوبت‌دهی</h3>
        </div>

        <div className="space-y-3 text-xs">
          <p className="text-[#A2A59C] leading-relaxed">
            مراجعین تنها در بازه‌های زمانی تعیین‌شده امکان رزرو آنلاین یا حضوری را خواهند داشت.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {[
              { day: 'شنبه تا چهارشنبه', time: '۱۴:۰۰ الی ۲۰:۰۰', status: 'فعال' },
              { day: 'پنج‌شنبه‌ها', time: '۱۰:۰۰ الی ۱۴:۰۰', status: 'فعال' },
              { day: 'جمعه‌ها', time: 'تعطیل', status: 'غیرفعال' }
            ].map((schedule, i) => (
              <div key={i} className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
                <div>
                  <span className="font-bold text-[#ECECE6] block">{schedule.day}</span>
                  <span className="text-[#A2A59C] mt-0.5 block">{schedule.time}</span>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                  schedule.status === 'فعال' ? 'bg-[#8FA89B]/20 text-[#8FA89B] border border-[#8FA89B]/30' : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                }`}>
                  {schedule.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Notification Preferences */}
      <div className="glass-panel rounded-[28px] p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Bell className="w-5 h-5 text-[#8FA89B]" />
          <h3 className="text-base font-bold text-[#ECECE6]">تنظیمات پیام‌رسانی و اطلاع‌رسانی</h3>
        </div>

        <div className="space-y-3 text-xs">
          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition-colors">
            <div>
              <span className="font-bold text-[#ECECE6] block">پیامک یادآوری ۱۵ دقیقه قبل از جلسه</span>
              <span className="text-[#A2A59C]">ارسال پیامک خودکار برای شما و مراجع</span>
            </div>
            <input
              type="checkbox"
              checked={smsNotif}
              onChange={(e) => setSmsNotif(e.target.checked)}
              className="w-4 h-4 accent-[#8FA89B] cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition-colors">
            <div>
              <span className="font-bold text-[#ECECE6] block">اعلام ثبت نوبت جدید از طریق ایمیل</span>
              <span className="text-[#A2A59C]">دریافت ایمیل تأییدیه فوری هنگام درخواست نوبت مراجع</span>
            </div>
            <input
              type="checkbox"
              checked={emailNotif}
              onChange={(e) => setEmailNotif(e.target.checked)}
              className="w-4 h-4 accent-[#8FA89B] cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* 3. Secure Video Room & Confidentiality */}
      <div className="glass-panel rounded-[28px] p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Video className="w-5 h-5 text-[#8FA89B]" />
          <h3 className="text-base font-bold text-[#ECECE6]">تنظیمات اتاق تصویری و امنیت جلسه</h3>
        </div>

        <div className="space-y-3 text-xs">
          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition-colors">
            <div>
              <span className="font-bold text-[#ECECE6] block">تنظیم خودکار کیفیت وضوح تصویر (HD)</span>
              <span className="text-[#A2A59C]">تطبیق خودکار بیت‌ریت با سرعت اینترنت برای جلوگیری از قطعی</span>
            </div>
            <input
              type="checkbox"
              checked={autoHd}
              onChange={(e) => setAutoHd(e.target.checked)}
              className="w-4 h-4 accent-[#8FA89B] cursor-pointer"
            />
          </label>

          <div className="p-3.5 rounded-2xl bg-[#8FA89B]/15 border border-[#8FA89B]/25 text-xs text-[#ECECE6] flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-[#8FA89B] flex-shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>محرمانه بودن کامل جلسات:</strong> کلیه ارتباطات تصویری در سامانه پناه بر پایه رمزنگاری سرتاسری (End-to-End Encryption) پیاده‌سازی شده‌اند و هیچ داده تصویری یا صوتی ذخیره نمی‌شود.
            </p>
          </div>
        </div>
      </div>

      {/* 4. Panah Therapist Dedicated Support */}
      <div className="glass-panel rounded-[28px] p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#8FA89B]/20 flex items-center justify-center text-[#8FA89B]">
            <Headphones className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#ECECE6]">پشتیبانی اختصاصی روانشناسان پناه</h4>
            <p className="text-xs text-[#A2A59C] mt-0.5">پاسخگویی سریع ۲۴/۷ برای کادر درمانی</p>
          </div>
        </div>

        <button
          onClick={() => alert('تماس با پشتیبانی اختصاصی روانشناسان پناه: ۰۲۱-۸۸۸۸۹۹۹۹')}
          className="px-6 py-2.5 rounded-full bg-[#8FA89B]/20 hover:bg-[#8FA89B] text-[#8FA89B] hover:text-[#141513] border border-[#8FA89B]/30 text-xs font-bold transition-all cursor-pointer"
        >
          ارتباط با پشتیبانی
        </button>
      </div>

      <div className="pt-2 text-left">
        <button
          onClick={handleSave}
          className="px-8 py-3 rounded-full bg-[#8FA89B] hover:bg-[#738A7E] text-[#141513] text-xs font-bold shadow-md shadow-[#8FA89B]/15 transition-all cursor-pointer"
        >
          ذخیره کلیه تنظیمات
        </button>
      </div>
    </div>
  );
};

