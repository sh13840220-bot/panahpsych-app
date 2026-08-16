import React, { useState } from 'react';
import { 
  TrendingUp, 
  DollarSign, 
  CheckCircle2, 
  Calendar, 
  BarChart2, 
  Table as TableIcon, 
  Video, 
  MapPin, 
  Filter
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  CartesianGrid,
  Cell
} from 'recharts';
import { Appointment, TherapistProfile } from '../types';

interface FinancialRevenueChartProps {
  appointments: Appointment[];
  therapist: TherapistProfile;
}

// Convert Persian numbers to English for math calculations
const persianToEnglishDigits = (str: string): string => {
  return str.replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d).toString());
};

// Format number to Persian currency string with commas
const formatToman = (num: number): string => {
  return new Intl.NumberFormat('fa-IR').format(num) + ' تومان';
};

// Format number to Persian digits
const toPersianNum = (num: number): string => {
  return new Intl.NumberFormat('fa-IR').format(num);
};

export const FinancialRevenueChart: React.FC<FinancialRevenueChartProps> = ({
  appointments,
  therapist
}) => {
  const [filterSessionType, setFilterSessionType] = useState<'all' | 'online' | 'in_person'>('all');
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');

  // Fees from therapist profile (fallback to defaults if 0)
  const feeOnline = therapist.consultationFeeOnline > 0 ? therapist.consultationFeeOnline : 500000;
  const feeInPerson = therapist.consultationFeeInPerson > 0 ? therapist.consultationFeeInPerson : 650000;

  // Filter completed appointments for current month (05 / مرداد)
  const completedAppointments = appointments.filter((apt) => {
    if (apt.status !== 'completed') return false;
    if (filterSessionType !== 'all' && apt.type !== filterSessionType) return false;
    return true;
  });

  // 4 Weeks buckets for current month (۱ تا ۷, ۸ تا ۱۴, ۱۵ تا ۲۱, ۲۲ تا ۳۱)
  const weeksData = [
    {
      weekKey: 'week1',
      name: 'هفته اول',
      dateRange: '۱ تا ۷ مرداد',
      onlineCount: 0,
      inPersonCount: 0,
      onlineRevenue: 0,
      inPersonRevenue: 0,
      totalRevenue: 0,
      totalCount: 0
    },
    {
      weekKey: 'week2',
      name: 'هفته دوم',
      dateRange: '۸ تا ۱۴ مرداد',
      onlineCount: 0,
      inPersonCount: 0,
      onlineRevenue: 0,
      inPersonRevenue: 0,
      totalRevenue: 0,
      totalCount: 0
    },
    {
      weekKey: 'week3',
      name: 'هفته سوم',
      dateRange: '۱۵ تا ۲۱ مرداد',
      onlineCount: 0,
      inPersonCount: 0,
      onlineRevenue: 0,
      inPersonRevenue: 0,
      totalRevenue: 0,
      totalCount: 0
    },
    {
      weekKey: 'week4',
      name: 'هفته چهارم',
      dateRange: '۲۲ تا ۳۱ مرداد',
      onlineCount: 0,
      inPersonCount: 0,
      onlineRevenue: 0,
      inPersonRevenue: 0,
      totalRevenue: 0,
      totalCount: 0
    }
  ];

  completedAppointments.forEach((apt) => {
    const englishDate = persianToEnglishDigits(apt.date);
    const parts = englishDate.split('/');
    let day = 1;
    if (parts.length === 3) {
      day = parseInt(parts[2], 10) || 1;
    }

    let weekIdx = 0;
    if (day <= 7) weekIdx = 0;
    else if (day <= 14) weekIdx = 1;
    else if (day <= 21) weekIdx = 2;
    else weekIdx = 3;

    const price = apt.type === 'online' ? feeOnline : feeInPerson;

    if (apt.type === 'online') {
      weeksData[weekIdx].onlineCount += 1;
      weeksData[weekIdx].onlineRevenue += price;
    } else {
      weeksData[weekIdx].inPersonCount += 1;
      weeksData[weekIdx].inPersonRevenue += price;
    }

    weeksData[weekIdx].totalRevenue += price;
    weeksData[weekIdx].totalCount += 1;
  });

  // Calculate totals
  const totalMonthRevenue = weeksData.reduce((acc, w) => acc + w.totalRevenue, 0);
  const totalCompletedCount = weeksData.reduce((acc, w) => acc + w.totalCount, 0);
  const avgSessionRevenue = totalCompletedCount > 0 ? Math.round(totalMonthRevenue / totalCompletedCount) : 0;

  // Find best performing week
  const bestWeek = [...weeksData].sort((a, b) => b.totalRevenue - a.totalRevenue)[0];

  // Colors for Recharts bars (strictly from the respective palettes)
  const isLight = typeof document !== 'undefined' && document.documentElement.classList.contains('light-theme');
  const barColors = isLight 
    ? ['#20301E', '#7D8B70', '#B6C1AB', '#7F634A']
    : ['#A3B69A', '#B8C7B0', '#D3DDD0', '#B69472'];

  // Custom Tooltip for Recharts
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="p-3.5 rounded-2xl bg-[#514E47] border border-[#716C64] backdrop-blur-xl shadow-xl text-xs space-y-2 text-[#F8F5EF] min-w-48">
          <div className="flex items-center justify-between border-b border-[#716C64] pb-2">
            <span className="font-bold">{label} ({data.dateRange})</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#68635B] text-[#D3DDD0] font-semibold">
              {toPersianNum(data.totalCount)} جلسه
            </span>
          </div>
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between items-center text-[#D8D2C8]">
              <span className="flex items-center gap-1">
                <Video className="w-3 h-3 text-[#A3B69A]" />
                آنلاین ({toPersianNum(data.onlineCount)} جلسه):
              </span>
              <span className="font-semibold text-[#F8F5EF]">{formatToman(data.onlineRevenue)}</span>
            </div>
            <div className="flex justify-between items-center text-[#D8D2C8]">
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3 text-[#B69472]" />
                حضوری ({toPersianNum(data.inPersonCount)} جلسه):
              </span>
              <span className="font-semibold text-[#F8F5EF]">{formatToman(data.inPersonRevenue)}</span>
            </div>
            <div className="flex justify-between items-center font-bold text-[#F8F5EF] border-t border-[#716C64] pt-1.5 mt-1">
              <span>درآمد کل هفته:</span>
              <span className="text-[#A3B69A]">{formatToman(data.totalRevenue)}</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="glass-panel rounded-[32px] p-6 space-y-6 border border-[#A3B69A]/25 relative overflow-hidden shadow-lg">
      {/* Background Subtle Gradient */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-[#A3B69A]/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4 relative z-10">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-[#A3B69A]/15 text-[#D3DDD0] border border-[#A3B69A]/20">
              <TrendingUp className="w-5 h-5 text-[#A3B69A]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#F8F5EF]">
                نمودار درآمد نوبت‌های تکمیل‌شده (مرداد ۱۴۰۳)
              </h3>
              <p className="text-xs text-[#D8D2C8] mt-0.5">
                تحلیل تفکیکی درآمد حاصل از جلسات مشاوره انجام‌شده به تفکیک هفته
              </p>
            </div>
          </div>
        </div>

        {/* View Toggle & Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Session Type Filter */}
          <div className="flex items-center gap-1 p-1 rounded-2xl bg-white/5 border border-white/10 text-xs">
            <button
              onClick={() => setFilterSessionType('all')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer font-semibold ${
                filterSessionType === 'all' 
                  ? 'bg-[#A3B69A] text-[#47443E] font-bold shadow-xs' 
                  : 'text-[#D8D2C8] hover:text-[#F8F5EF]'
              }`}
            >
              همه
            </button>
            <button
              onClick={() => setFilterSessionType('online')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer font-semibold flex items-center gap-1 ${
                filterSessionType === 'online' 
                  ? 'bg-[#A3B69A] text-[#47443E] font-bold shadow-xs' 
                  : 'text-[#D8D2C8] hover:text-[#F8F5EF]'
              }`}
            >
              <Video className="w-3 h-3" />
              <span>آنلاین</span>
            </button>
            <button
              onClick={() => setFilterSessionType('in_person')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer font-semibold flex items-center gap-1 ${
                filterSessionType === 'in_person' 
                  ? 'bg-[#A3B69A] text-[#47443E] font-bold shadow-xs' 
                  : 'text-[#D8D2C8] hover:text-[#F8F5EF]'
              }`}
            >
              <MapPin className="w-3 h-3" />
              <span>حضوری</span>
            </button>
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center p-1 rounded-2xl bg-white/5 border border-white/10 text-xs">
            <button
              onClick={() => setViewMode('chart')}
              className={`p-2 rounded-xl transition-all cursor-pointer ${
                viewMode === 'chart' ? 'bg-[#A3B69A] text-[#47443E]' : 'text-[#D8D2C8] hover:text-[#F8F5EF]'
              }`}
              title="نمایش نمودار"
            >
              <BarChart2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-2 rounded-xl transition-all cursor-pointer ${
                viewMode === 'table' ? 'bg-[#A3B69A] text-[#47443E]' : 'text-[#D8D2C8] hover:text-[#F8F5EF]'
              }`}
              title="نمایش جدول"
            >
              <TableIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#D8D2C8]">
            <span>کل درآمد ماه جاری</span>
            <DollarSign className="w-4 h-4 text-[#A3B69A]" />
          </div>
          <p className="text-lg font-bold text-[#F8F5EF]">{formatToman(totalMonthRevenue)}</p>
          <span className="text-[10px] text-[#A3B69A] font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            از نوبت‌های تکمیل‌شده
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#D8D2C8]">
            <span>تعداد جلسات انجام‌شده</span>
            <CheckCircle2 className="w-4 h-4 text-[#A3B69A]" />
          </div>
          <p className="text-lg font-bold text-[#F8F5EF]">{toPersianNum(totalCompletedCount)} جلسه</p>
          <span className="text-[10px] text-[#D8D2C8]">در طول این ماه</span>
        </div>

        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#D8D2C8]">
            <span>میانگین درآمد هر جلسه</span>
            <TrendingUp className="w-4 h-4 text-[#A3B69A]" />
          </div>
          <p className="text-lg font-bold text-[#F8F5EF]">{formatToman(avgSessionRevenue)}</p>
          <span className="text-[10px] text-[#D8D2C8]">بر اساس نرخ نوبت‌ها</span>
        </div>

        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#D8D2C8]">
            <span>پردرآمدترین هفته</span>
            <Calendar className="w-4 h-4 text-[#A3B69A]" />
          </div>
          <p className="text-lg font-bold text-[#F8F5EF]">{bestWeek ? bestWeek.name : '-'}</p>
          <span className="text-[10px] text-[#A3B69A] font-semibold">
            {bestWeek ? formatToman(bestWeek.totalRevenue) : '۰ تومان'}
          </span>
        </div>
      </div>

      {/* Main View: Chart or Table */}
      {viewMode === 'chart' ? (
        <div className="pt-2">
          <div className="h-64 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={weeksData}
                margin={{ top: 20, right: 10, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  tick={{ fill: '#D8D2C8', fontSize: 12, fontFamily: 'inherit' }} 
                  axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                  tickLine={false}
                />
                <YAxis 
                  tick={{ fill: '#D8D2C8', fontSize: 10, fontFamily: 'inherit' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val) => `${val / 1000000}م`}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                <Bar 
                  dataKey="totalRevenue" 
                  radius={[12, 12, 0, 0]}
                  maxBarSize={55}
                >
                  {weeksData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={barColors[index % barColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-[#D8D2C8] pt-2 border-t border-[#716C64]">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: barColors[0] }} />
              <span>هفته اول (۱ تا ۷)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: barColors[1] }} />
              <span>هفته دوم (۸ تا ۱۴)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: barColors[2] }} />
              <span>هفته سوم (۱۵ تا ۲۱)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: barColors[3] }} />
              <span>هفته چهارم (۲۲ تا ۳۱)</span>
            </div>
          </div>
        </div>
      ) : (
        /* Detailed Table View */
        <div className="overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full text-xs text-right text-[#D8D2C8]">
            <thead className="bg-white/5 text-[#F8F5EF] font-bold border-b border-white/10">
              <tr>
                <th className="p-3.5">عنوان هفته</th>
                <th className="p-3.5">بازه زمانی</th>
                <th className="p-3.5">جلسات آنلاین</th>
                <th className="p-3.5">جلسات حضوری</th>
                <th className="p-3.5">تعداد کل</th>
                <th className="p-3.5">درآمد کل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {weeksData.map((w) => (
                <tr key={w.weekKey} className="hover:bg-white/5 transition-colors">
                  <td className="p-3.5 font-bold text-[#F8F5EF]">{w.name}</td>
                  <td className="p-3.5">{w.dateRange}</td>
                  <td className="p-3.5 text-[#A3B69A] font-medium">{toPersianNum(w.onlineCount)} جلسه</td>
                  <td className="p-3.5 text-[#B69472] font-medium">{toPersianNum(w.inPersonCount)} جلسه</td>
                  <td className="p-3.5 font-bold text-[#F8F5EF]">{toPersianNum(w.totalCount)} جلسه</td>
                  <td className="p-3.5 font-bold text-[#A3B69A]">{formatToman(w.totalRevenue)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-white/10 text-[#F8F5EF] font-bold border-t border-white/10">
              <tr>
                <td className="p-3.5" colSpan={2}>مجموع کل ماه جاری:</td>
                <td className="p-3.5 text-[#A3B69A]">
                  {toPersianNum(weeksData.reduce((a, b) => a + b.onlineCount, 0))} جلسه
                </td>
                <td className="p-3.5 text-[#B69472]">
                  {toPersianNum(weeksData.reduce((a, b) => a + b.inPersonCount, 0))} جلسه
                </td>
                <td className="p-3.5">
                  {toPersianNum(totalCompletedCount)} جلسه
                </td>
                <td className="p-3.5 text-[#A3B69A]">
                  {formatToman(totalMonthRevenue)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
};
