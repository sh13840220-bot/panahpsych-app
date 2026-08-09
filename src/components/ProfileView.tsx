import React, { useState } from 'react';
import { 
  UserCircle, 
  Award, 
  Briefcase, 
  ShieldCheck, 
  MapPin, 
  Phone, 
  Mail, 
  Edit3, 
  Save, 
  Sparkles, 
  CheckCircle2,
  Coins
} from 'lucide-react';
import { TherapistProfile } from '../types';

interface ProfileViewProps {
  therapist: TherapistProfile;
  onUpdateProfile: (updated: Partial<TherapistProfile>) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  therapist,
  onUpdateProfile
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [bioText, setBioText] = useState(therapist.bio);
  const [onlineFee, setOnlineFee] = useState(therapist.consultationFeeOnline);
  const [inPersonFee, setInPersonFee] = useState(therapist.consultationFeeInPerson);
  const [locationText, setLocationText] = useState(therapist.location);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = () => {
    onUpdateProfile({
      bio: bioText,
      consultationFeeOnline: onlineFee,
      consultationFeeInPerson: inPersonFee,
      location: locationText
    });
    setIsEditing(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Save Toast Notification */}
      {savedSuccess && (
        <div className="glass-panel rounded-2xl p-4 border border-emerald-500/30 text-emerald-300 font-semibold text-xs flex items-center justify-between animate-in fade-in slide-in-from-top duration-200 bg-emerald-500/10">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>پروفایل حرفه‌ای شما در پناه با موفقیت به‌روزرسانی گردید.</span>
          </div>
        </div>
      )}

      {/* Main Glass Header Card */}
      <div className="glass-panel rounded-[28px] p-6 md:p-8 relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
          <img
            src={therapist.avatar}
            alt={therapist.name}
            className="w-28 h-28 md:w-32 md:h-32 rounded-[28px] object-cover border-2 border-white/10 shadow-sm flex-shrink-0"
          />

          <div className="space-y-2 text-center md:text-right flex-1">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <h2 className="text-2xl font-bold text-[#ECECE6]">{therapist.name}</h2>
              <span className="text-xs px-3 py-1 rounded-full bg-[#8FA89B]/20 text-[#8FA89B] font-semibold flex items-center gap-1 border border-[#8FA89B]/30">
                <ShieldCheck className="w-3.5 h-3.5 text-[#8FA89B]" />
                {therapist.panahStatus}
              </span>
            </div>

            <p className="text-sm font-semibold text-[#8FA89B]">{therapist.title}</p>
            <p className="text-xs text-[#A2A59C]">{therapist.degree}</p>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 pt-2 text-xs text-[#A2A59C]">
              <div className="flex items-center gap-1 font-medium">
                <Briefcase className="w-3.5 h-3.5 text-[#8FA89B]" />
                <span>سابقه کاری: {therapist.experienceYears} سال</span>
              </div>
              <span>•</span>
              <div className="flex items-center gap-1 font-medium">
                <Award className="w-3.5 h-3.5 text-[#8FA89B]" />
                <span>شماره نظام روان‌شناسی: {therapist.licenseNumber}</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              if (isEditing) handleSave();
              else setIsEditing(true);
            }}
            className="px-6 py-2.5 rounded-full bg-[#8FA89B] hover:bg-[#738A7E] text-[#141513] text-xs font-bold shadow-md shadow-[#8FA89B]/15 transition-all flex items-center gap-2 cursor-pointer self-stretch md:self-auto justify-center"
          >
            {isEditing ? (
              <>
                <Save className="w-4 h-4" />
                <span>ذخیره تغییرات</span>
              </>
            ) : (
              <>
                <Edit3 className="w-4 h-4" />
                <span>ویرایش اطلاعات</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Grid: Bio & Specialties vs Fees & Contact */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column (2 cols): Bio & Specialties */}
        <div className="md:col-span-2 space-y-6">
          {/* Bio Section */}
          <div className="glass-panel rounded-[28px] p-6 space-y-3">
            <h3 className="text-sm font-bold text-[#ECECE6] flex items-center gap-2">
              <UserCircle className="w-4 h-4 text-[#8FA89B]" />
              <span>درباره و رویکرد درمانی</span>
            </h3>

            {isEditing ? (
              <textarea
                value={bioText}
                onChange={(e) => setBioText(e.target.value)}
                rows={5}
                className="w-full p-3.5 rounded-2xl bg-[#141513] border border-[#8FA89B]/40 text-xs text-[#ECECE6] focus:outline-none leading-relaxed"
              />
            ) : (
              <p className="text-xs text-[#ECECE6] leading-relaxed whitespace-pre-line">
                {therapist.bio}
              </p>
            )}
          </div>

          {/* Specialties Badges */}
          <div className="glass-panel rounded-[28px] p-6 space-y-3">
            <h3 className="text-sm font-bold text-[#ECECE6] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#8FA89B]" />
              <span>حوزه‌های تخصصی مشاوره</span>
            </h3>

            <div className="flex flex-wrap gap-2 pt-1">
              {therapist.specialties.map((spec, i) => (
                <span
                  key={i}
                  className="px-3.5 py-1.5 rounded-2xl bg-white/5 border border-white/10 text-xs text-[#ECECE6] font-medium"
                >
                  {spec}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column (1 col): Fees & Location */}
        <div className="space-y-6">
          {/* Consultation Fees Card */}
          <div className="glass-panel rounded-[28px] p-6 space-y-4">
            <h3 className="text-sm font-bold text-[#ECECE6] flex items-center gap-2">
              <Coins className="w-4 h-4 text-[#8FA89B]" />
              <span>تعرفه جلسات درمانی (ریال)</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                <span className="text-[#A2A59C] font-medium block">مشاوره آنلاین تصویری (۵۰ دقیقه):</span>
                {isEditing ? (
                  <input
                    type="number"
                    value={onlineFee}
                    onChange={(e) => setOnlineFee(Number(e.target.value))}
                    className="w-full p-2 rounded-xl bg-[#141513] border border-[#8FA89B]/40 font-bold text-[#ECECE6]"
                  />
                ) : (
                  <p className="font-bold text-[#ECECE6] text-sm">{onlineFee.toLocaleString('fa-IR')} ریال</p>
                )}
              </div>

              <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                <span className="text-[#A2A59C] font-medium block">مشاوره حضوری مطب (۵۰ دقیقه):</span>
                {isEditing ? (
                  <input
                    type="number"
                    value={inPersonFee}
                    onChange={(e) => setInPersonFee(Number(e.target.value))}
                    className="w-full p-2 rounded-xl bg-[#141513] border border-[#8FA89B]/40 font-bold text-[#ECECE6]"
                  />
                ) : (
                  <p className="font-bold text-[#ECECE6] text-sm">{inPersonFee.toLocaleString('fa-IR')} ریال</p>
                )}
              </div>
            </div>
          </div>

          {/* Location & Contact Card */}
          <div className="glass-panel rounded-[28px] p-6 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-[#ECECE6] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#8FA89B]" />
              <span>آدرس مطب و اطلاعات تماس</span>
            </h3>

            {isEditing ? (
              <textarea
                value={locationText}
                onChange={(e) => setLocationText(e.target.value)}
                rows={2}
                className="w-full p-2 rounded-xl bg-[#141513] border border-[#8FA89B]/40 text-xs text-[#ECECE6]"
              />
            ) : (
              <p className="p-3 rounded-2xl bg-white/5 border border-white/10 text-[#ECECE6] leading-relaxed">
                {therapist.location}
              </p>
            )}

            <div className="space-y-1.5 pt-2 text-[#A2A59C]">
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#8FA89B]" />
                <span>تلفن تماس: {therapist.phone}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#8FA89B]" />
                <span>ایمیل کاری: {therapist.email}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

