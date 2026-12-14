import React, { useState } from 'react';
import { FileText, Save, X, ShieldCheck, CheckCircle2, User } from 'lucide-react';
import { Appointment } from '../types';

interface AppointmentNotesModalProps {
  appointment: Appointment;
  onClose: () => void;
  onSaveNotes: (aptId: string, notes: string) => void;
}

export const AppointmentNotesModal: React.FC<AppointmentNotesModalProps> = ({
  appointment,
  onClose,
  onSaveNotes
}) => {
  const [notesText, setNotesText] = useState(appointment.clinicalNotes || '');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    onSaveNotes(appointment.id, notesText);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="glass-modal rounded-[32px] p-6 md:p-8 max-w-xl w-full space-y-6 relative animate-in zoom-in-95 duration-200 bg-[#47443E]">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            {appointment.clientAvatar ? (
              <img
                src={appointment.clientAvatar}
                alt={appointment.clientName}
                className="w-12 h-12 rounded-2xl object-cover border border-white/20"
              />
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-[#A3B69A]/20 border border-[#A3B69A]/40 flex items-center justify-center text-[#D3DDD0] flex-shrink-0">
                <User className="w-6 h-6" />
              </div>
            )}
            <div>
              <h3 className="text-base font-bold text-[#F8F5EF]">{appointment.clientName}</h3>
              <p className="text-xs text-[#D8D2C8]">جلسه مورخ {appointment.date} - ساعت {appointment.time}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#D8D2C8] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {appointment.clientNotes && (
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-xs space-y-1">
            <span className="font-semibold text-[#F8F5EF] block">توضیحات اولیه مراجع:</span>
            <p className="text-[var(--pnh-text-muted)]">{appointment.clientNotes}</p>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[var(--pnh-text)] flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[var(--pnh-primary-strong)]" />
              <span>یادداشت‌های بالینی و پرونده درمان</span>
            </label>
            <span className="text-[10px] text-[var(--pnh-text-muted)] font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-[var(--pnh-success)]" />
              رمزنگاری محرمانه پناه
            </span>
          </div>

          <textarea
            value={notesText}
            onChange={(e) => setNotesText(e.target.value)}
            rows={7}
            placeholder="خلاصه مباحث مطرح‌شده، پاسخ به تکالیف، متغیرهای خلقی و اهداف جلسه بعدی..."
            className="w-full p-3.5 rounded-2xl bg-[var(--pnh-surface-muted)] border border-[var(--pnh-border)] text-xs text-[var(--pnh-text)] focus:outline-none focus:border-[var(--pnh-focus)] leading-relaxed resize-none shadow-2xs placeholder:text-[var(--pnh-text-subtle)]"
          />
        </div>

        {saved && (
          <div className="p-3 rounded-2xl bg-[var(--pnh-success-bg)] text-[var(--pnh-success)] text-xs font-semibold flex items-center gap-2 border border-[var(--pnh-border)]">
            <CheckCircle2 className="w-4 h-4 text-[var(--pnh-success)]" />
            <span>یادداشت پرونده با موفقیت ذخیره شد.</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-full text-xs font-semibold text-[var(--pnh-text-muted)] hover:bg-[var(--pnh-surface-muted)] cursor-pointer"
          >
            انصراف
          </button>

          <button
            onClick={handleSave}
            className="px-6 py-2.5 rounded-full bg-[var(--pnh-btn-bg)] hover:bg-[var(--pnh-btn-bg-hover)] text-[var(--pnh-btn-text)] text-xs font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>ذخیره در پرونده مراجع</span>
          </button>
        </div>
      </div>
    </div>
  );
};
