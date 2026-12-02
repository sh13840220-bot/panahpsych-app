import React, { useState } from 'react';
import { Bell, Video, Headphones, CheckCircle2, Lock } from 'lucide-react';

export const SettingsView: React.FC = () => {
  const [emailNotif, setEmailNotif] = useState(true);
  const [autoHd, setAutoHd] = useState(true);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Toast Notification */}
      {saved && (
        <div className="glass-panel rounded-2xl p-4 border border-[#A3B69A]/30 text-[#D3DDD0] font-semibold text-xs flex items-center justify-between animate-fade-in bg-[#A3B69A]/10">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#A3B69A]" />
            <span>تنظیمات ذخیره شد.</span>
          </div>
        </div>
      )}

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


