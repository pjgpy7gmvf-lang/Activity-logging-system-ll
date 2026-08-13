import React, { useState, useMemo } from 'react';
import { AttendanceRecord } from '../types';
import { DORMITORIES, ACTIVITY_TYPES } from '../constants';
import { CustomDatePicker } from './CustomDatePicker';
import {
  PieChart as RePieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  LineChart,
  Line,
} from 'recharts';
import {
  BarChart3,
  Users,
  Building2,
  CheckCircle2,
  XCircle,
  Stethoscope,
  Home,
  Briefcase,
  UserX,
  Calendar,
  Layers,
  Utensils,
  TrendingUp,
} from 'lucide-react';

interface DashboardSectionProps {
  records: AttendanceRecord[];
}

export const DashboardSection: React.FC<DashboardSectionProps> = ({ records }) => {
  const getTodayString = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [selectedDate, setSelectedDate] = useState<string>(getTodayString());

  // Filter records for the selected date
  const selectedDateRecords = useMemo(() => {
    return records.filter((r) => r.date === selectedDate);
  }, [records, selectedDate]);

  // Unique reported dorms on selected date
  const reportedDormNames = useMemo(() => {
    const set = new Set<string>();
    selectedDateRecords.forEach((r) => set.add(r.dormName));
    return Array.from(set);
  }, [selectedDateRecords]);

  // Unreported dorms list
  const unreportedDormNames = useMemo(() => {
    return DORMITORIES.map((d) => d.name).filter((name) => !reportedDormNames.includes(name));
  }, [reportedDormNames]);

  // Sum calculations for selected date
  const stats = useMemo(() => {
    let totalStudentsSum = 0;
    let presentSum = 0;
    let sickSum = 0;
    let homeSum = 0;
    let traySum = 0;
    let activitySum = 0;
    let absentSum = 0;

    selectedDateRecords.forEach((r) => {
      totalStudentsSum += r.totalCount || 0;
      presentSum += r.presentCount || 0;
      sickSum += r.sickCount || 0;
      homeSum += r.homeCount || 0;
      traySum += r.trayCount || 0;
      activitySum += r.activityCount || 0;
      absentSum += r.absentCount || 0;
    });

    return {
      todayRecordsCount: selectedDateRecords.length,
      reportedDormsCount: reportedDormNames.length,
      totalStudentsSum,
      presentSum,
      sickSum,
      homeSum,
      traySum,
      activitySum,
      absentSum,
    };
  }, [selectedDateRecords, reportedDormNames]);

  // Pie Chart Data
  const pieData = [
    { name: 'มารวม', value: stats.presentSum, color: '#10b981' },
    { name: 'ลาป่วย', value: stats.sickSum, color: '#f59e0b' },
    { name: 'กลับบ้าน', value: stats.homeSum, color: '#0284c7' },
    { name: 'ถาด', value: stats.traySum, color: '#6366f1' },
    { name: 'ทำกิจกรรม', value: stats.activitySum, color: '#8b5cf6' },
    { name: 'ขาด', value: stats.absentSum, color: '#f43f5e' },
  ].filter((item) => item.value > 0);

  // Bar Chart Data per Dormitory
  const barChartData = useMemo(() => {
    return DORMITORIES.map((dorm) => {
      const dormRecs = selectedDateRecords.filter((r) => r.dormName === dorm.name);
      let total = 0;
      let present = 0;
      let absent = 0;

      dormRecs.forEach((r) => {
        total += r.totalCount || 0;
        present += r.presentCount || 0;
        absent += r.absentCount || 0;
      });

      return {
        name: dorm.name,
        'ยอดเต็ม': total,
        'มารวม': present,
        'ขาด': absent,
      };
    });
  }, [selectedDateRecords]);

  // Line Chart Data over time
  const lineChartData = useMemo(() => {
    const map = new Map<string, { date: string; present: number; absent: number; total: number }>();

    // Collect dates
    records.forEach((r) => {
      if (!map.has(r.date)) {
        map.set(r.date, { date: r.date, present: 0, absent: 0, total: 0 });
      }
      const entry = map.get(r.date)!;
      entry.present += r.presentCount || 0;
      entry.absent += r.absentCount || 0;
      entry.total += r.totalCount || 0;
    });

    const arr = Array.from(map.values());
    arr.sort((a, b) => (a.date > b.date ? 1 : -1));
    return arr.slice(-10); // last 10 days
  }, [records]);

  return (
    <div className="max-w-7xl mx-auto my-6 px-4 sm:px-6 space-y-6">
      
      {/* Header & Date Selector - Glass Header */}
      <div className="bg-slate-900/60 backdrop-blur-2xl rounded-2xl p-5 sm:p-6 text-white shadow-2xl border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-cyan-500/10 text-cyan-300 px-3 py-0.5 rounded-full text-xs font-bold mb-1 border border-cyan-400/30">
            <BarChart3 className="w-3.5 h-3.5 text-cyan-400" />
            <span>สถิติวินิจฉัยและสถิติภาพรวม</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-100">
            📊 แดชบอร์ดสรุปสถิติการเข้าร่วมกิจกรรม
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            โรงเรียนราชประชานุเคราะห์ ๕๓ จังหวัดสกลนคร
          </p>
        </div>

        {/* Date Switcher Glass Tile */}
        <div className="w-56 sm:w-64 relative z-30 self-start md:self-center">
          <CustomDatePicker
            label="เลือกวันที่สรุปสถิติ 📅"
            value={selectedDate}
            onChange={setSelectedDate}
          />
        </div>
      </div>

      {/* Metrics Cards Bento Grid - Dark Glass */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Reported Dorms - Dark Glass */}
        <div className="bg-slate-900/60 backdrop-blur-2xl p-4 rounded-2xl shadow-2xl border border-white/10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">รายงานแล้ว</span>
              <CheckCircle2 className="w-5 h-5 text-cyan-400" />
            </div>
            <div className="text-3xl font-extrabold text-slate-100">
              {stats.reportedDormsCount} <span className="text-sm font-bold text-slate-500">/ 16 หอ</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2.5 overflow-hidden border border-white/5">
              <div
                className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.round((stats.reportedDormsCount / 16) * 100)}%` }}
              ></div>
            </div>
          </div>
          <span className="text-[10px] text-cyan-400 font-bold mt-2 block">
            คิดเป็น {Math.round((stats.reportedDormsCount / 16) * 100)}% ของหอพักทั้งหมด
          </span>
        </div>

        {/* Total Present Today - Dark Glass */}
        <div className="bg-slate-900/60 backdrop-blur-2xl p-4 rounded-2xl shadow-2xl border border-white/10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">มารวมวันนี้</span>
              <Users className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="text-3xl font-extrabold text-emerald-400">{stats.presentSum}</div>
            <p className="text-[10px] text-emerald-300 mt-2 font-medium">
              จากยอดรวมนักเรียน {stats.totalStudentsSum} คน
            </p>
          </div>
        </div>

        {/* Total Sick & Home - Dark Glass */}
        <div className="bg-slate-900/60 backdrop-blur-2xl p-4 rounded-2xl shadow-2xl border border-white/10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">ลาป่วย / กลับบ้าน</span>
              <Home className="w-5 h-5 text-amber-400" />
            </div>
            <div className="text-3xl font-extrabold text-amber-400">
              {stats.sickSum + stats.homeSum}
            </div>
            <p className="text-[10px] text-amber-300 mt-2 font-medium">
              ลาป่วย {stats.sickSum} คน • กลับบ้าน {stats.homeSum} คน
            </p>
          </div>
        </div>

        {/* Total Absent Today - Dark Glass */}
        <div className="bg-slate-900/60 backdrop-blur-2xl p-4 rounded-2xl shadow-2xl border border-white/10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">ขาดกิจกรรม</span>
              <XCircle className="w-5 h-5 text-rose-400" />
            </div>
            <div className="text-3xl font-extrabold text-rose-400">{stats.absentSum}</div>
            <p className="text-[10px] font-medium mt-2 text-rose-300">
              {stats.absentSum > 0 ? `พบขาดกิจกรรม ${stats.absentSum} คน` : 'ไม่มีนักเรียนขาด'}
            </p>
          </div>
        </div>

      </div>

      {/* Unreported Dorms Alert Box if any */}
      {unreportedDormNames.length > 0 && (
        <div className="bg-amber-950/40 backdrop-blur-md border border-amber-500/30 rounded-2xl p-4 shadow-2xl">
          <h4 className="text-xs font-bold text-amber-300 flex items-center gap-1.5 mb-2">
            <XCircle className="w-4 h-4 text-amber-400" />
            <span>หอพักที่ยังไม่ได้ส่งรายงานในวันที่ {selectedDate} ({unreportedDormNames.length} หอพัก):</span>
          </h4>
          <div className="flex flex-wrap gap-2">
            {unreportedDormNames.map((dormName) => (
              <span
                key={dormName}
                className="px-2.5 py-1 bg-slate-900/80 border border-amber-500/30 rounded-lg text-xs font-bold text-amber-300 flex items-center gap-1"
              >
                <span>🏢</span>
                <span>หอพัก{dormName}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Breakdown Stat Badges (Dark Glass Grid) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 p-3.5 rounded-xl shadow-xs text-center backdrop-blur-md">
          <span className="text-[11px] font-bold block opacity-90">🙋 มารวม</span>
          <span className="text-2xl font-black">{stats.presentSum}</span>
        </div>
        <div className="bg-amber-500/10 border border-amber-500/30 text-amber-300 p-3.5 rounded-xl shadow-xs text-center backdrop-blur-md">
          <span className="text-[11px] font-bold block opacity-90">🤒 ลาป่วย</span>
          <span className="text-2xl font-black">{stats.sickSum}</span>
        </div>
        <div className="bg-sky-500/10 border border-sky-500/30 text-sky-300 p-3.5 rounded-xl shadow-xs text-center backdrop-blur-md">
          <span className="text-[11px] font-bold block opacity-90">🏠 กลับบ้าน</span>
          <span className="text-2xl font-black">{stats.homeSum}</span>
        </div>
        <div className="bg-purple-500/10 border border-purple-500/30 text-purple-300 p-3.5 rounded-xl shadow-xs text-center backdrop-blur-md">
          <span className="text-[11px] font-bold block opacity-90">💼 ทำกิจกรรม</span>
          <span className="text-2xl font-black">{stats.activitySum}</span>
        </div>
        <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 p-3.5 rounded-xl shadow-xs text-center col-span-2 sm:col-span-1 backdrop-blur-md">
          <span className="text-[11px] font-bold block opacity-90">❌ ขาด</span>
          <span className="text-2xl font-black">{stats.absentSum}</span>
        </div>
      </div>

      {/* Charts Grid (Dark Glass) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        
        {/* Pie Chart Glass Card */}
        <div className="bg-slate-900/60 backdrop-blur-2xl p-5 rounded-2xl shadow-2xl border border-white/10 flex flex-col h-80">
          <div className="flex items-center justify-between mb-3 border-b border-white/10 pb-2">
            <h3 className="text-xs font-bold text-slate-200 flex items-center gap-2">
              <span>📊 สัดส่วนภาพรวม (วันที่ {selectedDate})</span>
            </h3>
            <div className="w-2.5 h-2.5 bg-cyan-400 rounded-full animate-pulse"></div>
          </div>
          {pieData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-slate-400 text-xs">
              ไม่มีข้อมูลสรุปสำหรับวันที่เลือก
            </div>
          ) : (
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <RePieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(255,255,255,0.15)', borderRadius: '0.75rem', color: '#f8fafc' }}
                    formatter={(value) => [`${value} คน`, 'จำนวน']}
                  />
                </RePieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Line Chart Trend Glass Card */}
        <div className="bg-slate-900/60 backdrop-blur-2xl p-5 rounded-2xl shadow-2xl border border-white/10 flex flex-col h-80">
          <div className="flex items-center justify-between mb-3 border-b border-white/10 pb-2">
            <h3 className="text-xs font-bold text-slate-200 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-cyan-400" />
              <span>📈 แนวโน้มจำนวนนักเรียนมารวมและขาด (ย้อนหลัง 10 วัน)</span>
            </h3>
          </div>
          {lineChartData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-slate-400 text-xs">
              ไม่มีข้อมูลแนวโน้มย้อนหลัง
            </div>
          ) : (
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={lineChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(255,255,255,0.15)', borderRadius: '0.75rem', color: '#f8fafc' }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, color: '#cbd5e1' }} />
                  <Line type="monotone" dataKey="มารวม" stroke="#10b981" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="ขาด" stroke="#f43f5e" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

      </div>

      {/* Bar Chart per Dormitory Glass Card */}
      <div className="bg-slate-900/60 backdrop-blur-2xl p-5 rounded-2xl shadow-2xl border border-white/10">
        <h3 className="text-xs font-bold text-slate-200 mb-3 flex items-center gap-2 border-b border-white/10 pb-2">
          <span>📊 เปรียบเทียบสถิติการมารวมและขาดในแต่ละหอพัก (16 หอ)</span>
        </h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barChartData} margin={{ top: 15, right: 20, left: -10, bottom: 15 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(255,255,255,0.15)', borderRadius: '0.75rem', color: '#f8fafc' }}
              />
              <Legend wrapperStyle={{ fontSize: 11, color: '#cbd5e1' }} />
              <Bar dataKey="ยอดเต็ม" fill="#64748b" radius={[4, 4, 0, 0]} />
              <Bar dataKey="มารวม" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="ขาด" fill="#f43f5e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
};
