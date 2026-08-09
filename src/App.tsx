import React, { useState } from 'react';
import { NavTab, Appointment, AppointmentStatus, Client, Review, SystemNotification, TherapistProfile } from './types';
import { 
  initialTherapistProfile, 
  initialAppointments, 
  initialClients, 
  initialReviews, 
  initialNotifications 
} from './data/mockData';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { AppointmentsView } from './components/AppointmentsView';
import { ClientsView } from './components/ClientsView';
import { ReviewsView } from './components/ReviewsView';
import { ProfileView } from './components/ProfileView';
import { SettingsView } from './components/SettingsView';
import { OnlineSessionModal } from './components/OnlineSessionModal';
import { AppointmentNotesModal } from './components/AppointmentNotesModal';
import { NewAppointmentModal } from './components/NewAppointmentModal';
import { Footer } from './components/Footer';

export default function App() {
  // Navigation & UI state
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');

  // Domain Data State
  const [therapist, setTherapist] = useState<TherapistProfile>(initialTherapistProfile);
  const [appointments, setAppointments] = useState<Appointment[]>(initialAppointments);
  const [clients, setClients] = useState<Client[]>(initialClients);
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [notifications, setNotifications] = useState<SystemNotification[]>(initialNotifications);

  // Modals
  const [activeOnlineSession, setActiveOnlineSession] = useState<Appointment | null>(null);
  const [activeNotesAppointment, setActiveNotesAppointment] = useState<Appointment | null>(null);
  const [showNewAppointmentModal, setShowNewAppointmentModal] = useState(false);

  // Upcoming count for badge
  const todayUpcomingCount = appointments.filter(
    a => a.date === '۱۴۰۳/۰۵/۲۰' && (a.status === 'confirmed' || a.status === 'pending')
  ).length;

  // Handlers
  const handleStartOnlineSession = (apt: Appointment) => {
    setActiveOnlineSession(apt);
  };

  const handleCompleteSession = (aptId: string, notes: string) => {
    setAppointments(prev =>
      prev.map(a => (a.id === aptId ? { ...a, status: 'completed', clinicalNotes: notes } : a))
    );
  };

  const handleOpenNotesModal = (apt: Appointment) => {
    setActiveNotesAppointment(apt);
  };

  const handleSaveAppointmentNotes = (aptId: string, notes: string) => {
    setAppointments(prev =>
      prev.map(a => (a.id === aptId ? { ...a, clinicalNotes: notes } : a))
    );
  };

  const handleUpdateAppointmentStatus = (aptId: string, newStatus: AppointmentStatus) => {
    setAppointments(prev =>
      prev.map(a => (a.id === aptId ? { ...a, status: newStatus } : a))
    );
  };

  const handleUpdateClientNotes = (clientId: string, newNotes: string) => {
    setClients(prev =>
      prev.map(c => (c.id === clientId ? { ...c, confidentialNotes: newNotes } : c))
    );
  };

  const handleTogglePinReview = (reviewId: string) => {
    setReviews(prev =>
      prev.map(r => (r.id === reviewId ? { ...r, isPinned: !r.isPinned } : r))
    );
  };

  const handleAddReplyToReview = (reviewId: string, replyText: string) => {
    setReviews(prev =>
      prev.map(r => (r.id === reviewId ? { ...r, therapistReply: replyText } : r))
    );
  };

  const handleMarkNotificationRead = (notifId: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === notifId ? { ...n, isRead: true } : n))
    );
  };

  const handleAddAppointment = (newAptData: Omit<Appointment, 'id'>) => {
    const newApt: Appointment = {
      ...newAptData,
      id: `apt-${Date.now()}`
    };
    setAppointments(prev => [newApt, ...prev]);
  };

  const handleUpdateProfile = (updated: Partial<TherapistProfile>) => {
    setTherapist(prev => ({ ...prev, ...updated }));
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#141513] text-[#ECECE6] font-['Vazirmatn',sans-serif] flex flex-col relative overflow-x-hidden">
      {/* Background Ambient Dark Blobs */}
      <div className="fixed -top-32 -right-32 w-[32rem] h-[32rem] bg-[#8FA89B]/10 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="fixed -bottom-32 -left-32 w-[36rem] h-[36rem] bg-[#738A7E]/8 rounded-full blur-[140px] pointer-events-none -z-10" />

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
      />

      {/* Main View Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 pt-24 pb-8">
        {currentTab === 'dashboard' && (
          <DashboardView
            therapist={therapist}
            appointments={appointments}
            clients={clients}
            reviews={reviews}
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

        {currentTab === 'reviews' && (
          <ReviewsView
            reviews={reviews}
            onTogglePinReview={handleTogglePinReview}
            onAddReplyToReview={handleAddReplyToReview}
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

      {showNewAppointmentModal && (
        <NewAppointmentModal
          clients={clients}
          onClose={() => setShowNewAppointmentModal(false)}
          onAddAppointment={handleAddAppointment}
        />
      )}
    </div>
  );
}

