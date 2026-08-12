import React, { useState, useEffect } from 'react';
import { 
  Mic, 
  MicOff, 
  Video, 
  VideoOff, 
  PhoneOff, 
  FileText, 
  ShieldCheck, 
  Clock, 
  CheckCircle2,
  User,
  Save,
  X
} from 'lucide-react';
import { Appointment } from '../types';

interface OnlineSessionModalProps {
  appointment: Appointment;
  onClose: () => void;
  onCompleteSession: (aptId: string, notes: string) => void;
}

export const OnlineSessionModal: React.FC<OnlineSessionModalProps> = ({
  appointment,
  onClose,
  onCompleteSession
}) => {
  const [micActive, setMicActive] = useState(true);
  const [videoActive, setVideoActive] = useState(true);
  const [showNotesDrawer, setShowNotesDrawer] = useState(true);
  const [sessionNotes, setSessionNotes] = useState(appointment.clinicalNotes || '');
  const [secondsElapsed, setSecondsElapsed] = useState(120); // start at 2 mins for demo
  const [notesSaved, setNotesSaved] = useState(false);

  // Timer effect
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsElapsed(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSaveNotes = () => {
    setNotesSaved(true);
    setTimeout(() => setNotesSaved(false), 2000);
  };

  const handleEndCall = () => {
    if (window.confirm('آیا قصد دارید جلسه آنلاین پناه را اتمام دهید؟')) {
      onCompleteSession(appointment.id, sessionNotes);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-md">
      <div className="glass-modal rounded-[32px] w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden relative border border-white/10 shadow-2xl animate-in zoom-in-95 duration-200 bg-[#47443E]">
        {/* Top Room Header Bar */}
        <div className="bg-[#5A564F]/90 border-b border-white/10 px-6 py-3.5 flex items-center justify-between gap-4 z-10 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-[#A3B69A]/20 flex items-center justify-center text-[#D3DDD0] border border-white/10">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-[#F8F5EF]">اتاق جلسه آنلاین پناه</h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#A3B69A]/20 text-[#D3DDD0] font-semibold border border-[#A3B69A]/30">
                  ارتباط مستقیم امن
                </span>
              </div>
              <p className="text-xs text-[#D8D2C8]">مراجع: {appointment.clientName}</p>
            </div>
          </div>

          {/* Center: Live Session Timer */}
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-bold text-[#F8F5EF]">
            <Clock className="w-3.5 h-3.5 text-[#D3DDD0] animate-pulse" />
            <span>زمان جلسه: {formatTimer(secondsElapsed)} / ۵۰:۰۰</span>
          </div>

          {/* Right: Notes Toggle & Close */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowNotesDrawer(!showNotesDrawer)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                showNotesDrawer
                  ? 'bg-[#A3B69A] text-[#47443E] border-[#A3B69A]'
                  : 'bg-white/5 text-[#D8D2C8] border-white/10 hover:bg-white/10'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>یادداشت همزمان</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-2xl text-[#D8D2C8] hover:bg-white/10 hover:text-[#F8F5EF] transition-colors cursor-pointer"
              title="خروج موقت"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Center Area: Split Video Stream & Notes Side Panel */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
          {/* Main Video Screen */}
          <div className="flex-1 bg-black/90 relative flex items-center justify-center overflow-hidden">
            {/* Client Video Feed (Large) */}
            <div className="relative w-full h-full flex items-center justify-center bg-gradient-to-br from-[#47443E] via-[#5A564F] to-black">
              {appointment.clientAvatar ? (
                <img
                  src={appointment.clientAvatar}
                  alt={appointment.clientName}
                  className="w-full h-full object-cover opacity-85"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-[#D8D2C8] gap-2">
                  <User className="w-24 h-24 stroke-[1]" />
                  <span className="text-xs text-[#D8D2C8] font-medium">تصویر مراجع در دسترس نیست</span>
                </div>
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40" />

              {/* Client Name Overlay */}
              <div className="absolute bottom-6 right-6 px-4 py-2 rounded-2xl bg-[#5A564F]/80 backdrop-blur-md border border-white/10 text-[#F8F5EF] text-xs font-semibold flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#A3B69A] animate-pulse" />
                <span>{appointment.clientName} (مراجع)</span>
              </div>
            </div>

            {/* Therapist Self-View Preview Box (Small Picture-in-Picture) */}
            <div className="absolute top-6 left-6 w-40 h-28 sm:w-48 sm:h-36 rounded-2xl bg-[#5A564F] border border-white/20 overflow-hidden shadow-2xl">
              {videoActive ? (
                <img
                  src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=400&auto=format&fit=crop"
                  alt="دکتر سارا محمدی"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#D8D2C8] text-xs">
                  دوربین خاموش
                </div>
              )}
              <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-lg bg-black/70 text-[10px] text-[#F8F5EF]">
                شما (روانشناس)
              </div>
            </div>
          </div>

          {/* Live Confidential Notes Side Drawer */}
          {showNotesDrawer && (
            <div className="w-full lg:w-96 bg-[#5A564F] border-r border-white/10 p-5 flex flex-col justify-between overflow-y-auto space-y-4 flex-shrink-0">
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-white/10">
                  <h3 className="text-sm font-bold text-[#F8F5EF] flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#D3DDD0]" />
                    <span>یادداشت پرونده در حین جلسه</span>
                  </h3>
                  {notesSaved && (
                    <span className="text-[10px] text-[#D3DDD0] font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-[#A3B69A]" />
                      ذخیره شد
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-[#D8D2C8]">
                  این یادداشت‌ها کاملاً محرمانه بوده و مراجع به آنها دسترسی ندارد.
                </p>

                <textarea
                  value={sessionNotes}
                  onChange={(e) => setSessionNotes(e.target.value)}
                  rows={14}
                  placeholder="ثبت مشاهدات بالینی، افکار مراجع، راهکارها و تکالیف تعیین‌شده..."
                  className="w-full p-3.5 rounded-2xl bg-[#47443E] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A] leading-relaxed resize-none shadow-2xs placeholder:text-[#D8D2C8]/50"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-white/10">
                <button
                  onClick={handleSaveNotes}
                  className="w-full py-2.5 rounded-full bg-[#A3B69A] hover:opacity-90 text-[#47443E] text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 shadow-md"
                >
                  <Save className="w-4 h-4" />
                  <span>ذخیره موقت پرونده</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Call Controls Bar */}
        <div className="bg-[#5A564F] border-t border-white/10 px-6 py-4 flex items-center justify-center gap-4 z-10 flex-shrink-0">
          {/* Mute Mic */}
          <button
            onClick={() => setMicActive(!micActive)}
            className={`p-3.5 rounded-full transition-all cursor-pointer ${
              micActive
                ? 'bg-white/10 text-[#F8F5EF] border border-white/10 hover:bg-white/20'
                : 'bg-[#B69472] text-[#F8F5EF] shadow-md'
            }`}
            title={micActive ? 'قطع میکروفون' : 'وصل میکروفون'}
          >
            {micActive ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </button>

          {/* Toggle Video */}
          <button
            onClick={() => setVideoActive(!videoActive)}
            className={`p-3.5 rounded-full transition-all cursor-pointer ${
              videoActive
                ? 'bg-white/10 text-[#F8F5EF] border border-white/10 hover:bg-white/20'
                : 'bg-[#B69472] text-[#F8F5EF] shadow-md'
            }`}
            title={videoActive ? 'خاموش کردن دوربین' : 'روشن کردن دوربین'}
          >
            {videoActive ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
          </button>

          {/* End Call Button */}
          <button
            onClick={handleEndCall}
            className="px-6 py-3 rounded-full bg-[#B69472] hover:opacity-90 text-[#F8F5EF] font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer"
          >
            <PhoneOff className="w-4 h-4" />
            <span>اتمام جلسه درمانی</span>
          </button>
        </div>
      </div>
    </div>
  );
};

