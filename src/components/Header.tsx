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
  GraduationCap,
  MessageSquare, 
  UserCircle, 
  User,
  Settings,
  X,
  Sun,
  Moon,
  LogOut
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
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  onLogout?: () => void;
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
  searchQuery = '',
  theme = 'dark',
  onToggleTheme,
  onLogout
}) => {
  const [showNotifs, setShowNotifs] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const unreadCount = notifications.filter(n => !n.isRead).length;

  const isLight = theme === 'light';

  const navItems = [
    { id: 'dashboard' as NavTab, label: 'داشبورد', icon: LayoutDashboard },
    { id: 'appointments' as NavTab, label: 'نوبت‌ها', icon: CalendarDays, badge: upcomingCount > 0 ? upcomingCount : undefined },
    { id: 'clients' as NavTab, label: 'مراجعین', icon: Users },
    { id: 'workshops' as NavTab, label: 'کارگاه‌ها', icon: GraduationCap },
    { id: 'profile' as NavTab, label: 'پروفایل', icon: UserCircle },
    { id: 'settings' as NavTab, label: 'تنظیمات', icon: Settings },
  ];

  return (
    <header className={`fixed top-0 inset-x-0 z-50 w-full backdrop-blur-xl border-b px-4 md:px-8 py-3.5 shadow-lg transition-colors duration-300 ${
      isLight 
        ? 'bg-[#E2E4DD]/90 border-[#423828]/20 text-[#20301E]' 
        : 'bg-[#47443E]/90 border-white/10 text-[#F8F5EF]'
    }`}>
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
              className={`h-10 w-auto object-contain transition-transform group-hover:scale-105 ${
                isLight ? 'brightness-90 contrast-125' : ''
              }`} 
            />
          </div>
        </div>

        {/* Center Navigation Tabs (Desktop & Tablet) */}
        <nav className={`hidden md:flex items-center gap-1.5 p-1.5 rounded-full border backdrop-blur-md transition-colors ${
          isLight 
            ? 'bg-[#B6C1A8]/60 border-[#423828]/20' 
            : 'bg-[#5A564F]/80 border-white/10'
        }`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer ${
                  isActive
                    ? isLight
                      ? 'bg-[#20301E] text-[#E2E4DD] shadow-md font-bold'
                      : 'bg-[#A3B69A] text-[#47443E] shadow-md font-bold'
                    : isLight
                      ? 'text-[#20301E] hover:text-[#20301E] hover:bg-[#7D8B70]/20'
                      : 'text-[#D8D2C8] hover:text-[#F8F5EF] hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    isActive 
                      ? isLight ? 'bg-[#E2E4DD] text-[#20301E]' : 'bg-[#47443E] text-[#A3B69A]'
                      : isLight ? 'bg-[#7D8B70] text-[#E2E4DD]' : 'bg-[#B69472] text-[#F8F5EF]'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Left Section: Search + Actions + Theme Toggle + Notifications + Profile */}
        <div className="flex items-center gap-2.5">
          {/* Search Input */}
          <div className="hidden lg:flex items-center relative">
            <Search className={`w-3.5 h-3.5 absolute right-3 pointer-events-none ${
              isLight ? 'text-[#423828]' : 'text-[#D8D2C8]'
            }`} />
            <input
              type="text"
              placeholder="جستجوی مراجع یا نوبت..."
              value={searchQuery}
              onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
              className={`w-44 focus:w-56 pr-8 pl-3 py-1.5 text-xs rounded-full border focus:outline-none transition-all ${
                isLight
                  ? 'bg-[#E2E4DD] border-[#423828]/20 focus:border-[#7D8B70] text-[#20301E] placeholder:text-[#423828]/60'
                  : 'bg-[#5A564F] border-white/10 focus:border-[#A3B69A] text-[#F8F5EF] placeholder:text-[#D8D2C8]/60'
              }`}
            />
          </div>

          {/* Quick Add Appointment Button */}
          <button
            onClick={onOpenNewAppointmentModal}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer shadow-md ${
              isLight
                ? 'bg-[#20301E] hover:bg-[#7D8B70] text-[#E2E4DD]'
                : 'bg-[#A3B69A] hover:opacity-90 text-[#47443E]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">نوبت جدید</span>
          </button>

          {/* Theme Toggle Button (Day / Night Switch) */}
          <button
            onClick={onToggleTheme}
            className={`relative p-2 rounded-full border transition-all cursor-pointer flex items-center justify-center group ${
              isLight
                ? 'bg-[#B6C1A8] border-[#423828]/20 text-[#20301E] hover:bg-[#7D8B70]/20'
                : 'bg-[#5A564F] border-white/10 text-[#D3DDD0] hover:bg-white/10'
            }`}
            title={isLight ? 'تغییر به حالت شب (تیره)' : 'تغییر به حالت روز (روشن)'}
            aria-label="تغییر حالت روز و شب"
          >
            {isLight ? (
              <Moon className="w-4 h-4 text-[#20301E] transition-transform duration-300 group-hover:-rotate-12" />
            ) : (
              <Sun className="w-4 h-4 text-[#D3DDD0] transition-transform duration-300 group-hover:rotate-45" />
            )}
          </button>

          {/* Notifications Dropdown Container */}
          <div className="relative">
            <button
              onClick={() => setShowNotifs(!showNotifs)}
              className={`relative p-2 rounded-full border transition-colors cursor-pointer ${
                isLight
                  ? 'bg-[#B6C1A8] border-[#423828]/20 text-[#20301E] hover:bg-[#7D8B70]/20'
                  : 'bg-[#5A564F] border-white/10 text-[#D3DDD0] hover:bg-white/10'
              }`}
              aria-label="اعلان‌ها"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className={`absolute -top-1 -right-1 w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center shadow-xs ${
                  isLight ? 'bg-[#20301E] text-[#E2E4DD]' : 'bg-[#A3B69A] text-[#47443E]'
                }`}>
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Panel */}
            {showNotifs && (
              <div className={`absolute left-0 mt-2 w-80 sm:w-96 rounded-2xl backdrop-blur-2xl border shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-200 ${
                isLight
                  ? 'bg-[#E2E4DD] border-[#423828]/20 text-[#20301E]'
                  : 'bg-[#5A564F] border-white/10 text-[#F8F5EF]'
              }`}>
                <div className={`flex items-center justify-between pb-3 mb-3 border-b ${
                  isLight ? 'border-[#423828]/20' : 'border-white/10'
                }`}>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold">اعلان‌های سیستم</h2>
                    {unreadCount > 0 && (
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                        isLight ? 'bg-[#7D8B70]/20 text-[#20301E]' : 'bg-[#A3B69A]/20 text-[#A3B69A]'
                      }`}>
                        {unreadCount} خوانده‌نشده
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setShowNotifs(false)}
                    className={`text-xs cursor-pointer ${
                      isLight ? 'text-[#423828] hover:text-[#20301E]' : 'text-[#D8D2C8] hover:text-[#F8F5EF]'
                    }`}
                  >
                    بستن
                  </button>
                </div>

                <div className="space-y-2 max-h-80 overflow-y-auto pl-1">
                  {notifications.length === 0 ? (
                    <p className={`text-xs text-center py-6 ${isLight ? 'text-[#423828]' : 'text-[#D8D2C8]'}`}>
                      هیچ اعلانی یافت نشد
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => onMarkNotificationRead(n.id)}
                        className={`p-3 rounded-xl text-xs transition-all cursor-pointer border ${
                          !n.isRead
                            ? isLight ? 'bg-[#B6C1A8]/50 border-[#7D8B70]/40' : 'bg-white/5 border-[#A3B69A]/40'
                            : 'bg-transparent border-transparent opacity-70'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-1.5 font-semibold">
                            {!n.isRead ? (
                              <span className={`w-2 h-2 rounded-full ${isLight ? 'bg-[#20301E]' : 'bg-[#A3B69A]'}`} />
                            ) : (
                              <CheckCircle2 className={`w-3.5 h-3.5 ${isLight ? 'text-[#423828]' : 'text-[#D8D2C8]'}`} />
                            )}
                            <span>{n.title}</span>
                          </div>
                          <span className={`text-[10px] ${isLight ? 'text-[#423828]' : 'text-[#D8D2C8]'}`}>{n.date}</span>
                        </div>
                        <p className={`leading-relaxed pr-3.5 ${isLight ? 'text-[#423828]' : 'text-[#D8D2C8]'}`}>{n.message}</p>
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
            className={`w-9 h-9 rounded-full overflow-hidden border transition-all cursor-pointer flex items-center justify-center ${
              currentTab === 'profile' 
                ? isLight ? 'border-[#20301E] ring-2 ring-[#7D8B70]/30' : 'border-[#8FA89B] ring-2 ring-[#8FA89B]/30'
                : isLight ? 'border-[#423828]/20 hover:border-[#423828]/50' : 'border-white/20 hover:border-white/50'
            }`}
            title="پروفایل من"
          >
            {therapist.avatar ? (
              <img 
                src={therapist.avatar} 
                alt={therapist.name} 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className={`w-full h-full flex items-center justify-center ${isLight ? 'bg-[#7D8B70]/20 text-[#20301E]' : 'bg-[#A3B69A]/20 text-[#F8F5EF]'}`}>
                <User className="w-4 h-4" />
              </div>
            )}
          </button>

          {/* Red Logout Button (Desktop only) */}
          {onLogout && (
            <button
              onClick={onLogout}
              className={`hidden md:flex p-2 rounded-full border transition-all cursor-pointer items-center justify-center text-rose-500 hover:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/20 hover:border-rose-500/40`}
              title="خروج از حساب کاربری"
              aria-label="خروج از حساب کاربری"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}

          {/* Mobile Menu Toggle Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`md:hidden p-2 rounded-xl border ${
              isLight ? 'bg-[#B6C1A8] border-[#423828]/20 text-[#20301E]' : 'bg-[#5A564F] border-white/10 text-[#F8F5EF]'
            }`}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation Menu */}
      {mobileMenuOpen && (
        <div className={`md:hidden mt-3 pt-3 border-t space-y-1 animate-in fade-in duration-200 ${
          isLight ? 'border-[#423828]/20' : 'border-white/10'
        }`}>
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
                    ? isLight ? 'bg-[#20301E] text-[#E2E4DD] font-bold' : 'bg-[#A3B69A] text-[#47443E] font-bold'
                    : isLight ? 'text-[#423828] hover:text-[#20301E] hover:bg-[#7D8B70]/20' : 'text-[#D8D2C8] hover:text-[#F8F5EF] hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    isLight ? 'bg-[#E2E4DD] text-[#20301E]' : 'bg-[#B69472] text-[#F8F5EF]'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          {onLogout && (
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onLogout();
              }}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-semibold text-rose-500 hover:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 transition-all border border-rose-500/20 mt-2"
            >
              <div className="flex items-center gap-2.5">
                <LogOut className="w-4 h-4" />
                <span>خروج از حساب کاربری</span>
              </div>
            </button>
          )}
        </div>
      )}
    </header>
  );
};

