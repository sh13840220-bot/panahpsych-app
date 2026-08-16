import { TherapistProfile, Appointment, Client, Review, SystemNotification, Workshop } from '../types';

export const initialTherapistProfile: TherapistProfile = {
  id: 'dr-therapist',
  name: 'روانشناس',
  title: 'روان‌شناس و روان‌درمانگر',
  degree: '',
  experienceYears: 0,
  licenseNumber: '',
  specialties: [],
  avatar: '',
  panahStatus: 'فعال - سطح ارشد',
  bio: '',
  consultationFeeOnline: 0,
  consultationFeeInPerson: 0,
  rating: 0,
  reviewCount: 0,
  phone: '',
  email: '',
  location: '',
  isAvailableToday: true,
};

export const initialClients: Client[] = [];

export const initialAppointments: Appointment[] = [];

export const initialReviews: Review[] = [];

export const initialNotifications: SystemNotification[] = [];

export const initialWorkshops: Workshop[] = [];




