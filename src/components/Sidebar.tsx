import React from 'react';
import { 
  LayoutDashboard, 
  CalendarDays, 
  Users, 
  MessageSquare, 
  UserCircle, 
  Settings, 
  LogOut,
  ShieldCheck,
  ChevronLeft,
  X
} from 'lucide-react';
import { NavTab, TherapistProfile } from '../types';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  therapist: TherapistProfile;
  upcomingCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  therapist,
  upcomingCount,
  mobileOpen,
  onCloseMobile
}) => {
  const navItems = [
    { id: 'dashboard' as NavTab, label: 'داشبورد', icon: LayoutDashboard },
    { id: 'appointments' as NavTab, label: 'نوبت‌های من', icon: CalendarDays, badge: upcomingCount > 0 ? upcomingCount : undefined },
    { id: 'clients' as NavTab, label: 'مراجعین من', icon: Users },
    { id: 'reviews' as NavTab, label: 'نظرات مراجعین', icon: MessageSquare },
    { id: 'profile' as NavTab, label: 'پروفایل من', icon: UserCircle },
    { id: 'settings' as NavTab, label: 'تنظیمات', icon: Settings },
  ];

  const handleTabClick = (tab: NavTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-5">
      {/* Brand & Header */}
      <div>
        <div className="flex items-center justify-between pb-6 mb-6 border-b border-white/40">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#8C8C73] flex items-center justify-center text-white shadow-sm">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#5A5A40]">پناه</h1>
              <p className="text-xs text-[#7A7A60]">سامانه روانشناسان همکار</p>
            </div>
          </div>
          {/* Close button for mobile */}
          <button 
            onClick={onCloseMobile}
            className="md:hidden p-2 rounded-xl text-[#7A7A60] hover:bg-white/50 transition-colors"
            aria-label="بستن منو"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Availability Status Badge */}
        <div className="mb-6 px-3.5 py-2.5 rounded-2xl bg-white/40 backdrop-blur-sm border border-white/60 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#8C8C73] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#8C8C73]"></span>
            </span>
            <span className="text-xs font-medium text-[#3D3D3D]">وضعیت نوبت‌دهی: فعال</span>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#8C8C73]/15 text-[#5A5A40] font-medium">
            پناه ارشد
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleTabClick(item.id)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-medium transition-all duration-200 group ${
                  isActive
                    ? 'bg-white/50 text-[#5A5A40] border border-white/70 shadow-xs font-bold'
                    : 'text-[#7A7A60] hover:text-[#3D3D3D] hover:bg-white/30'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-5 h-5 transition-colors ${
                    isActive ? 'text-[#8C8C73]' : 'text-[#7A7A60] group-hover:text-[#3D3D3D]'
                  }`} />
                  <span>{item.label}</span>
                </div>
                
                {item.badge !== undefined && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-[#8C8C73] text-white font-medium shadow-2xs">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Therapist Quick Profile Card Footer */}
      <div className="pt-4 border-t border-white/40">
        <div 
          onClick={() => handleTabClick('profile')}
          className="flex items-center justify-between p-3 rounded-2xl bg-white/40 hover:bg-white/60 backdrop-blur-sm border border-white/60 cursor-pointer transition-all duration-200 group"
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <img 
              src={therapist.avatar} 
              alt={therapist.name} 
              className="w-10 h-10 rounded-full object-cover border border-white/80 shadow-xs flex-shrink-0"
            />
            <div className="truncate">
              <p className="text-xs font-semibold text-[#2B2B28] truncate">{therapist.name}</p>
              <p className="text-[11px] text-[#6B6B65] truncate">{therapist.licenseNumber}</p>
            </div>
          </div>
          <ChevronLeft className="w-4 h-4 text-[#6B6B65] group-hover:-translate-x-0.5 transition-transform flex-shrink-0" />
        </div>

        <button 
          onClick={() => alert('جهت خروج از سامانه همکاران پناه مطمئن هستید؟')}
          className="w-full mt-3 flex items-center justify-center gap-2 py-2 text-xs font-medium text-[#6B6B65] hover:text-red-700 hover:bg-red-50/40 rounded-xl transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>خروج از حساب</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-72 h-screen sticky top-0 bg-[#F2EFED]/50 backdrop-blur-xl border-l border-white/30 z-30 flex-shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div 
            className="fixed inset-0 bg-[#2C2C26]/20 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <aside className="relative w-80 max-w-[85vw] h-full bg-[#F2EFED] backdrop-blur-2xl shadow-2xl z-10 flex flex-col border-l border-white/40">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
