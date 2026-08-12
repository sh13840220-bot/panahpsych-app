import React, { useState } from 'react';
import { 
  Users, 
  User,
  Search, 
  Clock, 
  FileText, 
  ShieldAlert, 
  X, 
  Edit3, 
  Save,
  Download,
  FileSpreadsheet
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

  const handleExportAllCSV = () => {
    if (filteredClients.length === 0) return;

    const headers = [
      'شناسه مراجع',
      'نام و نام خانوادگی',
      'شماره همراه',
      'پست الکترونیک',
      'سن',
      'جنسیت',
      'دغدغه اصلی',
      'تعداد جلسات',
      'تاریخ آخرین جلسه',
      'وضعیت درمان',
      'ارزیابی و تشخیص اولیه',
      'تماس اضطراری',
      'یادداشت‌های محرمانه روانشناس'
    ];

    const statusMap: Record<ClientStatus, string> = {
      active: 'در حال درمان',
      completed: 'تکمیل‌شده',
      paused: 'توقف موقت'
    };

    const formatCell = (val: string | number | undefined | null) => {
      if (val === undefined || val === null || val === '') return '""';
      const cleanVal = String(val).replace(/"/g, '""');
      return `"${cleanVal}"`;
    };

    const rows = filteredClients.map((c) => [
      formatCell(c.id),
      formatCell(c.name),
      formatCell(c.phone),
      formatCell(c.email || '-'),
      formatCell(c.age || '-'),
      formatCell(c.gender || '-'),
      formatCell(c.mainConcern),
      formatCell(c.totalSessions),
      formatCell(c.lastSessionDate),
      formatCell(statusMap[c.status] || c.status),
      formatCell(c.initialAssessment || '-'),
      formatCell(c.emergencyContact || '-'),
      formatCell(c.confidentialNotes || 'بدون یادداشت')
    ]);

    // UTF-8 BOM for correct Persian text rendering in Excel
    const csvString = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');

    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `لیست_مراجعین_و_یادداشت‌ها_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportSingleClientCSV = (client: Client) => {
    const headers = [
      'شناسه مراجع',
      'نام و نام خانوادگی',
      'شماره همراه',
      'پست الکترونیک',
      'سن',
      'جنسیت',
      'دغدغه اصلی',
      'تعداد جلسات',
      'تاریخ آخرین جلسه',
      'وضعیت درمان',
      'ارزیابی و تشخیص اولیه',
      'تماس اضطراری',
      'یادداشت‌های محرمانه روانشناس'
    ];

    const statusMap: Record<ClientStatus, string> = {
      active: 'در حال درمان',
      completed: 'تکمیل‌شده',
      paused: 'توقف موقت'
    };

    const formatCell = (val: string | number | undefined | null) => {
      if (val === undefined || val === null || val === '') return '""';
      const cleanVal = String(val).replace(/"/g, '""');
      return `"${cleanVal}"`;
    };

    const row = [
      formatCell(client.id),
      formatCell(client.name),
      formatCell(client.phone),
      formatCell(client.email || '-'),
      formatCell(client.age || '-'),
      formatCell(client.gender || '-'),
      formatCell(client.mainConcern),
      formatCell(client.totalSessions),
      formatCell(client.lastSessionDate),
      formatCell(statusMap[client.status] || client.status),
      formatCell(client.initialAssessment || '-'),
      formatCell(client.emergencyContact || '-'),
      formatCell(client.confidentialNotes || 'بدون یادداشت')
    ];

    const csvString = '\uFEFF' + [headers.join(','), row.join(',')].join('\r\n');

    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `پرونده_${client.name.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Search, Status Filter & CSV Export Bar */}
      <div className="glass-panel rounded-[28px] p-5 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#D3DDD0] absolute right-3.5 top-3 pointer-events-none" />
          <input
            type="text"
            placeholder="جستجو بر اساس نام مراجع یا دغدغه اصلی..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="w-full pr-10 pl-4 py-2.5 text-xs rounded-2xl bg-[#5A564F] border border-white/10 text-[#F8F5EF] focus:border-[#A3B69A] focus:outline-none transition-all placeholder:text-[#D8D2C8]/60"
          />
        </div>

        {/* Right Controls: Status Pills & CSV Download */}
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          {/* Status Pills */}
          <div className="flex items-center gap-1.5 text-xs flex-wrap">
            <span className="text-[#D8D2C8] font-medium ml-1">وضعیت:</span>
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
                    ? 'bg-[#A3B69A] text-[#47443E] border-[#A3B69A] font-bold'
                    : 'bg-white/5 text-[#D8D2C8] border-white/10 hover:bg-white/10 hover:text-[#F8F5EF]'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Export CSV Button */}
          <button
            onClick={handleExportAllCSV}
            disabled={filteredClients.length === 0}
            className={`px-4 py-2 rounded-full border text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-2 shrink-0 ${
              filteredClients.length > 0
                ? 'bg-[#A3B69A]/15 hover:bg-[#A3B69A] text-[#D3DDD0] hover:text-[#47443E] border-[#A3B69A]/30 shadow-xs'
                : 'bg-white/5 text-[#D8D2C8]/40 border-white/5 cursor-not-allowed'
            }`}
            title="دریافت لیست مراجعین و یادداشت‌ها به فرمت CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span>خروجی CSV ({filteredClients.length})</span>
          </button>
        </div>
      </div>

      {/* Clients Cards Grid */}
      {filteredClients.length === 0 ? (
        <div className="glass-panel rounded-[28px] p-12 text-center max-w-md mx-auto space-y-3">
          <Users className="w-12 h-12 text-[#A3B69A] mx-auto opacity-60" />
          <h3 className="text-base font-bold text-[#F8F5EF]">مراجعی یافت نشد</h3>
          <p className="text-xs text-[#D8D2C8]">با این عبارت جستجو یا فیلتر مراجعی ثبت نشده است.</p>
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
                  {client.avatar ? (
                    <img
                      src={client.avatar}
                      alt={client.name}
                      className="w-12 h-12 rounded-2xl object-cover border border-white/10 shadow-2xs flex-shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-[#A3B69A]/20 border border-[#A3B69A]/30 flex items-center justify-center flex-shrink-0 text-[#D3DDD0]">
                      <User className="w-6 h-6" />
                    </div>
                  )}
                  <div>
                    <h4 className="text-base font-bold text-[#F8F5EF] group-hover:text-[#D3DDD0] transition-colors">
                      {client.name}
                    </h4>
                    {client.age && (
                      <p className="text-xs text-[#D8D2C8]">{client.gender} • {client.age} ساله</p>
                    )}
                  </div>
                </div>

                <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-medium ${
                  client.status === 'active'
                    ? 'bg-[#A3B69A]/20 text-[#D3DDD0] border border-[#A3B69A]/30'
                    : client.status === 'completed'
                    ? 'bg-white/10 text-[#D8D2C8] border border-white/20'
                    : 'bg-[#B69472]/20 text-[#D8D2C8] border border-[#B69472]/30'
                }`}>
                  {client.status === 'active' && 'در حال درمان'}
                  {client.status === 'completed' && 'پایان درمان'}
                  {client.status === 'paused' && 'توقف موقت'}
                </span>
              </div>

              {/* Main Concern */}
              <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 text-xs text-[#D8D2C8]">
                <span className="font-semibold text-[#F8F5EF]">دغدغه اصلی:</span> {client.mainConcern}
              </div>

              {/* Stats Footer */}
              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-[#D8D2C8]">
                <div className="flex items-center gap-1 font-semibold text-[#F8F5EF]">
                  <Clock className="w-3.5 h-3.5 text-[#D3DDD0]" />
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
          <div className="glass-modal rounded-[32px] p-6 md:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-6 relative animate-in fade-in zoom-in-95 duration-200 border border-white/10 text-[#F8F5EF]">
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-4">
                {selectedClient.avatar ? (
                  <img
                    src={selectedClient.avatar}
                    alt={selectedClient.name}
                    className="w-16 h-16 rounded-2xl object-cover border border-white/10 shadow-xs"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-[#A3B69A]/20 border border-[#A3B69A]/30 flex items-center justify-center text-[#D3DDD0] flex-shrink-0">
                    <User className="w-8 h-8" />
                  </div>
                )}
                <div>
                  <h3 className="text-xl font-bold text-[#F8F5EF]">{selectedClient.name}</h3>
                  <p className="text-xs text-[#D8D2C8] mt-0.5">
                    {selectedClient.phone} {selectedClient.email ? `• ${selectedClient.email}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleExportSingleClientCSV(selectedClient)}
                  className="px-3.5 py-1.5 rounded-full bg-[#A3B69A]/15 hover:bg-[#A3B69A] text-[#D3DDD0] hover:text-[#47443E] border border-[#A3B69A]/30 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                  title="دانلود خروجی CSV برای این پرونده"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>خروجی CSV پرونده</span>
                </button>
                <button
                  onClick={() => setSelectedClient(null)}
                  className="p-2 rounded-xl text-[#F8F5EF] hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                <p className="text-[#D8D2C8]">تعداد کل جلسات</p>
                <p className="text-lg font-bold text-[#F8F5EF] mt-0.5">{selectedClient.totalSessions}</p>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                <p className="text-[#D8D2C8]">آخرین مراجعه</p>
                <p className="text-sm font-bold text-[#F8F5EF] mt-1">{selectedClient.lastSessionDate}</p>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                <p className="text-[#D8D2C8]">وضعیت پرونده</p>
                <p className="text-sm font-bold text-[#D3DDD0] mt-1">
                  {selectedClient.status === 'active' ? 'در حال درمان' : 'پایان درمان'}
                </p>
              </div>
            </div>

            {/* Initial Assessment & Concern */}
            <div className="space-y-2 text-xs">
              <h4 className="font-bold text-[#F8F5EF] flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#D3DDD0]" />
                <span>ارزیابی و تشخيص اولیه</span>
              </h4>
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-[#D8D2C8] leading-relaxed">
                {selectedClient.initialAssessment || 'اطلاعات ارزیابی ثبت نشده است.'}
              </div>
            </div>

            {/* Emergency Contact */}
            {selectedClient.emergencyContact && (
              <div className="space-y-1 text-xs">
                <h4 className="font-bold text-[#F8F5EF] flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-[#B69472]" />
                  <span>تماس اضطراری (پشتیبان مراجع)</span>
                </h4>
                <p className="p-3 rounded-2xl bg-[#B69472]/15 border border-[#B69472]/20 text-[#F8F5EF] font-medium">
                  {selectedClient.emergencyContact}
                </p>
              </div>
            )}

            {/* Confidential Therapist Notes Section */}
            <div className="space-y-3 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#F8F5EF]">یادداشت‌های محرمانه پرونده (مخصوص روانشناس)</h4>
                {!isEditing ? (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="text-xs text-[#A3B69A] hover:text-[#D3DDD0] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>ویرایش</span>
                  </button>
                ) : (
                  <button
                    onClick={handleSaveNotes}
                    className="text-xs text-[#47443E] font-bold flex items-center gap-1 cursor-pointer bg-[#A3B69A] px-3 py-1 rounded-full hover:opacity-90 transition-opacity"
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
                  className="w-full p-3 rounded-2xl bg-[#5A564F] border border-[#A3B69A] text-xs text-[#F8F5EF] focus:outline-none leading-relaxed"
                />
              ) : (
                <p className="p-4 rounded-2xl bg-white/5 border border-white/10 text-xs text-[#D8D2C8] leading-relaxed whitespace-pre-line">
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

