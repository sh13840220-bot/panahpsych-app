import React, { useState } from 'react';
import { FileText, Save, X, ShieldCheck, CheckCircle2 } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2C2C26]/25 backdrop-blur-xs">
      <div className="glass-modal rounded-[32px] p-6 md:p-8 max-w-xl w-full space-y-6 relative animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between pb-3 border-b border-white/80">
          <div className="flex items-center gap-3">
            <img
              src={appointment.clientAvatar}
              alt={appointment.clientName}
              className="w-12 h-12 rounded-2xl object-cover border border-white"
            />
            <div>
              <h3 className="text-base font-bold text-[#3D3D3D]">{appointment.clientName}</h3>
              <p className="text-xs text-[#7A7A60]">جلسه مورخ {appointment.date} - ساعت {appointment.time}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#7A7A60] hover:bg-white/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {appointment.clientNotes && (
          <div className="p-3.5 rounded-2xl bg-white/50 border border-white text-xs space-y-1">
            <span className="font-semibold text-[#3D3D3D] block">توضیحات اولیه مراجع:</span>
            <p className="text-[#7A7A60]">{appointment.clientNotes}</p>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#3D3D3D] flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#8C8C73]" />
              <span>یادداشت‌های بالینی و پرونده درمان</span>
            </label>
            <span className="text-[10px] text-[#8C8C73] font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              رمزنگاری محرمانه پناه
            </span>
          </div>

          <textarea
            value={notesText}
            onChange={(e) => setNotesText(e.target.value)}
            rows={7}
            placeholder="خلاصه مباحث مطرح‌شده، پاسخ به تکالیف، متغیرهای خلقی و اهداف جلسه بعدی..."
            className="w-full p-3.5 rounded-2xl bg-white/70 border border-[#8C8C73]/40 text-xs text-[#3D3D3D] focus:outline-none focus:bg-white leading-relaxed resize-none shadow-2xs"
          />
        </div>

        {saved && (
          <div className="p-3 rounded-2xl bg-emerald-100/80 text-emerald-900 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            <span>یادداشت پرونده با موفقیت ذخیره شد.</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-full text-xs font-semibold text-[#7A7A60] hover:bg-white/60 cursor-pointer"
          >
            انصراف
          </button>

          <button
            onClick={handleSave}
            className="px-6 py-2.5 rounded-full bg-[#8C8C73] hover:bg-[#5A5A40] text-white text-xs font-bold shadow-md shadow-[#8C8C73]/20 transition-all flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>ذخیره در پرونده مراجع</span>
          </button>
        </div>
      </div>
    </div>
  );
};
