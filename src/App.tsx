import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://acacyggmexbcbuggzwba.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjYWN5Z2dtZXhiY2J1Z2d6d2JhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYxMDIxOTcsImV4cCI6MjEwMTY3ODE5N30.OKsIKwfIN7c9KhAfnUKhrntONeOWFNRANJ65HZnSNBc';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { detectSessionInUrl: false }
});

import { NavTab, Appointment, AppointmentStatus, Client, SystemNotification, TherapistProfile, Workshop, WorkshopParticipant } from './types';
import { 
  initialTherapistProfile, 
  initialClients, 
  initialNotifications,
  initialWorkshops
} from './data/mockData';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { AppointmentsView } from './components/AppointmentsView';
import { ClientsView } from './components/ClientsView';
import { WorkshopsView } from './components/WorkshopsView';
import { ProfileView } from './components/ProfileView';
import { SettingsView } from './components/SettingsView';
import { OnlineSessionModal } from './components/OnlineSessionModal';
import { AppointmentNotesModal } from './components/AppointmentNotesModal';
import { Footer } from './components/Footer';

export default function App() {
  // Navigation & UI state
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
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
          .select('id, full_name, status')
          .eq('id', session.user.id)
          .eq('status', 'active')
          .maybeSingle();

        if (authorizationError || !psychologist) {
          await denyAccess();
          return;
        }

        const name = psychologist.full_name || session.user.email || 'روانشناس';
        setUserName(name);
        setTherapist(prev => ({ ...prev, name }));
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

  // Domain Data State
  const [therapist, setTherapist] = useState<TherapistProfile>(initialTherapistProfile);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clients, setClients] = useState<Client[]>(initialClients);
  const [notifications, setNotifications] = useState<SystemNotification[]>(initialNotifications);
  const [workshops, setWorkshops] = useState<Workshop[]>(initialWorkshops);

  const [scheduleMessage, setScheduleMessage] = useState('');
  useEffect(() => {
    if (loading || accessDenied) return;
    let active = true;
    async function refresh() {
      const { data, error } = await supabase.from('appointment_slots')
        .select('id,client_id,client_name,starts_at,kind,status,clinical_notes')
        .not('client_id', 'is', null).order('starts_at');
      if (!active) return;
      if (error) { setScheduleMessage('دریافت نوبت‌ها ممکن نشد.'); return; }
      setAppointments(data.map(row => ({
        id: row.id, clientId: row.client_id, clientName: row.client_name,
        clientAvatar: '', clientPhone: '', date: new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(row.starts_at)),
        time: new Date(row.starts_at).toLocaleTimeString('fa-IR', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit' }),
        type: row.kind, status: row.status, clinicalNotes: row.clinical_notes, durationMinutes: 60
      })));
    }
    void refresh();
    const timer = window.setInterval(refresh, 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, [loading, accessDenied]);

  // Modals
  const [activeOnlineSession, setActiveOnlineSession] = useState<Appointment | null>(null);
  const [activeNotesAppointment, setActiveNotesAppointment] = useState<Appointment | null>(null);
  const [showNewAppointmentModal, setShowNewAppointmentModal] = useState(false);

  // Upcoming count for badge
  const todayUpcomingCount = appointments.filter(
    a => a.date === new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()) && (a.status === 'confirmed' || a.status === 'pending')
  ).length;

  // Workshop Handlers
  const handleAddWorkshop = (newWs: Omit<Workshop, 'id' | 'createdAt' | 'registeredCount' | 'participants'>) => {
    const workshop: Workshop = {
      ...newWs,
      id: `ws-${Date.now()}`,
      createdAt: '۱۴۰۳/۰۵/۲۵',
      registeredCount: 0,
      participants: []
    };
    setWorkshops(prev => [workshop, ...prev]);
  };

  const handleRegisterParticipant = (workshopId: string, pData: Omit<WorkshopParticipant, 'id' | 'registeredAt' | 'status'>) => {
    const newP: WorkshopParticipant = {
      ...pData,
      id: `part-${Date.now()}`,
      registeredAt: '۱۴۰۳/۰۵/۲۵',
      status: 'confirmed'
    };
    setWorkshops(prev => prev.map(w => {
      if (w.id === workshopId) {
        return {
          ...w,
          registeredCount: w.registeredCount + 1,
          participants: [newP, ...w.participants]
        };
      }
      return w;
    }));
  };

  // Handlers
  const handleStartOnlineSession = (apt: Appointment) => {
    setActiveOnlineSession(apt);
  };

  const handleCompleteSession = async (aptId: string, notes: string) => {
    const { error, data } = await supabase.from('appointment_slots').update({ status: 'completed', clinical_notes: notes }).eq('id', aptId).select('id').single();
    if (error || !data) { setScheduleMessage('ذخیره تغییرات ممکن نشد.'); return; }
    setAppointments(prev =>
      prev.map(a => (a.id === aptId ? { ...a, status: 'completed', clinicalNotes: notes } : a))
    );
  };

  const handleOpenNotesModal = (apt: Appointment) => {
    setActiveNotesAppointment(apt);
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

  const handleUpdateClientNotes = (clientId: string, newNotes: string) => {
    setClients(prev =>
      prev.map(c => (c.id === clientId ? { ...c, confidentialNotes: newNotes } : c))
    );
  };

  const handleMarkNotificationRead = (notifId: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === notifId ? { ...n, isRead: true } : n))
    );
  };

  async function publishTime(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const starts = new Date(String(values.get('day')) + 'T' + String(values.get('hour')) + ':00:00+03:30');
    if (!(starts.getTime() > Date.now())) { setScheduleMessage('یک زمان آینده انتخاب کنید.'); return; }
    const { error } = await supabase.from('appointment_slots').insert({ starts_at: starts.toISOString(), kind: values.get('kind') });
    setScheduleMessage(error ? 'ثبت زمان ممکن نشد. ممکن است این ساعت قبلاً ثبت شده باشد.' : 'زمان آزاد برای مراجعان منتشر شد.');
    if (!error) setShowNewAppointmentModal(false);
  }

  const handleUpdateProfile = (updated: Partial<TherapistProfile>) => {
    setTherapist(prev => ({ ...prev, ...updated }));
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
      {/* Background Ambient Blobs */}
      <div className={`fixed -top-32 -right-32 w-[32rem] h-[32rem] rounded-full blur-[120px] pointer-events-none -z-10 transition-colors ${
        theme === 'light' ? 'bg-[#7D8B70]/15' : 'bg-[#A3B69A]/10'
      }`} />
      <div className={`fixed -bottom-32 -left-32 w-[36rem] h-[36rem] rounded-full blur-[140px] pointer-events-none -z-10 transition-colors ${
        theme === 'light' ? 'bg-[#B6C1A8]/30' : 'bg-[#A3B69A]/8'
      }`} />

      {/* Unified Minimalist Header */}
      <Header
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        therapist={therapist}
        upcomingCount={todayUpcomingCount}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onOpenNewAppointmentModal={() => setShowNewAppointmentModal(true)}
        onSearchChange={setSearchQuery}
        searchQuery={searchQuery}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onLogout={handleLogout}
      />

      {/* Main View Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 pt-24 pb-8">
        <p role="status">{scheduleMessage}</p>
        {showNewAppointmentModal && <form className="p-4 space-x-3" onSubmit={publishTime}>
          <label>روز جلسه <input required name="day" type="date" /></label>
          <label>ساعت شروع به وقت تهران <select name="hour">{Array.from({ length: 24 }, (_, i) => <option key={i} value={String(i).padStart(2, '0')}>{i}:۰۰</option>)}</select></label>
          <label>نوع جلسه <select name="kind"><option value="online">آنلاین</option><option value="in_person">حضوری</option></select></label>
          <button>انتشار زمان یک‌ساعته</button>
          <button type="button" onClick={() => setShowNewAppointmentModal(false)}>بستن</button>
        </form>}
        {currentTab === 'dashboard' && (
          <DashboardView
            userName={userName}
            therapist={therapist}
            appointments={appointments}
            clients={clients}
            onNavigateTab={setCurrentTab}
            onStartOnlineSession={handleStartOnlineSession}
            onOpenNotesModal={handleOpenNotesModal}
            onUpdateStatus={handleUpdateAppointmentStatus}
          />
        )}

        {currentTab === 'appointments' && (
          <AppointmentsView
            appointments={appointments}
            onStartOnlineSession={handleStartOnlineSession}
            onOpenNotesModal={handleOpenNotesModal}
            onUpdateStatus={handleUpdateAppointmentStatus}
            onOpenNewAppointmentModal={() => setShowNewAppointmentModal(true)}
            searchQuery={searchQuery}
          />
        )}

        {currentTab === 'clients' && (
          <ClientsView
            clients={clients}
            onUpdateClientNotes={handleUpdateClientNotes}
            searchQuery={searchQuery}
          />
        )}

        {currentTab === 'workshops' && (
          <WorkshopsView
            workshops={workshops}
            therapist={therapist}
            onAddWorkshop={handleAddWorkshop}
            onRegisterParticipant={handleRegisterParticipant}
            searchQuery={searchQuery}
          />
        )}

        {currentTab === 'profile' && (
          <ProfileView
            therapist={therapist}
            onUpdateProfile={handleUpdateProfile}
          />
        )}

        {currentTab === 'settings' && (
          <SettingsView />
        )}
      </main>

      <Footer />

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

