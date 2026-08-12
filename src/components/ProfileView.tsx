import React, { useState, useRef } from 'react';
import { 
  UserCircle, 
  User,
  Upload,
  Camera,
  Trash2,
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Editable Profile States
  const [avatarUrl, setAvatarUrl] = useState(therapist.avatar || '');
  const [nameText, setNameText] = useState(therapist.name || 'روانشناس');
  const [titleText, setTitleText] = useState(therapist.title || 'روان‌شناس و روان‌درمانگر');
  const [degreeText, setDegreeText] = useState(therapist.degree || '');
  const [licenseText, setLicenseText] = useState(therapist.licenseNumber || '');
  const [experienceNum, setExperienceNum] = useState(therapist.experienceYears || 0);
  const [phoneText, setPhoneText] = useState(therapist.phone || '');
  const [emailText, setEmailText] = useState(therapist.email || '');
  const [bioText, setBioText] = useState(therapist.bio || '');
  const [onlineFee, setOnlineFee] = useState(therapist.consultationFeeOnline || 0);
  const [inPersonFee, setInPersonFee] = useState(therapist.consultationFeeInPerson || 0);
  const [locationText, setLocationText] = useState(therapist.location || '');
  const [specialtiesText, setSpecialtiesText] = useState(therapist.specialties ? therapist.specialties.join('، ') : '');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = () => {
    const finalPhone = phoneText.trim() === '' ? 'وارد نشده' : phoneText.trim();
    const finalEmail = emailText.trim() === '' ? 'وارد نشده' : emailText.trim();
    const finalSpecialties = specialtiesText
      .split(/[,،]/)
      .map((s) => s.trim())
      .filter(Boolean);

    onUpdateProfile({
      avatar: avatarUrl,
      name: nameText,
      title: titleText,
      degree: degreeText,
      licenseNumber: licenseText,
      experienceYears: Number(experienceNum),
      phone: finalPhone,
      email: finalEmail,
      bio: bioText,
      consultationFeeOnline: Number(onlineFee),
      consultationFeeInPerson: Number(inPersonFee),
      location: locationText,
      specialties: finalSpecialties,
    });
    setPhoneText(finalPhone);
    setEmailText(finalEmail);
    setIsEditing(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('حجم تصویر نباید بیشتر از ۵ مگابایت باشد.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setAvatarUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setAvatarUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Save Toast Notification */}
      {savedSuccess && (
        <div className="glass-panel rounded-2xl p-4 border border-[#A3B69A]/30 text-[#D3DDD0] font-semibold text-xs flex items-center justify-between animate-in fade-in slide-in-from-top duration-200 bg-[#A3B69A]/10">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#A3B69A]" />
            <span>اطلاعات پروفایل با موفقیت به‌روزرسانی گردید.</span>
          </div>
        </div>
      )}

      {/* Main Glass Header Card */}
      <div className="glass-panel rounded-[28px] p-6 md:p-8 relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
          
          {/* Avatar Container & Upload Control */}
          <div className="flex flex-col items-center gap-2 flex-shrink-0">
            <div className="relative w-28 h-28 md:w-32 md:h-32 rounded-[28px] overflow-hidden border-2 border-white/20 bg-white/10 shadow-xs flex items-center justify-center group">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={nameText}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-[#D3DDD0] gap-1 p-2 text-center">
                  <User className="w-12 h-12 stroke-[1.5]" />
                  <span className="text-[10px] text-[#D8D2C8]">تصویر پروفایل</span>
                </div>
              )}

              {/* Upload Overlay in Edit Mode */}
              {isEditing && (
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center text-white text-xs cursor-pointer transition-opacity opacity-90 hover:opacity-100 gap-1"
                >
                  <Camera className="w-5 h-5 text-[#D3DDD0]" />
                  <span className="text-[11px] font-medium text-[#F8F5EF]">تغییر تصویر</span>
                </div>
              )}
            </div>

            {/* Hidden Input for File Upload */}
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />

            {/* Extra Controls during Edit mode */}
            {isEditing && (
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-[11px] text-[#F8F5EF] flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Upload className="w-3 h-3 text-[#D3DDD0]" />
                  <span>آپلود عکس</span>
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="px-2.5 py-1 rounded-xl bg-[#B69472]/20 hover:bg-[#B69472]/30 border border-[#B69472]/30 text-[11px] text-[#D8D2C8] flex items-center gap-1 cursor-pointer transition-colors"
                    title="حذف تصویر"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>حذف</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Profile Details Header */}
          <div className="space-y-3 text-center md:text-right flex-1 w-full">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              {isEditing ? (
                <input
                  type="text"
                  value={nameText}
                  onChange={(e) => setNameText(e.target.value)}
                  placeholder="نام و نام خانوادگی"
                  className="px-3 py-1.5 rounded-xl bg-[#5A564F] border border-[#A3B69A]/40 text-base font-bold text-[#F8F5EF]"
                />
              ) : (
                <h2 className="text-2xl font-bold text-[#F8F5EF]">{nameText}</h2>
              )}
              <span className="text-xs px-3 py-1 rounded-full bg-[#A3B69A]/20 text-[#D3DDD0] font-semibold flex items-center gap-1 border border-[#A3B69A]/30">
                <ShieldCheck className="w-3.5 h-3.5 text-[#A3B69A]" />
                {therapist.panahStatus}
              </span>
            </div>

            <div className="space-y-1">
              {isEditing ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={titleText}
                    onChange={(e) => setTitleText(e.target.value)}
                    placeholder="عنوان شغلی (مثلاً روان‌شناس بالینی)"
                    className="p-2 rounded-xl bg-[#5A564F] border border-[#A3B69A]/40 text-xs text-[#F8F5EF]"
                  />
                  <input
                    type="text"
                    value={degreeText}
                    onChange={(e) => setDegreeText(e.target.value)}
                    placeholder="مدرک تحصیلی"
                    className="p-2 rounded-xl bg-[#5A564F] border border-[#A3B69A]/40 text-xs text-[#F8F5EF]"
                  />
                </div>
              ) : (
                <>
                  <p className="text-sm font-semibold text-[#D3DDD0]">{titleText}</p>
                  <p className="text-xs text-[#D8D2C8]">{degreeText}</p>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 pt-2 text-xs text-[#D8D2C8]">
              {isEditing ? (
                <div className="flex flex-wrap items-center gap-3 w-full">
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-[#D8D2C8]">سابقه کاری (سال):</span>
                    <input
                      type="number"
                      value={experienceNum}
                      onChange={(e) => setExperienceNum(Number(e.target.value))}
                      className="w-16 p-1 rounded-xl bg-[#5A564F] border border-[#A3B69A]/40 text-xs text-[#F8F5EF]"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-[#D8D2C8]">شماره نظام:</span>
                    <input
                      type="text"
                      value={licenseText}
                      onChange={(e) => setLicenseText(e.target.value)}
                      className="w-28 p-1 rounded-xl bg-[#5A564F] border border-[#A3B69A]/40 text-xs text-[#F8F5EF]"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-1 font-medium">
                    <Briefcase className="w-3.5 h-3.5 text-[#D3DDD0]" />
                    <span>سابقه کاری: {experienceNum} سال</span>
                  </div>
                  <span>•</span>
                  <div className="flex items-center gap-1 font-medium">
                    <Award className="w-3.5 h-3.5 text-[#D3DDD0]" />
                    <span>شماره نظام روان‌شناسی: {licenseText}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Edit/Save Button */}
          <button
            onClick={() => {
              if (isEditing) handleSave();
              else setIsEditing(true);
            }}
            className="px-6 py-2.5 rounded-full bg-[#A3B69A] hover:opacity-90 text-[#47443E] text-xs font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer self-stretch md:self-auto justify-center flex-shrink-0"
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
            <h3 className="text-sm font-bold text-[#F8F5EF] flex items-center gap-2">
              <UserCircle className="w-4 h-4 text-[#D3DDD0]" />
              <span>درباره و رویکرد درمانی</span>
            </h3>

            {isEditing ? (
              <textarea
                value={bioText}
                onChange={(e) => setBioText(e.target.value)}
                placeholder="درباره خود، سوابق و رویکرد درمانی بنویسید..."
                rows={5}
                className="w-full p-3.5 rounded-2xl bg-[#5A564F] border border-[#A3B69A]/40 text-xs text-[#F8F5EF] focus:outline-none leading-relaxed placeholder:text-[#D8D2C8]/60"
              />
            ) : (
              <p className="text-xs text-[#D8D2C8] leading-relaxed whitespace-pre-line">
                {bioText || 'درباره و رویکرد درمانی وارد نشده است.'}
              </p>
            )}
          </div>

          {/* Specialties Badges */}
          <div className="glass-panel rounded-[28px] p-6 space-y-3">
            <h3 className="text-sm font-bold text-[#F8F5EF] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D3DDD0]" />
              <span>حوزه‌های تخصصی مشاوره</span>
            </h3>

            {isEditing ? (
              <input
                type="text"
                value={specialtiesText}
                onChange={(e) => setSpecialtiesText(e.target.value)}
                placeholder="تخصص‌ها را با کاما (،) جدا کنید (مثلاً: مشاوره فردی، زوج درمانی)"
                className="w-full p-3 rounded-2xl bg-[#5A564F] border border-[#A3B69A]/40 text-xs text-[#F8F5EF] focus:outline-none placeholder:text-[#D8D2C8]/60"
              />
            ) : therapist.specialties && therapist.specialties.length > 0 ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {therapist.specialties.map((spec, i) => (
                  <span
                    key={i}
                    className="px-3.5 py-1.5 rounded-2xl bg-white/5 border border-white/10 text-xs text-[#F8F5EF] font-medium"
                  >
                    {spec}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#D8D2C8]">موردی ثبت نشده است.</p>
            )}
          </div>
        </div>

        {/* Right Column (1 col): Fees & Location */}
        <div className="space-y-6">
          {/* Consultation Fees Card */}
          <div className="glass-panel rounded-[28px] p-6 space-y-4">
            <h3 className="text-sm font-bold text-[#F8F5EF] flex items-center gap-2">
              <Coins className="w-4 h-4 text-[#D3DDD0]" />
              <span>تعرفه جلسات درمانی (ریال)</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                <span className="text-[#D8D2C8] font-medium block">مشاوره آنلاین تصویری (۵۰ دقیقه):</span>
                {isEditing ? (
                  <input
                    type="number"
                    value={onlineFee}
                    onChange={(e) => setOnlineFee(Number(e.target.value))}
                    className="w-full p-2 rounded-xl bg-[#5A564F] border border-[#A3B69A]/40 font-bold text-[#F8F5EF]"
                  />
                ) : (
                  <p className="font-bold text-[#F8F5EF] text-sm">{onlineFee ? `${onlineFee.toLocaleString('fa-IR')} ریال` : 'تعیین نشده'}</p>
                )}
              </div>

              <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                <span className="text-[#D8D2C8] font-medium block">مشاوره حضوری مطب (۵۰ دقیقه):</span>
                {isEditing ? (
                  <input
                    type="number"
                    value={inPersonFee}
                    onChange={(e) => setInPersonFee(Number(e.target.value))}
                    className="w-full p-2 rounded-xl bg-[#5A564F] border border-[#A3B69A]/40 font-bold text-[#F8F5EF]"
                  />
                ) : (
                  <p className="font-bold text-[#F8F5EF] text-sm">{inPersonFee ? `${inPersonFee.toLocaleString('fa-IR')} ریال` : 'تعیین نشده'}</p>
                )}
              </div>
            </div>
          </div>

          {/* Location & Contact Card */}
          <div className="glass-panel rounded-[28px] p-6 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-[#F8F5EF] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#D3DDD0]" />
              <span>آدرس مطب و اطلاعات تماس</span>
            </h3>

            {isEditing ? (
              <div className="space-y-2">
                <textarea
                  value={locationText}
                  onChange={(e) => setLocationText(e.target.value)}
                  placeholder="آدرس مطب حضوری"
                  rows={2}
                  className="w-full p-2 rounded-xl bg-[#5A564F] border border-[#A3B69A]/40 text-xs text-[#F8F5EF] placeholder:text-[#D8D2C8]/60"
                />
                <input
                  type="text"
                  value={phoneText === 'وارد نشده' ? '' : phoneText}
                  onChange={(e) => setPhoneText(e.target.value)}
                  placeholder="شماره تلفن"
                  className="w-full p-2 rounded-xl bg-[#5A564F] border border-[#A3B69A]/40 text-xs text-[#F8F5EF] placeholder:text-[#D8D2C8]/60"
                />
                <input
                  type="email"
                  value={emailText === 'وارد نشده' ? '' : emailText}
                  onChange={(e) => setEmailText(e.target.value)}
                  placeholder="ایمیل کاری"
                  className="w-full p-2 rounded-xl bg-[#5A564F] border border-[#A3B69A]/40 text-xs text-[#F8F5EF] placeholder:text-[#D8D2C8]/60"
                />
              </div>
            ) : (
              <>
                <p className="p-3 rounded-2xl bg-white/5 border border-white/10 text-[#D8D2C8] leading-relaxed">
                  {locationText || 'آدرس مطب هنوز ثبت نشده است.'}
                </p>

                <div className="space-y-1.5 pt-2 text-[#D8D2C8]">
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-[#D3DDD0]" />
                    <span>تلفن تماس: {phoneText || 'وارد نشده'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-[#D3DDD0]" />
                    <span>ایمیل کاری: {emailText || 'وارد نشده'}</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
