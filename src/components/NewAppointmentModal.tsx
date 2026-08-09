import React, { useState } from 'react';
import { Plus, X, Calendar, Clock, Video, MapPin, User } from 'lucide-react';
import { Appointment, Client, SessionType } from '../types';

interface NewAppointmentModalProps {
  clients: Client[];
  onClose: () => void;
  onAddAppointment: (newApt: Omit<Appointment, 'id'>) => void;
}

export const NewAppointmentModal: React.FC<NewAppointmentModalProps> = ({
  clients,
  onClose,
  onAddAppointment
}) => {
  const [selectedClientId, setSelectedClientId] = useState(clients[0]?.id || '');
  const [date, setDate] = useState('۱۴۰۳/۰۵/۲۱');
  const [time, setTime] = useState('۱۸:۰۰');
  const [type, setType] = useState<SessionType>('online');
  const [clientNotes, setClientNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const client = clients.find(c => c.id === selectedClientId) || clients[0];

    onAddAppointment({
      clientId: client.id,
      clientName: client.name,
      clientAvatar: client.avatar,
      clientPhone: client.phone,
      date,
      time,
      type,
      status: 'confirmed',
      clientNotes,
      durationMinutes: 50,
      roomUrl: type === 'online' ? `https://panah.care/room/sec-${Math.floor(100000 + Math.random() * 900000)}` : undefined,
      sessionNumber: client.totalSessions + 1
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="glass-modal rounded-[32px] p-6 md:p-8 max-w-lg w-full space-y-6 relative animate-in zoom-in-95 duration-200 border border-white/10 bg-[#1A1C19]">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <h3 className="text-base font-bold text-[#ECECE6] flex items-center gap-2">
            <Plus className="w-5 h-5 text-[#8FA89B]" />
            <span>ثبت نوبت مشاوره جدید</span>
          </h3>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#A2A59C] hover:bg-white/10 hover:text-[#ECECE6] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Client Select */}
          <div className="space-y-1.5">
            <label className="font-bold text-[#ECECE6] flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-[#8FA89B]" />
              <span>انتخاب مراجع</span>
            </label>
            <select
              value={selectedClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
              className="w-full p-3 rounded-2xl bg-[#141513] border border-[#8FA89B]/40 text-xs font-semibold text-[#ECECE6] focus:outline-none"
            >
              {clients.map(c => (
                <option key={c.id} value={c.id} className="bg-[#141513] text-[#ECECE6]">
                  {c.name} ({c.phone})
                </option>
              ))}
            </select>
          </div>

          {/* Session Type */}
          <div className="space-y-1.5">
            <label className="font-bold text-[#ECECE6]">نوع جلسه</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setType('online')}
                className={`p-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                  type === 'online'
                    ? 'bg-[#8FA89B] text-[#141513] border-[#8FA89B]'
                    : 'bg-white/5 text-[#A2A59C] border-white/10 hover:bg-white/10'
                }`}
              >
                <Video className="w-4 h-4" />
                <span>تصویری آنلاین</span>
              </button>

              <button
                type="button"
                onClick={() => setType('in_person')}
                className={`p-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                  type === 'in_person'
                    ? 'bg-[#8FA89B] text-[#141513] border-[#8FA89B]'
                    : 'bg-white/5 text-[#A2A59C] border-white/10 hover:bg-white/10'
                }`}
              >
                <MapPin className="w-4 h-4" />
                <span>حضوری مطب</span>
              </button>
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-bold text-[#ECECE6] flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#8FA89B]" />
                <span>تاریخ جلسه</span>
              </label>
              <input
                type="text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="۱۴۰۳/۰۵/۲۱"
                className="w-full p-3 rounded-2xl bg-[#141513] border border-[#8FA89B]/40 text-xs font-semibold text-[#ECECE6] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-[#ECECE6] flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#8FA89B]" />
                <span>ساعت جلسه</span>
              </label>
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="۱۸:۰۰"
                className="w-full p-3 rounded-2xl bg-[#141513] border border-[#8FA89B]/40 text-xs font-semibold text-[#ECECE6] focus:outline-none"
              />
            </div>
          </div>

          {/* Client Notes */}
          <div className="space-y-1.5">
            <label className="font-bold text-[#ECECE6]">توضیحات و موضوع جلسه</label>
            <textarea
              value={clientNotes}
              onChange={(e) => setClientNotes(e.target.value)}
              rows={3}
              placeholder="هدف جلسه و نکات اولیه..."
              className="w-full p-3 rounded-2xl bg-[#141513] border border-[#8FA89B]/40 text-xs text-[#ECECE6] focus:outline-none placeholder:text-[#A2A59C]/50"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full text-xs font-semibold text-[#A2A59C] hover:bg-white/5 cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-[#8FA89B] hover:bg-[#738A7E] text-[#141513] text-xs font-bold shadow-md shadow-[#8FA89B]/15 transition-all cursor-pointer"
            >
              ثبت نوبت
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

