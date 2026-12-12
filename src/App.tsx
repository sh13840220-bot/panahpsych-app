import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://acacyggmexbcbuggzwba.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjYWN5Z2dtZXhiY2J1Z2d6d2JhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYxMDIxOTcsImV4cCI6MjEwMTY3ODE5N30.OKsIKwfIN7c9KhAfnUKhrntONeOWFNRANJ65HZnSNBc';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { detectSessionInUrl: false }
});

import type { Appointment, AppointmentStatus } from './types';
import { Portal } from './components/Portal';
import { OnlineSessionModal } from './components/OnlineSessionModal';
import { AppointmentNotesModal } from './components/AppointmentNotesModal';
export default function App() {
  const [pendingUser, setPendingUser] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  // Navigation & UI state
  const [email,setEmail] = useState('');
  const [userName, setUserName] = useState<string>('روانشناس');
  const [loading, setLoading] = useState<boolean>(true);
  const [accessDenied, setAccessDenied] = useState<boolean>(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('panah_theme') as 'dark' | 'light') || 'dark';
  });

  useEffect(() => {
    localStorage.setItem('panah_theme', theme);
    if (theme === 'light') {
      document.documentElement.classList.add('light-theme');
    } else {
      document.documentElement.classList.remove('light-theme');
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  useEffect(() => {
    let redirectTimer: number | undefined;

    async function denyAccess() {
      try {
        await supabase.auth.signOut();
      } catch {
        // The redirect still proceeds if clearing a stale session fails.
      }

      setAccessDenied(true);
      setLoading(false);
      redirectTimer = window.setTimeout(() => {
        window.location.replace('https://panahpsych.ir');
      }, 2800);
    }

    async function handleAuth() {
      try {
        const hash = window.location.hash;
        const params = new URLSearchParams(hash.replace('#', '?'));
        const accessToken = params.get('access_token');
        const refreshToken = params.get('refresh_token');
        const handoffType = params.get('type');

        if (hash) {
          if (!accessToken || !refreshToken || handoffType !== 'colleague') {
            await denyAccess();
            return;
          }

          const { error: sessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });

          window.history.replaceState(null, '', window.location.pathname);

          if (sessionError) {
            await denyAccess();
            return;
          }
        }

        const { data: { session } } = await supabase.auth.getSession();

        if (!session) {
          await denyAccess();
          return;
        }

        const { data: psychologist, error: authorizationError } = await supabase
          .from('psychologists')
          .select('id, full_name, status, must_change_password')
          .eq('id', session.user.id)
          .eq('status', 'active')
          .maybeSingle();

        if (authorizationError || !psychologist) {
          await denyAccess();
          return;
        }

        setPendingUser(psychologist.must_change_password ? psychologist.id : null);
        const name = psychologist.full_name || session.user.email || 'روانشناس';
        setUserName(name);
        setEmail(session.user.email || '');
        setLoading(false);
      } catch (err) {
        console.error('Error handling auth session:', err);
        await denyAccess();
      }
    }

    handleAuth();

    return () => {
      if (redirectTimer) window.clearTimeout(redirectTimer);
    };
  }, []);

  const [complete,setComplete]=useState(false);
  // Domain Data State
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [ready,setReady] = useState(false);
  const [scheduleMessage, setScheduleMessage] = useState('');
  useEffect(() => {
    if (!complete || loading || accessDenied || pendingUser) return;
    let active = true;
    async function refresh() {
      const { data, error } = await supabase.from('appointment_slots')
        .select('id,client_id,client_name,starts_at,kind,status,clinical_notes,duration_minutes,visit_offices(name)')
        .not('client_id', 'is', null).order('starts_at');
      if (!active) return;
      if (error) { setScheduleMessage('دریافت نوبت‌ها ممکن نشد.'); return; }
      setReady(true);
      setAppointments(data.map(row => ({
        startsAt: row.starts_at, id: row.id, clientId: row.client_id, clientName: row.client_name,
        clientAvatar: '', clientPhone: '', date: new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(row.starts_at)),
        time: new Date(row.starts_at).toLocaleTimeString('fa-IR', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit' }),
        type: row.kind, status: row.status, clinicalNotes: row.clinical_notes, durationMinutes: row.duration_minutes, officeName: (row.visit_offices as unknown as { name: string } | null)?.name
      })));
    }
    void refresh();
    const timer = window.setInterval(refresh, 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, [complete, loading, accessDenied, pendingUser]);

  // Modals
  const [activeOnlineSession, setActiveOnlineSession] = useState<Appointment | null>(null);
  const [activeNotesAppointment, setActiveNotesAppointment] = useState<Appointment | null>(null);

  const handleCompleteSession = async (aptId: string, notes: string) => {
    const { error, data } = await supabase.from('appointment_slots').update({ status: 'completed', clinical_notes: notes }).eq('id', aptId).select('id').single();
    if (error || !data) { setScheduleMessage('ذخیره تغییرات ممکن نشد.'); return; }
    setAppointments(prev =>
      prev.map(a => (a.id === aptId ? { ...a, status: 'completed', clinicalNotes: notes } : a))
    );
  };

  const handleSaveAppointmentNotes = async (aptId: string, notes: string) => {
    const { error, data } = await supabase.from('appointment_slots').update({ clinical_notes: notes }).eq('id', aptId).select('id').single();
    if (error || !data) { setScheduleMessage('ذخیره تغییرات ممکن نشد.'); return; }
    setAppointments(prev =>
      prev.map(a => (a.id === aptId ? { ...a, clinicalNotes: notes } : a))
    );
  };

  const handleUpdateAppointmentStatus = async (aptId: string, newStatus: AppointmentStatus) => {
    const { error, data } = await supabase.from('appointment_slots').update({ status: newStatus }).eq('id', aptId).select('id').single();
    if (error || !data) { setScheduleMessage('ذخیره تغییرات ممکن نشد.'); return; }
    setAppointments(prev =>
      prev.map(a => (a.id === aptId ? { ...a, status: newStatus } : a))
    );
  };

  const handleLogout = async () => {
    try {
      const storageKey = 'sb-acacyggmexbcbuggzwba-auth-token';
      localStorage.removeItem(storageKey);
    } catch (e) {
      console.error(e);
    }
    window.location.href = 'https://panahpsych.ir';
  };

  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingPassword || !pendingUser) return;
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get('password'));
    if (password !== fields.get('repeat')) {
      setPasswordError('دو رمز با هم فرق دارند.');
      return;
    }
    setSavingPassword(true);
    setPasswordError('');
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.id !== pendingUser) {
        window.location.reload();
        return;
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setPasswordError(error.code === 'same_password' ? 'رمز جدید باید با رمز اولیه فرق داشته باشد.' : 'رمز تغییر نکرد. یک رمز قوی‌تر انتخاب کنید یا دوباره وارد شوید.');
        return;
      }
      window.location.reload();
    } catch {
      setPasswordError('ارتباط برقرار نشد. صفحه را دوباره باز کنید.');
    } finally {
      setSavingPassword(false);
    }
  }

  if (pendingUser && !loading && !accessDenied) {
    return (
      <main dir="rtl" className="min-h-screen grid place-items-center bg-[#47443E] p-5 text-[#373932]">
        <form onSubmit={changePassword} className="w-full max-w-md rounded-3xl bg-[#F8F5EF] p-7 space-y-5">
          <h1 className="text-xl font-bold">تغییر رمز اولیه</h1>
          <p>برای ورود به پنل پناه، رمز شخصی خود را با حداقل ۱۰ کاراکتر انتخاب کنید.</p>
          {['password', 'repeat'].map(field => (
            <label key={field} className="block">
              {field === 'password' ? 'رمز جدید' : 'تکرار رمز جدید'}
              <input className="mt-2 block w-full rounded-xl border bg-white p-3" dir="ltr"
                type="password" autoComplete="new-password" name={field} required minLength={10} />
            </label>
          ))}
          {passwordError && <p role="alert" className="text-red-800">{passwordError}</p>}
          <button type="submit" disabled={savingPassword} className="w-full rounded-xl bg-[#405542] text-white py-3">
            {savingPassword ? 'در حال ثبت…' : 'ذخیره رمز و ورود به پنل'}
          </button>
          <button type="button" disabled={savingPassword} onClick={handleLogout}>خروج از حساب</button>
        </form>
      </main>
    );
  }

  if (accessDenied) {
    return (
      <div
        dir="rtl"
        role="alert"
        className="min-h-screen bg-[#47443E] text-[#F8F5EF] flex items-center justify-center font-['AbarLow','AbarMid',sans-serif] p-8 text-center"
      >
        <div className="w-full max-w-md rounded-3xl border border-[#A3B69A]/30 bg-[#F8F5EF]/10 p-8 shadow-2xl backdrop-blur-xl">
          <h1 className="mb-3 text-2xl font-bold">ورود شما به این بخش مجاز نیست!</h1>
          <p className="text-sm leading-7 text-[#F8F5EF]/80">
            به صفحه اصلی هدایت می‌شوید...
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div dir="rtl" className="min-h-screen bg-[#47443E] text-[#F8F5EF] flex items-center justify-center font-['AbarLow','AbarMid',sans-serif] p-8 text-center text-sm">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-[#A3B69A] border-t-transparent rounded-full animate-spin" />
          <span>در حال بارگذاری پنل...</span>
        </div>
      </div>
    );
  }

  return (
    <div 
      dir="rtl" 
      className={`min-h-screen font-['AbarLow','AbarMid',sans-serif] flex flex-col relative overflow-x-hidden transition-colors duration-300 ${
        theme === 'light' 
          ? 'bg-[#E2E4DD] text-[#20301E]' 
          : 'bg-[#47443E] text-[#F8F5EF]'
      }`}
    >
      <Portal onComplete={setComplete} client={supabase} name={userName} email={email} theme={theme} toggle={handleToggleTheme}
        logout={handleLogout} appointments={appointments} ready={ready} message={scheduleMessage}
        dismiss={()=>setScheduleMessage('')} notes={setActiveNotesAppointment} start={setActiveOnlineSession}
        update={handleUpdateAppointmentStatus}/>
      {/* Global Modals */}
      {activeOnlineSession && (
        <OnlineSessionModal
          appointment={activeOnlineSession}
          onClose={() => setActiveOnlineSession(null)}
          onCompleteSession={handleCompleteSession}
        />
      )}

      {activeNotesAppointment && (
        <AppointmentNotesModal
          appointment={activeNotesAppointment}
          onClose={() => setActiveNotesAppointment(null)}
          onSaveNotes={handleSaveAppointmentNotes}
        />
      )}


    </div>
  );
}

