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
      <div className="glass-modal rounded-[32px] w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden relative border border-white/10 shadow-2xl animate-in zoom-in-95 duration-200 bg-[#1A1C19]">
        {/* Top Room Header Bar */}
        <div className="bg-[#141513]/90 border-b border-white/10 px-6 py-3.5 flex items-center justify-between gap-4 z-10 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-[#8FA89B]/20 flex items-center justify-center text-[#8FA89B] border border-white/10">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-[#ECECE6]">اتاق جلسه آنلاین پناه</h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                  ارتباط مستقیم امن
                </span>
              </div>
              <p className="text-xs text-[#A2A59C]">مراجع: {appointment.clientName}</p>
            </div>
          </div>

          {/* Center: Live Session Timer */}
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-bold text-[#ECECE6]">
            <Clock className="w-3.5 h-3.5 text-[#8FA89B] animate-pulse" />
            <span>زمان جلسه: {formatTimer(secondsElapsed)} / ۵۰:۰۰</span>
          </div>

          {/* Right: Notes Toggle & Close */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowNotesDrawer(!showNotesDrawer)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                showNotesDrawer
                  ? 'bg-[#8FA89B] text-[#141513] border-[#8FA89B]'
                  : 'bg-white/5 text-[#A2A59C] border-white/10 hover:bg-white/10'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>یادداشت همزمان</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-2xl text-[#A2A59C] hover:bg-white/10 hover:text-[#ECECE6] transition-colors cursor-pointer"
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
            <div className="relative w-full h-full flex items-center justify-center bg-gradient-to-br from-stone-950 via-stone-900 to-black">
              <img
                src={appointment.clientAvatar}
                alt={appointment.clientName}
                className="w-full h-full object-cover opacity-85"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-transparent to-stone-950/40" />

              {/* Client Name Overlay */}
              <div className="absolute bottom-6 right-6 px-4 py-2 rounded-2xl bg-stone-900/80 backdrop-blur-md border border-white/10 text-white text-xs font-semibold flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>{appointment.clientName} (مراجع)</span>
              </div>
            </div>

            {/* Therapist Self-View Preview Box (Small Picture-in-Picture) */}
            <div className="absolute top-6 left-6 w-40 h-28 sm:w-48 sm:h-36 rounded-2xl bg-stone-900 border border-white/20 overflow-hidden shadow-2xl">
              {videoActive ? (
                <img
                  src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=400&auto=format&fit=crop"
                  alt="دکتر سارا محمدی"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-stone-400 text-xs">
                  دوربین خاموش
                </div>
              )}
              <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-lg bg-black/70 text-[10px] text-white">
                شما (روانشناس)
              </div>
            </div>
          </div>

          {/* Live Confidential Notes Side Drawer */}
          {showNotesDrawer && (
            <div className="w-full lg:w-96 bg-[#141513]/95 border-r border-white/10 p-5 flex flex-col justify-between overflow-y-auto space-y-4 flex-shrink-0">
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-white/10">
                  <h3 className="text-sm font-bold text-[#ECECE6] flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#8FA89B]" />
                    <span>یادداشت پرونده در حین جلسه</span>
                  </h3>
                  {notesSaved && (
                    <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      ذخیره شد
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-[#A2A59C]">
                  این یادداشت‌ها کاملاً محرمانه بوده و مراجع به آنها دسترسی ندارد.
                </p>

                <textarea
                  value={sessionNotes}
                  onChange={(e) => setSessionNotes(e.target.value)}
                  rows={14}
                  placeholder="ثبت مشاهدات بالینی، افکار مراجع، راهکارها و تکالیف تعیین‌شده..."
                  className="w-full p-3.5 rounded-2xl bg-white/5 border border-white/10 text-xs text-[#ECECE6] focus:outline-none focus:border-[#8FA89B] leading-relaxed resize-none shadow-2xs placeholder:text-[#A2A59C]/50"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-white/10">
                <button
                  onClick={handleSaveNotes}
                  className="w-full py-2.5 rounded-full bg-[#8FA89B] hover:bg-[#738A7E] text-[#141513] text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-[#8FA89B]/15"
                >
                  <Save className="w-4 h-4" />
                  <span>ذخیره موقت پرونده</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Call Controls Bar */}
        <div className="bg-[#141513] border-t border-white/10 px-6 py-4 flex items-center justify-center gap-4 z-10 flex-shrink-0">
          {/* Mute Mic */}
          <button
            onClick={() => setMicActive(!micActive)}
            className={`p-3.5 rounded-full transition-all cursor-pointer ${
              micActive
                ? 'bg-white/10 text-[#ECECE6] border border-white/10 hover:bg-white/20'
                : 'bg-rose-500 text-white shadow-md'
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
                ? 'bg-white/10 text-[#ECECE6] border border-white/10 hover:bg-white/20'
                : 'bg-rose-500 text-white shadow-md'
            }`}
            title={videoActive ? 'خاموش کردن دوربین' : 'روشن کردن دوربین'}
          >
            {videoActive ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
          </button>

          {/* End Call Button */}
          <button
            onClick={handleEndCall}
            className="px-6 py-3 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer"
          >
            <PhoneOff className="w-4 h-4" />
            <span>اتمام جلسه درمانی</span>
          </button>
        </div>
      </div>
    </div>
  );
};

