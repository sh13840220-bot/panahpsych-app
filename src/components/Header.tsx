import React, { useState } from 'react';
import { 
  Menu, 
  Search, 
  Bell, 
  Plus, 
  CheckCircle2, 
  ShieldCheck, 
  LayoutDashboard, 
  CalendarDays, 
  Users, 
  MessageSquare, 
  UserCircle, 
  Settings,
  X
} from 'lucide-react';
import { NavTab, SystemNotification, TherapistProfile } from '../types';

interface HeaderProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  therapist: TherapistProfile;
  upcomingCount: number;
  notifications: SystemNotification[];
  onMarkNotificationRead: (id: string) => void;
  onOpenNewAppointmentModal: () => void;
  onSearchChange?: (query: string) => void;
  searchQuery?: string;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
  therapist,
  upcomingCount,
  notifications,
  onMarkNotificationRead,
  onOpenNewAppointmentModal,
  onSearchChange,
  searchQuery = ''
}) => {
  const [showNotifs, setShowNotifs] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const unreadCount = notifications.filter(n => !n.isRead).length;

  const navItems = [
    { id: 'dashboard' as NavTab, label: 'داشبورد', icon: LayoutDashboard },
    { id: 'appointments' as NavTab, label: 'نوبت‌ها', icon: CalendarDays, badge: upcomingCount > 0 ? upcomingCount : undefined },
    { id: 'clients' as NavTab, label: 'مراجعین', icon: Users },
    { id: 'reviews' as NavTab, label: 'نظرات', icon: MessageSquare },
    { id: 'profile' as NavTab, label: 'پروفایل', icon: UserCircle },
    { id: 'settings' as NavTab, label: 'تنظیمات', icon: Settings },
  ];

  return (
    <header className="fixed top-0 inset-x-0 z-50 w-full bg-[#141513]/90 backdrop-blur-xl border-b border-white/10 px-4 md:px-8 py-3.5 shadow-lg">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        
        {/* Right Section: Brand Logo & Title */}
        <div className="flex items-center gap-4">
          <div 
            onClick={() => onSelectTab('dashboard')} 
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <img 
              src="/assets/images/panah_logo_dark.webp" 
              alt="پناه" 
              className="h-10 w-auto object-contain transition-transform group-hover:scale-105" 
            />
          </div>
        </div>

        {/* Center Navigation Tabs (Desktop & Tablet) */}
        <nav className="hidden md:flex items-center gap-1.5 p-1.5 rounded-full bg-[#1C1E1B]/80 border border-white/10 backdrop-blur-md">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-[#8FA89B] text-[#141513] shadow-md shadow-[#8FA89B]/20 font-bold'
                    : 'text-[#A2A59C] hover:text-[#ECECE6] hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    isActive ? 'bg-[#141513] text-[#8FA89B]' : 'bg-[#8FA89B] text-[#141513]'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Left Section: Search + Actions + Notifications + Profile */}
        <div className="flex items-center gap-2.5">
          {/* Search Input */}
          <div className="hidden lg:flex items-center relative">
            <Search className="w-3.5 h-3.5 text-[#A2A59C] absolute right-3 pointer-events-none" />
            <input
              type="text"
              placeholder="جستجوی مراجع یا نوبت..."
              value={searchQuery}
              onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
              className="w-44 focus:w-56 pr-8 pl-3 py-1.5 text-xs rounded-full bg-[#1C1E1B] border border-white/10 focus:border-[#8FA89B] focus:outline-none transition-all placeholder:text-[#A2A59C]/60 text-[#ECECE6]"
            />
          </div>

          {/* Quick Add Appointment Button */}
          <button
            onClick={onOpenNewAppointmentModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#8FA89B] hover:bg-[#738A7E] text-[#141513] text-xs font-bold shadow-md shadow-[#8FA89B]/15 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">نوبت جدید</span>
          </button>

          {/* Notifications Dropdown Container */}
          <div className="relative">
            <button
              onClick={() => setShowNotifs(!showNotifs)}
              className="relative p-2 rounded-full bg-[#1C1E1B] border border-white/10 text-[#ECECE6] hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="اعلان‌ها"
            >
              <Bell className="w-4 h-4 text-[#ECECE6]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#8FA89B] text-[#141513] text-[10px] font-bold flex items-center justify-center shadow-xs">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Panel */}
            {showNotifs && (
              <div className="absolute left-0 mt-2 w-80 sm:w-96 rounded-2xl bg-[#1C1E1B]/95 backdrop-blur-2xl border border-white/10 shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-[#ECECE6]">اعلان‌های سیستم</h2>
                    {unreadCount > 0 && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#8FA89B]/20 text-[#8FA89B] font-medium">
                        {unreadCount} خوانده‌نشده
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setShowNotifs(false)}
                    className="text-xs text-[#A2A59C] hover:text-[#ECECE6] cursor-pointer"
                  >
                    بستن
                  </button>
                </div>

                <div className="space-y-2 max-h-80 overflow-y-auto pl-1">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-[#A2A59C] text-center py-6">هیچ اعلانی یافت نشد</p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => onMarkNotificationRead(n.id)}
                        className={`p-3 rounded-xl text-xs transition-all cursor-pointer border ${
                          !n.isRead
                            ? 'bg-white/5 border-[#8FA89B]/40'
                            : 'bg-transparent border-white/5 opacity-70'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-1.5 font-semibold text-[#ECECE6]">
                            {!n.isRead ? (
                              <span className="w-2 h-2 rounded-full bg-[#8FA89B]" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#A2A59C]" />
                            )}
                            <span>{n.title}</span>
                          </div>
                          <span className="text-[10px] text-[#A2A59C]">{n.date}</span>
                        </div>
                        <p className="text-[#A2A59C] leading-relaxed pr-3.5">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Quick Avatar */}
          <button
            onClick={() => onSelectTab('profile')}
            className={`w-9 h-9 rounded-full overflow-hidden border transition-all cursor-pointer ${
              currentTab === 'profile' ? 'border-[#8FA89B] ring-2 ring-[#8FA89B]/30' : 'border-white/20 hover:border-white/50'
            }`}
            title="پروفایل من"
          >
            <img 
              src={therapist.avatar} 
              alt={therapist.name} 
              className="w-full h-full object-cover"
            />
          </button>

          {/* Mobile Menu Toggle Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl bg-[#1C1E1B] border border-white/10 text-[#ECECE6]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden mt-3 pt-3 border-t border-white/10 space-y-1 animate-in fade-in duration-200">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#8FA89B] text-[#141513] font-bold'
                    : 'text-[#A2A59C] hover:text-[#ECECE6] hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#141513] text-[#8FA89B] font-bold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};

