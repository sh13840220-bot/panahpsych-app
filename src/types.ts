export type SessionType = 'online' | 'in_person' | 'phone';

export type AppointmentStatus = 'confirmed' | 'pending' | 'completed' | 'canceled';

export type ClientStatus = 'active' | 'completed' | 'paused';

export type NavTab = 'dashboard' | 'appointments' | 'clients' | 'workshops' | 'profile' | 'settings' | 'availability';

export interface WorkshopParticipant {
  id: string;
  name: string;
  phone: string;
  email?: string;
  universityOrField?: string;
  registeredAt: string;
  status: 'confirmed' | 'pending';
}

export interface Workshop {
  id: string;
  title: string;
  instructorName: string;
  instructorTitle?: string;
  date: string; // e.g., '۱۴۰۳/۰۶/۱۵'
  time: string; // e.g., '۱۶:۰۰ تا ۱۹:۰۰'
  durationHours: number;
  capacity: number;
  registeredCount: number;
  price: number; // 0 for free
  format: 'online' | 'in_person';
  locationOrLink?: string;
  targetAudience: string;
  description: string;
  prerequisites?: string;
  createdAt: string;
  isPublished: boolean;
  participants: WorkshopParticipant[];
}

export interface TherapistProfile {
  id: string;
  name: string;
  title: string;
  degree: string;
  experienceYears: number;
  licenseNumber: string;
  specialties: string[];
  avatar: string;
  panahStatus: 'فعال - سطح ارشد' | 'فعال - آزمایشی' | 'در حال بررسی';
  bio: string;
  consultationFeeOnline: number;
  consultationFeeInPerson: number;
  rating: number;
  reviewCount: number;
  phone: string;
  email: string;
  location: string;
  isAvailableToday: boolean;
}

export interface Appointment {
  startsAt?: string;
  id: string;
  clientId: string;
  clientName: string;
  clientAvatar: string;
  clientPhone: string;
  date: string; // e.g., '۱۴۰۳/۰۵/۲۰'
  time: string; // e.g., '۱۴:۳۰'
  type: SessionType;
  status: AppointmentStatus;
  clientNotes?: string;
  clinicalNotes?: string;
  officeName?: string;
  durationMinutes: number;
  roomUrl?: string;
  sessionNumber?: number;
}

export interface Client {
  id: string;
  name: string;
  avatar: string;
  phone: string;
  email?: string;
  age?: number;
  gender?: string;
  lastSessionDate: string;
  totalSessions: number;
  mainConcern: string;
  status: ClientStatus;
  confidentialNotes?: string;
  initialAssessment?: string;
  emergencyContact?: string;
}

export interface Review {
  id: string;
  clientDisplayName: string;
  date: string;
  rating: number; // 1 to 5
  comment: string;
  sessionType: SessionType;
  isPinned?: boolean;
  therapistReply?: string;
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  date: string;
  isRead: boolean;
  type: 'appointment' | 'system' | 'review';
}
