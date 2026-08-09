import React, { useState } from 'react';
import { 
  Users, 
  Search, 
  Clock, 
  FileText, 
  ShieldAlert, 
  X, 
  Edit3, 
  Save
} from 'lucide-react';
import { Client, ClientStatus } from '../types';

interface ClientsViewProps {
  clients: Client[];
  onUpdateClientNotes: (clientId: string, newNotes: string) => void;
  searchQuery?: string;
}

export const ClientsView: React.FC<ClientsViewProps> = ({
  clients,
  onUpdateClientNotes,
  searchQuery = ''
}) => {
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [statusFilter, setStatusFilter] = useState<'all' | ClientStatus>('all');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [editingNotes, setEditingNotes] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  const filteredClients = clients.filter((c) => {
    const matchesSearch = c.name.toLowerCase().includes(localSearch.toLowerCase()) || 
                          c.mainConcern.toLowerCase().includes(localSearch.toLowerCase());
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleOpenClientDrawer = (c: Client) => {
    setSelectedClient(c);
    setEditingNotes(c.confidentialNotes || '');
    setIsEditing(false);
  };

  const handleSaveNotes = () => {
    if (selectedClient) {
      onUpdateClientNotes(selectedClient.id, editingNotes);
      setSelectedClient({
        ...selectedClient,
        confidentialNotes: editingNotes
      });
      setIsEditing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Search & Status Filter Bar */}
      <div className="glass-panel rounded-[28px] p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#A2A59C] absolute right-3.5 top-3 pointer-events-none" />
          <input
            type="text"
            placeholder="جستجو بر اساس نام مراجع یا دغدغه اصلی..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="w-full pr-10 pl-4 py-2.5 text-xs rounded-2xl bg-[#141513]/70 border border-white/10 text-[#ECECE6] focus:border-[#8FA89B] focus:outline-none transition-all placeholder:text-[#A2A59C]/60"
          />
        </div>

        {/* Status Pills */}
        <div className="flex items-center gap-2 text-xs self-start sm:self-auto">
          <span className="text-[#A2A59C] font-medium ml-1">وضعیت:</span>
          {[
            { id: 'all', label: 'همه مراجعین' },
            { id: 'active', label: 'در حال درمان' },
            { id: 'completed', label: 'تکمیل‌شده' },
            { id: 'paused', label: 'توقف موقت' }
          ].map((st) => (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id as any)}
              className={`px-3 py-1.5 rounded-full border transition-all cursor-pointer ${
                statusFilter === st.id
                  ? 'bg-[#8FA89B] text-[#141513] border-[#8FA89B] font-bold'
                  : 'bg-white/5 text-[#A2A59C] border-white/10 hover:bg-white/10 hover:text-[#ECECE6]'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Clients Cards Grid */}
      {filteredClients.length === 0 ? (
        <div className="glass-panel rounded-[28px] p-12 text-center max-w-md mx-auto space-y-3">
          <Users className="w-12 h-12 text-[#8FA89B] mx-auto opacity-60" />
          <h3 className="text-base font-bold text-[#ECECE6]">مراجعی یافت نشد</h3>
          <p className="text-xs text-[#A2A59C]">با این عبارت جستجو یا فیلتر مراجعی ثبت نشده است.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredClients.map((client) => (
            <div
              key={client.id}
              onClick={() => handleOpenClientDrawer(client)}
              className="glass-panel glass-panel-hover rounded-[28px] p-5 space-y-4 cursor-pointer relative overflow-hidden group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={client.avatar}
                    alt={client.name}
                    className="w-12 h-12 rounded-2xl object-cover border border-white/10 shadow-2xs flex-shrink-0"
                  />
                  <div>
                    <h4 className="text-base font-bold text-[#ECECE6] group-hover:text-[#8FA89B] transition-colors">
                      {client.name}
                    </h4>
                    {client.age && (
                      <p className="text-xs text-[#A2A59C]">{client.gender} • {client.age} ساله</p>
                    )}
                  </div>
                </div>

                <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-medium ${
                  client.status === 'active'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : client.status === 'completed'
                    ? 'bg-slate-500/20 text-slate-300 border border-slate-500/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}>
                  {client.status === 'active' && 'در حال درمان'}
                  {client.status === 'completed' && 'پایان درمان'}
                  {client.status === 'paused' && 'توقف موقت'}
                </span>
              </div>

              {/* Main Concern */}
              <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 text-xs text-[#A2A59C]">
                <span className="font-semibold text-[#ECECE6]">دغدغه اصلی:</span> {client.mainConcern}
              </div>

              {/* Stats Footer */}
              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-[#A2A59C]">
                <div className="flex items-center gap-1 font-semibold text-[#ECECE6]">
                  <Clock className="w-3.5 h-3.5 text-[#8FA89B]" />
                  <span>تعداد جلسات: {client.totalSessions}</span>
                </div>
                <span>آخرین جلسه: {client.lastSessionDate}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Client Detail Modal / Drawer */}
      {selectedClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="glass-modal rounded-[32px] p-6 md:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-6 relative animate-in fade-in zoom-in-95 duration-200 border border-white/10 bg-[#1A1C19]">
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-4">
                <img
                  src={selectedClient.avatar}
                  alt={selectedClient.name}
                  className="w-16 h-16 rounded-2xl object-cover border border-white/10 shadow-xs"
                />
                <div>
                  <h3 className="text-xl font-bold text-[#ECECE6]">{selectedClient.name}</h3>
                  <p className="text-xs text-[#A2A59C] mt-0.5">
                    {selectedClient.phone} {selectedClient.email ? `• ${selectedClient.email}` : ''}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedClient(null)}
                className="p-2 rounded-xl text-[#A2A59C] hover:bg-white/10 hover:text-[#ECECE6] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                <p className="text-[#A2A59C]">تعداد کل جلسات</p>
                <p className="text-lg font-bold text-[#ECECE6] mt-0.5">{selectedClient.totalSessions}</p>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                <p className="text-[#A2A59C]">آخرین مراجعه</p>
                <p className="text-sm font-bold text-[#ECECE6] mt-1">{selectedClient.lastSessionDate}</p>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                <p className="text-[#A2A59C]">وضعیت پرونده</p>
                <p className="text-sm font-bold text-emerald-400 mt-1">
                  {selectedClient.status === 'active' ? 'در حال درمان' : 'پایان درمان'}
                </p>
              </div>
            </div>

            {/* Initial Assessment & Concern */}
            <div className="space-y-2 text-xs">
              <h4 className="font-bold text-[#ECECE6] flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#8FA89B]" />
                <span>ارزیابی و تشخيص اولیه</span>
              </h4>
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-[#ECECE6] leading-relaxed">
                {selectedClient.initialAssessment || 'اطلاعات ارزیابی ثبت نشده است.'}
              </div>
            </div>

            {/* Emergency Contact */}
            {selectedClient.emergencyContact && (
              <div className="space-y-1 text-xs">
                <h4 className="font-bold text-[#ECECE6] flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  <span>تماس اضطراری (پشتیبان مراجع)</span>
                </h4>
                <p className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-300 font-medium">
                  {selectedClient.emergencyContact}
                </p>
              </div>
            )}

            {/* Confidential Therapist Notes Section */}
            <div className="space-y-3 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#ECECE6]">یادداشت‌های محرمانه پرونده (مخصوص روانشناس)</h4>
                {!isEditing ? (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="text-xs text-[#8FA89B] hover:text-[#ECECE6] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>ویرایش</span>
                  </button>
                ) : (
                  <button
                    onClick={handleSaveNotes}
                    className="text-xs text-emerald-400 font-bold flex items-center gap-1 cursor-pointer bg-emerald-500/20 px-3 py-1 rounded-full border border-emerald-500/30"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>ذخیره تغییرات</span>
                  </button>
                )}
              </div>

              {isEditing ? (
                <textarea
                  value={editingNotes}
                  onChange={(e) => setEditingNotes(e.target.value)}
                  rows={5}
                  className="w-full p-3 rounded-2xl bg-[#141513] border border-[#8FA89B] text-xs text-[#ECECE6] focus:outline-none leading-relaxed"
                />
              ) : (
                <p className="p-4 rounded-2xl bg-white/5 border border-white/10 text-xs text-[#ECECE6] leading-relaxed whitespace-pre-line">
                  {selectedClient.confidentialNotes || 'هیچ یادداشت محرمانه‌ای ثبت نشده است.'}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

