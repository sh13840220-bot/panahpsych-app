import React, { useState } from 'react';
import { 
  GraduationCap, 
  Plus, 
  Search, 
  Calendar, 
  Clock, 
  Users, 
  Video, 
  MapPin, 
  Share2, 
  CheckCircle2, 
  UserCheck, 
  X, 
  Info, 
  Sparkles, 
  Copy,
  BookOpen,
  DollarSign,
  ChevronLeft
} from 'lucide-react';
import { Workshop, WorkshopParticipant, TherapistProfile } from '../types';

interface WorkshopsViewProps {
  workshops: Workshop[];
  therapist: TherapistProfile;
  onAddWorkshop: (workshop: Omit<Workshop, 'id' | 'createdAt' | 'registeredCount' | 'participants'>) => void;
  onRegisterParticipant: (workshopId: string, participant: Omit<WorkshopParticipant, 'id' | 'registeredAt' | 'status'>) => void;
  searchQuery?: string;
}

export const WorkshopsView: React.FC<WorkshopsViewProps> = ({
  workshops,
  therapist,
  onAddWorkshop,
  onRegisterParticipant,
  searchQuery = ''
}) => {
  const [filterFormat, setFilterFormat] = useState<'all' | 'online' | 'in_person'>('all');
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedWorkshop, setSelectedWorkshop] = useState<Workshop | null>(null);
  const [viewingParticipantsWorkshop, setViewingParticipantsWorkshop] = useState<Workshop | null>(null);
  
  // Registration Form State inside detail modal
  const [showRegForm, setShowRegForm] = useState(false);
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regUniversity, setRegUniversity] = useState('');
  const [regSuccess, setRegSuccess] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // New Workshop Form State
  const [newTitle, setNewTitle] = useState('');
  const [newInstructorName, setNewInstructorName] = useState(therapist.name || 'روانشناس');
  const [newInstructorTitle, setNewInstructorTitle] = useState(therapist.title || 'روان‌شناس و مدرس پناه');
  const [newDate, setNewDate] = useState('۱۴۰۳/۰۶/۲۵');
  const [newTime, setNewTime] = useState('۱۶:۰۰ تا ۱۹:۰۰');
  const [newDuration, setNewDuration] = useState(3);
  const [newCapacity, setNewCapacity] = useState(20);
  const [newPrice, setNewPrice] = useState(0);
  const [newFormat, setNewFormat] = useState<'online' | 'in_person'>('online');
  const [newLocationOrLink, setNewLocationOrLink] = useState('بستر آنلاین پناه (رووم اختصاصی)');
  const [newTargetAudience, setNewTargetAudience] = useState('دانشجویان و فارغ‌التحصیلان روان‌شناسی و مشاوره');
  const [newPrerequisites, setNewPrerequisites] = useState('بدون پیش‌نیاز اختصاصی');
  const [newDescription, setNewDescription] = useState('');

  const activeSearch = localSearch || searchQuery;

  const filteredWorkshops = workshops.filter((w) => {
    const matchesFormat = filterFormat === 'all' || w.format === filterFormat;
    const matchesQuery = 
      w.title.toLowerCase().includes(activeSearch.toLowerCase()) ||
      w.instructorName.toLowerCase().includes(activeSearch.toLowerCase()) ||
      w.targetAudience.toLowerCase().includes(activeSearch.toLowerCase()) ||
      w.description.toLowerCase().includes(activeSearch.toLowerCase());
    return matchesFormat && matchesQuery;
  });

  const handleCreateWorkshopSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    onAddWorkshop({
      title: newTitle.trim(),
      instructorName: newInstructorName.trim() || therapist.name,
      instructorTitle: newInstructorTitle.trim(),
      date: newDate,
      time: newTime,
      durationHours: Number(newDuration) || 2,
      capacity: Number(newCapacity) || 20,
      price: Number(newPrice) || 0,
      format: newFormat,
      locationOrLink: newLocationOrLink.trim(),
      targetAudience: newTargetAudience.trim(),
      prerequisites: newPrerequisites.trim(),
      description: newDescription.trim() || 'توضیحات و سرفصل‌های کارگاه آموزشی.',
      isPublished: true,
    });

    // Reset Form
    setNewTitle('');
    setNewDescription('');
    setShowCreateModal(false);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWorkshop || !regName.trim() || !regPhone.trim()) return;

    onRegisterParticipant(selectedWorkshop.id, {
      name: regName.trim(),
      phone: regPhone.trim(),
      universityOrField: regUniversity.trim() || 'علاقه‌مند به روان‌شناسی',
    });

    setRegSuccess(true);
    setTimeout(() => {
      setRegSuccess(false);
      setShowRegForm(false);
      setSelectedWorkshop(null);
      setRegName('');
      setRegPhone('');
      setRegUniversity('');
    }, 2200);
  };

  const handleShareWorkshop = (workshop: Workshop) => {
    const url = window.location.href;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`${url} - کارگاه: ${workshop.title}`);
      setCopiedId(workshop.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* 1. Page Header */}
      <div className="glass-panel p-6 sm:p-8 rounded-[32px] flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="space-y-2 z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#A3B69A]/15 border border-[#A3B69A]/25 text-[#D3DDD0] text-xs font-semibold">
            <GraduationCap className="w-4 h-4 text-[#A3B69A]" />
            <span>مرکز کارگاه‌های آموزشی پناه</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#F8F5EF]">
            اشتراک‌گذاری و ثبت‌نام کارگاه‌ها
          </h1>
          <p className="text-sm text-[#D8D2C8] leading-relaxed">
            در این بخش می‌توانید کارگاه‌های آموزشی خود را تعریف کرده و با دانشجویان و متقاضیان به اشتراک بگذارید تا علاقه‌مندان به راحتی ثبت‌نام کنند.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="z-10 inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-[#A3B69A] hover:opacity-90 text-[#47443E] font-bold text-sm transition-all shadow-md cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>تعریف کارگاه جدید</span>
        </button>

        {/* Ambient Glow */}
        <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-[#A3B69A]/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* 2. Filters & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        {/* Search Bar */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute right-4 top-1/2 -translate-y-1/2 text-[#D3DDD0]" />
          <input
            type="text"
            placeholder="جستجوی کارگاه، مدرس یا جامعه هدف..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="w-full pr-11 pl-4 py-3 rounded-2xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] placeholder:text-[#D8D2C8]/60 focus:outline-none focus:border-[#A3B69A] transition-all"
          />
          {localSearch && (
            <button
              onClick={() => setLocalSearch('')}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#D8D2C8] hover:text-[#F8F5EF]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Format Selector Pills */}
        <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#5A564F] border border-white/10 text-xs font-medium">
          <button
            onClick={() => setFilterFormat('all')}
            className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
              filterFormat === 'all'
                ? 'bg-[#A3B69A] text-[#47443E] font-bold'
                : 'text-[#D8D2C8] hover:text-[#F8F5EF]'
            }`}
          >
            همه کارگاه‌ها ({workshops.length})
          </button>
          <button
            onClick={() => setFilterFormat('online')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl transition-all cursor-pointer ${
              filterFormat === 'online'
                ? 'bg-[#A3B69A] text-[#47443E] font-bold'
                : 'text-[#D8D2C8] hover:text-[#F8F5EF]'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span>آنلاین</span>
          </button>
          <button
            onClick={() => setFilterFormat('in_person')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl transition-all cursor-pointer ${
              filterFormat === 'in_person'
                ? 'bg-[#A3B69A] text-[#47443E] font-bold'
                : 'text-[#D8D2C8] hover:text-[#F8F5EF]'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>حضوری</span>
          </button>
        </div>
      </div>

      {/* 3. Workshop Cards Grid */}
      {filteredWorkshops.length === 0 ? (
        <div className="glass-panel p-12 text-center rounded-[32px] space-y-4">
          <GraduationCap className="w-12 h-12 text-[#A3B69A] mx-auto opacity-40" />
          <h3 className="text-base font-bold text-[#F8F5EF]">کارگاهی یافت نشد</h3>
          <p className="text-xs text-[#D8D2C8] max-w-md mx-auto">
            هیچ کارگاهی مطابق با جستجوی شما پیدا نشد. می‌توانید کارگاه جدیدی ایجاد کرده یا فیلترها را تغییر دهید.
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#A3B69A]/20 text-[#D3DDD0] hover:bg-[#A3B69A] hover:text-[#47443E] border border-[#A3B69A]/30 text-xs font-bold transition-all cursor-pointer mt-2"
          >
            <Plus className="w-4 h-4" />
            <span>ایجاد کارگاه جدید</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredWorkshops.map((workshop) => {
            const isFull = workshop.registeredCount >= workshop.capacity;
            const remaining = workshop.capacity - workshop.registeredCount;

            return (
              <div
                key={workshop.id}
                className="glass-panel p-6 rounded-[28px] flex flex-col justify-between space-y-5 relative group hover:border-[#A3B69A]/30 transition-all duration-300"
              >
                {/* Card Header & Badges */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      {workshop.format === 'online' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#A3B69A]/20 border border-[#A3B69A]/30 text-[#D3DDD0] text-[11px] font-semibold">
                          <Video className="w-3 h-3 text-[#A3B69A]" />
                          <span>آنلاین</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#B69472]/20 border border-[#B69472]/30 text-[#D8D2C8] text-[11px] font-semibold">
                          <MapPin className="w-3 h-3 text-[#B69472]" />
                          <span>حضوری</span>
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[#D8D2C8] text-[11px]">
                        <Users className="w-3 h-3 text-[#D3DDD0]" />
                        <span>
                          {workshop.registeredCount} / {workshop.capacity} نفر
                        </span>
                      </span>
                    </div>

                    {/* Price Badge */}
                    <div className="text-xs font-bold">
                      {workshop.price === 0 ? (
                        <span className="text-[#D3DDD0] bg-[#A3B69A]/20 px-3 py-1 rounded-full border border-[#A3B69A]/30">
                          رایگان
                        </span>
                      ) : (
                        <span className="text-[#F8F5EF]">
                          {workshop.price.toLocaleString('fa-IR')} <span className="text-[10px] text-[#D8D2C8] font-normal">تومان</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Title */}
                  <h3 className="text-base font-bold text-[#F8F5EF] leading-snug group-hover:text-[#D3DDD0] transition-colors">
                    {workshop.title}
                  </h3>

                  {/* Instructor Info */}
                  <div className="flex items-center gap-2.5 pt-1">
                    <div className="w-8 h-8 rounded-full bg-[#A3B69A]/20 border border-[#A3B69A]/30 flex items-center justify-center text-[#D3DDD0] text-xs font-bold">
                      {workshop.instructorName.slice(0, 1)}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#F8F5EF]">{workshop.instructorName}</p>
                      {workshop.instructorTitle && (
                        <p className="text-[11px] text-[#D8D2C8] line-clamp-1">{workshop.instructorTitle}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Date / Time / Target Details */}
                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/5 space-y-2 text-xs text-[#D8D2C8]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#D3DDD0]" />
                      <span>تاریخ: {workshop.date}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#D3DDD0]" />
                      <span>زمان: {workshop.time} ({workshop.durationHours} ساعت)</span>
                    </div>
                  </div>

                  <div className="pt-1 border-t border-white/5 flex items-center gap-1.5 text-[11px]">
                    <BookOpen className="w-3.5 h-3.5 text-[#D3DDD0] shrink-0" />
                    <span className="line-clamp-1">مخاطبین: {workshop.targetAudience}</span>
                  </div>
                </div>

                {/* Description Snippet */}
                <p className="text-xs text-[#D8D2C8] leading-relaxed line-clamp-2">
                  {workshop.description}
                </p>

                {/* Footer Buttons */}
                <div className="pt-2 border-t border-white/10 flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSelectedWorkshop(workshop);
                      setShowRegForm(false);
                    }}
                    className="flex-1 py-2.5 rounded-full bg-[#A3B69A] hover:opacity-90 text-[#47443E] font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md"
                  >
                    <span>جزئیات و ثبت‌نام</span>
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => setViewingParticipantsWorkshop(workshop)}
                    className="p-2.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-[#F8F5EF] text-xs transition-all cursor-pointer flex items-center justify-center"
                    title="مشاهده ثبت‌نام کنندگان"
                  >
                    <UserCheck className="w-4 h-4 text-[#D3DDD0]" />
                  </button>

                  <button
                    onClick={() => handleShareWorkshop(workshop)}
                    className="p-2.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-[#F8F5EF] text-xs transition-all cursor-pointer flex items-center justify-center relative"
                    title="اشتراک‌گذاری کارگاه"
                  >
                    {copiedId === workshop.id ? (
                      <CheckCircle2 className="w-4 h-4 text-[#A3B69A]" />
                    ) : (
                      <Share2 className="w-4 h-4 text-[#D8D2C8]" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. Create New Workshop Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
          <div className="glass-panel w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[32px] p-6 sm:p-8 space-y-6 relative border border-white/15">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#A3B69A]/20 border border-[#A3B69A]/30 flex items-center justify-center text-[#D3DDD0]">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#F8F5EF]">تعریف کارگاه آموزشی جدید</h2>
                  <p className="text-xs text-[#D8D2C8]">مشخصات دوره یا کارگاه را برای انتشار مشخص کنید</p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 rounded-full hover:bg-white/10 text-[#D8D2C8] hover:text-[#F8F5EF] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateWorkshopSubmit} className="space-y-4">
              {/* Title */}
              <div>
                <label className="block text-xs font-bold text-[#F8F5EF] mb-1.5">عنوان کارگاه *</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: کارگاه تخصصی روان‌درمانی پویشی فشرده (ISTDP)"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full p-3 rounded-2xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A] placeholder:text-[#D8D2C8]/60"
                />
              </div>

              {/* Instructor Name & Title */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#F8F5EF] mb-1.5">نام مدرس</label>
                  <input
                    type="text"
                    value={newInstructorName}
                    onChange={(e) => setNewInstructorName(e.target.value)}
                    className="w-full p-3 rounded-2xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#F8F5EF] mb-1.5">سمت / تیتر علمی مدرس</label>
                  <input
                    type="text"
                    value={newInstructorTitle}
                    onChange={(e) => setNewInstructorTitle(e.target.value)}
                    placeholder="مثال: متخصص روان‌شناسی بالینی"
                    className="w-full p-3 rounded-2xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A] placeholder:text-[#D8D2C8]/60"
                  />
                </div>
              </div>

              {/* Date, Time, Duration */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#F8F5EF] mb-1.5">تاریخ برگزاری</label>
                  <input
                    type="text"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    placeholder="۱۴۰۳/۰۶/۲۵"
                    className="w-full p-3 rounded-2xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#F8F5EF] mb-1.5">ساعت برگزاری</label>
                  <input
                    type="text"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    placeholder="۱۶:۰۰ تا ۱۹:۰۰"
                    className="w-full p-3 rounded-2xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#F8F5EF] mb-1.5">مدت (ساعت)</label>
                  <input
                    type="number"
                    min="1"
                    value={newDuration}
                    onChange={(e) => setNewDuration(Number(e.target.value))}
                    className="w-full p-3 rounded-2xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A]"
                  />
                </div>
              </div>

              {/* Format & Capacity & Price */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#F8F5EF] mb-1.5">شیوه برگزاری</label>
                  <select
                    value={newFormat}
                    onChange={(e) => setNewFormat(e.target.value as 'online' | 'in_person')}
                    className="w-full p-3 rounded-2xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A]"
                  >
                    <option value="online">آنلاین (وبینار)</option>
                    <option value="in_person">حضوری</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#F8F5EF] mb-1.5">ظرفیت (نفر)</label>
                  <input
                    type="number"
                    min="1"
                    value={newCapacity}
                    onChange={(e) => setNewCapacity(Number(e.target.value))}
                    className="w-full p-3 rounded-2xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#F8F5EF] mb-1.5">شهریه (تومان)</label>
                  <input
                    type="number"
                    min="0"
                    step="50000"
                    value={newPrice}
                    onChange={(e) => setNewPrice(Number(e.target.value))}
                    placeholder="0 برای رایگان"
                    className="w-full p-3 rounded-2xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A]"
                  />
                </div>
              </div>

              {/* Location or Link */}
              <div>
                <label className="block text-xs font-bold text-[#F8F5EF] mb-1.5">بستر / آدرس محل برگزاری</label>
                <input
                  type="text"
                  value={newLocationOrLink}
                  onChange={(e) => setNewLocationOrLink(e.target.value)}
                  placeholder="لینک رووم آنلاین یا آدرس دقیق سالن برگزاری"
                  className="w-full p-3 rounded-2xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A] placeholder:text-[#D8D2C8]/60"
                />
              </div>

              {/* Target Audience & Prerequisites */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#F8F5EF] mb-1.5">جامعه هدف / مخاطبین</label>
                  <input
                    type="text"
                    value={newTargetAudience}
                    onChange={(e) => setNewTargetAudience(e.target.value)}
                    className="w-full p-3 rounded-2xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#F8F5EF] mb-1.5">پیش‌نیازها (اختیاری)</label>
                  <input
                    type="text"
                    value={newPrerequisites}
                    onChange={(e) => setNewPrerequisites(e.target.value)}
                    className="w-full p-3 rounded-2xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A]"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-[#F8F5EF] mb-1.5">توضیحات و سرفصل‌های کارگاه</label>
                <textarea
                  rows={4}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="شرح سرفصل‌ها، مباحث عملی، نحوه اعطای گواهی و نکات مهم..."
                  className="w-full p-3 rounded-2xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A] leading-relaxed placeholder:text-[#D8D2C8]/60"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-5 py-2.5 rounded-full text-xs font-bold text-[#D8D2C8] hover:text-[#F8F5EF] cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#A3B69A] hover:opacity-90 text-[#47443E] font-bold text-xs transition-all cursor-pointer shadow-md"
                >
                  انتشار کارگاه
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Workshop Detail & Student Registration Modal */}
      {selectedWorkshop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
          <div className="glass-panel w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[32px] p-6 sm:p-8 space-y-6 relative border border-white/15">
            
            {/* Header */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className={`px-3 py-0.5 rounded-full text-[11px] font-semibold ${
                    selectedWorkshop.format === 'online'
                      ? 'bg-[#A3B69A]/20 border border-[#A3B69A]/30 text-[#D3DDD0]'
                      : 'bg-[#B69472]/20 border border-[#B69472]/30 text-[#D8D2C8]'
                  }`}>
                    {selectedWorkshop.format === 'online' ? 'برگزاری آنلاین' : 'برگزاری حضوری'}
                  </span>
                  <span className="text-xs text-[#D8D2C8]">
                    شهریه: {selectedWorkshop.price === 0 ? 'رایگان' : `${selectedWorkshop.price.toLocaleString('fa-IR')} تومان`}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-black text-[#F8F5EF] leading-snug">
                  {selectedWorkshop.title}
                </h2>
              </div>
              <button
                onClick={() => setSelectedWorkshop(null)}
                className="p-2 rounded-full hover:bg-white/10 text-[#F8F5EF] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/5 space-y-2">
                <p className="font-bold text-[#F8F5EF] mb-1">مشخصات مدرس:</p>
                <p className="text-[#D3DDD0] font-semibold">{selectedWorkshop.instructorName}</p>
                <p className="text-[#D8D2C8] text-[11px]">{selectedWorkshop.instructorTitle}</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/5 space-y-2">
                <p className="font-bold text-[#F8F5EF] mb-1">زمان‌بندی و ظرفیت:</p>
                <p className="text-[#D8D2C8]">تاریخ: <span className="text-[#F8F5EF] font-medium">{selectedWorkshop.date}</span></p>
                <p className="text-[#D8D2C8]">ساعت: <span className="text-[#F8F5EF] font-medium">{selectedWorkshop.time} ({selectedWorkshop.durationHours} ساعت)</span></p>
                <p className="text-[#D8D2C8]">ثبت‌نامی‌ها: <span className="text-[#D3DDD0] font-bold">{selectedWorkshop.registeredCount} از {selectedWorkshop.capacity} نفر</span></p>
              </div>
            </div>

            {/* Description & Syllabus */}
            <div className="space-y-2 text-xs">
              <h3 className="font-bold text-[#F8F5EF] flex items-center gap-1.5">
                <Info className="w-4 h-4 text-[#D3DDD0]" />
                <span>درباره کارگاه و سرفصل‌های آموزشی</span>
              </h3>
              <p className="text-[#D8D2C8] leading-relaxed whitespace-pre-line bg-white/5 p-4 rounded-2xl border border-white/5">
                {selectedWorkshop.description}
              </p>
            </div>

            {/* Target & Location */}
            <div className="space-y-2 text-xs text-[#D8D2C8]">
              {selectedWorkshop.prerequisites && (
                <p><strong className="text-[#F8F5EF]">پیش‌نیازها:</strong> {selectedWorkshop.prerequisites}</p>
              )}
              {selectedWorkshop.locationOrLink && (
                <p><strong className="text-[#F8F5EF]">محل / بستر برگزاری:</strong> {selectedWorkshop.locationOrLink}</p>
              )}
            </div>

            {/* Registration Form / Toggle */}
            <div className="pt-4 border-t border-white/10 space-y-4">
              {regSuccess ? (
                <div className="p-4 rounded-2xl bg-[#A3B69A]/20 border border-[#A3B69A]/30 text-[#D3DDD0] text-xs font-bold flex items-center justify-center gap-2 animate-in zoom-in-95 duration-200">
                  <CheckCircle2 className="w-5 h-5 text-[#A3B69A]" />
                  <span>ثبت‌نام شما با موفقیت انجام شد! کد پیگیری به همراه جزئیات برای شما ثبت گردید.</span>
                </div>
              ) : !showRegForm ? (
                <div className="flex items-center justify-between gap-4">
                  <button
                    onClick={() => handleShareWorkshop(selectedWorkshop)}
                    className="px-4 py-2.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-[#F8F5EF] font-semibold transition-all cursor-pointer flex items-center gap-2"
                  >
                    <Share2 className="w-4 h-4 text-[#D3DDD0]" />
                    <span>اشتراک‌گذاری لینک</span>
                  </button>

                  <button
                    disabled={selectedWorkshop.registeredCount >= selectedWorkshop.capacity}
                    onClick={() => setShowRegForm(true)}
                    className={`px-6 py-3 rounded-full font-bold text-xs transition-all cursor-pointer shadow-md ${
                      selectedWorkshop.registeredCount >= selectedWorkshop.capacity
                        ? 'bg-white/10 text-[#D8D2C8] cursor-not-allowed'
                        : 'bg-[#A3B69A] hover:opacity-90 text-[#47443E]'
                    }`}
                  >
                    {selectedWorkshop.registeredCount >= selectedWorkshop.capacity
                      ? 'ظرفیت تکمیل شده است'
                      : 'ثبت‌نام متقاضی / دانشجو'}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3 animate-in fade-in duration-200">
                  <h4 className="text-xs font-bold text-[#F8F5EF]">فرم ثبت‌نام شرکت‌کننده</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[#D8D2C8] mb-1">نام و نام خانوادگی *</label>
                      <input
                        type="text"
                        required
                        placeholder="مثال: سارا محمدی"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        className="w-full p-2.5 rounded-xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#D8D2C8] mb-1">شماره همراه *</label>
                      <input
                        type="tel"
                        required
                        placeholder="۰۹۱۲..."
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        className="w-full p-2.5 rounded-xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#D8D2C8] mb-1">دانشگاه / مقطع تحصیلی یا شغل</label>
                    <input
                      type="text"
                      placeholder="مثال: دانشجوی روان‌شناسی دانشگاه تهران"
                      value={regUniversity}
                      onChange={(e) => setRegUniversity(e.target.value)}
                      className="w-full p-2.5 rounded-xl bg-[#5A564F] border border-white/10 text-xs text-[#F8F5EF] focus:outline-none focus:border-[#A3B69A]"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowRegForm(false)}
                      className="px-4 py-2 rounded-full text-xs text-[#D8D2C8] hover:text-[#F8F5EF]"
                    >
                      انصراف
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-full bg-[#A3B69A] text-[#47443E] font-bold text-xs hover:opacity-90"
                    >
                      تأیید و نهایی‌سازی ثبت‌نام
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 6. Viewing Participants Modal */}
      {viewingParticipantsWorkshop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
          <div className="glass-panel w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-[32px] p-6 sm:p-8 space-y-6 relative border border-white/15">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#A3B69A]/20 border border-[#A3B69A]/30 flex items-center justify-center text-[#D3DDD0]">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#F8F5EF]">لیست ثبت‌نام کنندگان</h2>
                  <p className="text-xs text-[#D8D2C8] line-clamp-1">{viewingParticipantsWorkshop.title}</p>
                </div>
              </div>
              <button
                onClick={() => setViewingParticipantsWorkshop(null)}
                className="p-2 rounded-full hover:bg-white/10 text-[#F8F5EF] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center justify-between text-xs text-[#D8D2C8]">
              <span>تعداد کل افراد ثبت‌نام شده: <strong className="text-[#D3DDD0]">{viewingParticipantsWorkshop.participants.length} نفر</strong></span>
              <span>ظرفیت دوره: {viewingParticipantsWorkshop.capacity} نفر</span>
            </div>

            {viewingParticipantsWorkshop.participants.length === 0 ? (
              <div className="p-8 text-center bg-white/5 rounded-2xl space-y-2">
                <Users className="w-8 h-8 text-[#A3B69A] mx-auto opacity-40" />
                <p className="text-xs text-[#D8D2C8]">هنوز هیچ فردی در این کارگاه ثبت‌نام نکرده است.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pl-1">
                {viewingParticipantsWorkshop.participants.map((p, idx) => (
                  <div
                    key={p.id || idx}
                    className="p-3.5 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-between text-xs gap-3"
                  >
                    <div className="space-y-0.5">
                      <p className="font-bold text-[#F8F5EF]">{p.name}</p>
                      <p className="text-[11px] text-[#D8D2C8]">{p.universityOrField || 'متقاضی آزاد'}</p>
                    </div>
                    <div className="text-left space-y-0.5">
                      <p className="font-mono text-[#D3DDD0] text-xs">{p.phone}</p>
                      <p className="text-[10px] text-[#D8D2C8]">تاریخ: {p.registeredAt}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-4 border-t border-white/10 flex items-center justify-end">
              <button
                onClick={() => setViewingParticipantsWorkshop(null)}
                className="px-6 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold text-[#F8F5EF] cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
