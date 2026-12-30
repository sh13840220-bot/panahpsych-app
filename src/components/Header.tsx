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
  onOpenAvailability: () => void;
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
  onOpenAvailability,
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
        ? 'bg-[#E2E4DD]/95 border-[#C5CBC3] text-[#20301E]' 
        : 'bg-[#47443E]/95 border-[#716C64] text-[#F8F5EF]'
    }`}>
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        
        {/* Right Section: Brand Logo & Title */}
        <div className="flex items-center gap-4">
          <div 
            onClick={() => onSelectTab('dashboard')} 
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <img 
              src={isLight ? "/assets/images/panah_logo_light.webp?v=2" : "/assets/images/panah_logo_dark.webp?v=2"} 
              alt="پناه" 
              className="h-12 w-auto object-contain transition-transform group-hover:scale-[1.03]" 
            />
          </div>
        </div>

        {/* Center Navigation Tabs (Desktop & Tablet) */}
        <nav aria-label="ناوبری اصلی" className={`hidden md:flex items-center gap-1 p-1 rounded-2xl border backdrop-blur-md transition-colors ${
          isLight 
            ? 'bg-[#DDE1DA] border-[#C5CBC3]' 
            : 'bg-[#514E47] border-[#716C64]'
        }`}>
          {navItems.filter(item => item.id !== 'profile').map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`min-h-10 flex items-center gap-2 px-3.5 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A3B69A] ${
                  isActive
                    ? isLight
                      ? 'bg-[#20301E] text-[#F3F4F0] shadow-md font-bold'
                      : 'bg-[#A3B69A] text-[#47443E] shadow-md font-bold'
                    : isLight
                      ? 'text-[#4E554C] hover:text-[#20301E] hover:bg-[#D3DCD0]'
                      : 'text-[#D8D2C8] hover:text-[#F8F5EF] hover:bg-[#68635B]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    isActive 
                      ? isLight ? 'bg-[#D3DCD0] text-[#20301E]' : 'bg-[#47443E] text-[#A3B69A]'
                      : isLight ? 'bg-[#7D8B70] text-[#F3F4F0]' : 'bg-[#B69472] text-[#F8F5EF]'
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
          <div className="hidden 2xl:flex items-center relative">
            <Search className={`w-3.5 h-3.5 absolute right-3 pointer-events-none ${
              isLight ? 'text-[#737970]' : 'text-[#B7B1A7]'
            }`} />
            <input
              type="text"
              placeholder="جستجوی مراجع یا نوبت..."
              value={searchQuery}
              onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
              className={`w-40 focus:w-52 h-10 pr-8 pl-3 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#A3B69A]/30 transition-all ${
                isLight
                  ? 'bg-[#F3F4F0] border-[#C5CBC3] focus:border-[#7D8B70] text-[#20301E] placeholder:text-[#737970]'
                  : 'bg-[#514E47] border-[#716C64] focus:border-[#A3B69A] text-[#F8F5EF] placeholder:text-[#B7B1A7]'
              }`}
            />
          </div>

          {/* Quick Add Appointment Button */}
          <button
            aria-label="اعلام زمان ویزیت" onClick={onOpenAvailability}
            className={`min-h-10 flex items-center gap-1.5 px-4 rounded-xl text-sm font-bold transition-all cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A3B69A] ${
              isLight
                ? 'bg-[#20301E] hover:bg-[#7D8B70] text-[#F3F4F0]'
                : 'bg-[#A3B69A] hover:opacity-90 text-[#47443E]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">اعلام زمان ویزیت</span>
          </button>

          {/* Theme Toggle Button (Day / Night Switch) */}
          <button
            onClick={onToggleTheme}
            className={`hidden xl:flex relative p-2.5 rounded-xl border transition-all cursor-pointer items-center justify-center group ${
              isLight
                ? 'bg-[#DDE1DA] border-[#C5CBC3] text-[#20301E] hover:bg-[#D3DCD0]'
                : 'bg-[#514E47] border-[#716C64] text-[#D3DDD0] hover:bg-[#68635B]'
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
              className={`relative p-2.5 rounded-xl border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A3B69A] ${
                isLight
                  ? 'bg-[#DDE1DA] border-[#C5CBC3] text-[#20301E] hover:bg-[#D3DCD0]'
                  : 'bg-[#514E47] border-[#716C64] text-[#D3DDD0] hover:bg-[#68635B]'
              }`}
              aria-label="اعلان‌ها"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className={`absolute -top-1 -right-1 w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center shadow-xs ${
                  isLight ? 'bg-[#20301E] text-[#F3F4F0]' : 'bg-[#A3B69A] text-[#47443E]'
                }`}>
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Panel */}
            {showNotifs && (
              <div className={`absolute left-0 mt-2 w-80 sm:w-96 rounded-2xl backdrop-blur-2xl border shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-200 ${
                isLight
                  ? 'bg-[#F3F4F0] border-[#C5CBC3] text-[#20301E]'
                  : 'bg-[#514E47] border-[#716C64] text-[#F8F5EF]'
              }`}>
                <div className={`flex items-center justify-between pb-3 mb-3 border-b ${
                  isLight ? 'border-[#C5CBC3]' : 'border-[#716C64]'
                }`}>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold">اعلان‌های سیستم</h2>
                    {unreadCount > 0 && (
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                        isLight ? 'bg-[#D3DCD0] text-[#20301E]' : 'bg-[#68635B] text-[#A3B69A]'
                      }`}>
                        {unreadCount} خوانده‌نشده
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setShowNotifs(false)}
                    className={`text-xs cursor-pointer ${
                      isLight ? 'text-[#737970] hover:text-[#20301E]' : 'text-[#B7B1A7] hover:text-[#F8F5EF]'
                    }`}
                  >
                    بستن
                  </button>
                </div>

                <div className="space-y-2 max-h-80 overflow-y-auto pl-1">
                  {notifications.length === 0 ? (
                    <p className={`text-xs text-center py-6 ${isLight ? 'text-[#737970]' : 'text-[#B7B1A7]'}`}>
                      هیچ اعلانی یافت نشد
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => onMarkNotificationRead(n.id)}
                        className={`p-3 rounded-xl text-xs transition-all cursor-pointer border ${
                          !n.isRead
                            ? isLight ? 'bg-[#DDE1DA] border-[#7D8B70]' : 'bg-[#68635B] border-[#A3B69A]'
                            : 'bg-transparent border-transparent opacity-70'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-1.5 font-semibold">
                            {!n.isRead ? (
                              <span className={`w-2 h-2 rounded-full ${isLight ? 'bg-[#20301E]' : 'bg-[#A3B69A]'}`} />
                            ) : (
                              <CheckCircle2 className={`w-3.5 h-3.5 ${isLight ? 'text-[#4E554C]' : 'text-[#D8D2C8]'}`} />
                            )}
                            <span>{n.title}</span>
                          </div>
                          <span className={`text-[10px] ${isLight ? 'text-[#737970]' : 'text-[#B7B1A7]'}`}>{n.date}</span>
                        </div>
                        <p className={`leading-relaxed pr-3.5 ${isLight ? 'text-[#4E554C]' : 'text-[#D8D2C8]'}`}>{n.message}</p>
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
            className={`w-10 h-10 rounded-xl overflow-hidden border transition-all cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A3B69A] ${
              currentTab === 'profile' 
                ? isLight ? 'border-[#20301E] ring-2 ring-[#7D8B70]/30' : 'border-[#A3B69A] ring-2 ring-[#A3B69A]/30'
                : isLight ? 'border-[#C5CBC3] hover:border-[#7D8B70]' : 'border-[#716C64] hover:border-[#A3B69A]'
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
              <div className={`w-full h-full flex items-center justify-center ${isLight ? 'bg-[#DDE1DA] text-[#20301E]' : 'bg-[#514E47] text-[#F8F5EF]'}`}>
                <User className="w-4 h-4" />
              </div>
            )}
          </button>

          {/* Red Logout Button (Desktop only) */}
          {onLogout && (
            <button
              onClick={onLogout}
              className={`hidden xl:flex p-2.5 rounded-xl border transition-all cursor-pointer items-center justify-center text-rose-500 hover:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/20 hover:border-rose-500/40`}
              title="خروج از حساب کاربری"
              aria-label="خروج از حساب کاربری"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}

          {/* Mobile Menu Toggle Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`md:hidden p-2.5 rounded-xl border ${
              isLight ? 'bg-[#DDE1DA] border-[#C5CBC3] text-[#20301E]' : 'bg-[#514E47] border-[#716C64] text-[#F8F5EF]'
            }`}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation Menu */}
      {mobileMenuOpen && (
        <div className={`md:hidden mt-3 pt-3 border-t space-y-1 animate-in fade-in duration-200 ${
          isLight ? 'border-[#C5CBC3]' : 'border-[#716C64]'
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
                    ? isLight ? 'bg-[#20301E] text-[#F3F4F0] font-bold' : 'bg-[#A3B69A] text-[#47443E] font-bold'
                    : isLight ? 'text-[#4E554C] hover:text-[#20301E] hover:bg-[#D3DCD0]' : 'text-[#D8D2C8] hover:text-[#F8F5EF] hover:bg-[#68635B]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    isLight ? 'bg-[#D3DCD0] text-[#20301E]' : 'bg-[#B69472] text-[#F8F5EF]'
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

