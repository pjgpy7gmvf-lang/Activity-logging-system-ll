import React, { useState, useEffect } from 'react';
import { SCHOOL_INFO } from '../constants';
import { SchoolConfig } from '../types';
import { Calendar, Clock, FileSpreadsheet, BarChart3, ClipboardList, PlusCircle, Building2, Settings, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  activeTab: 'form' | 'history' | 'dashboard' | 'report';
  setActiveTab: (tab: 'form' | 'history' | 'dashboard' | 'report') => void;
  schoolConfig?: SchoolConfig;
  onOpenAdminModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  schoolConfig,
  onOpenAdminModal,
}) => {
  const [time, setTime] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatThaiDate = (date: Date) => {
    const thaiMonths = [
      'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
      'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
    ];
    const thaiDays = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
    
    const dayName = thaiDays[date.getDay()];
    const day = date.getDate();
    const month = thaiMonths[date.getMonth()];
    const year = date.getFullYear() + 543;

    return `${day} ${month} ${year}`;
  };

  const formatTimeString = (date: Date) => {
    return date.toLocaleTimeString('th-TH', { hour12: false });
  };

  const schoolName = schoolConfig?.name || SCHOOL_INFO.name;
  const systemName = schoolConfig?.systemName || SCHOOL_INFO.systemName;
  const province = schoolConfig?.province || SCHOOL_INFO.province;
  const logoUrl = schoolConfig?.logoUrl;

  return (
    <header className="bg-slate-900/70 backdrop-blur-2xl text-white border-b border-white/10 shadow-2xl sticky top-0 z-40 no-print">
      {/* Top Banner & Info */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          
          {/* Logo & School Name */}
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-600/30 border border-cyan-400/30 flex items-center justify-center text-2xl shadow-[0_0_20px_rgba(6,182,212,0.15)] shrink-0 backdrop-blur-md overflow-hidden p-1">
              {logoUrl ? (
                <img src={logoUrl} alt="Logo" className="w-full h-full object-contain" />
              ) : (
                <span>🏫</span>
              )}
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 bg-cyan-500/10 text-cyan-300 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-0.5 border border-cyan-400/20">
                <Building2 className="w-3 h-3 text-cyan-400" />
                <span>{province}</span>
              </div>
              <h1 className="text-base sm:text-lg md:text-xl font-extrabold tracking-tight text-slate-100 leading-tight">
                {schoolName}
              </h1>
              <p className="text-xs text-slate-400 font-medium tracking-wide">
                {systemName}
              </p>
            </div>
          </div>

          {/* Right Top Bar: Clock & Admin Settings Button */}
          <div className="flex items-center gap-3 self-start md:self-center">
            {/* Date & Realtime Clock Box - Dark Glass Pill */}
            <div className="bg-slate-800/50 backdrop-blur-xl px-3.5 py-2 rounded-2xl border border-white/10 flex items-center gap-3.5 shadow-lg">
              <div className="flex items-center gap-2 text-slate-300 border-r border-white/10 pr-3.5">
                <Calendar className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="text-xs font-medium whitespace-nowrap" id="live-date">
                  {formatThaiDate(time)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0 animate-pulse" />
                <span className="text-sm sm:text-base font-bold text-amber-300 tabular-nums tracking-wider" id="live-clock">
                  {formatTimeString(time)} น.
                </span>
              </div>
            </div>

            {/* Admin Settings Button */}
            <button
              onClick={onOpenAdminModal}
              className="bg-slate-800/60 hover:bg-slate-700/80 text-cyan-300 hover:text-white px-3 py-2 rounded-2xl border border-white/10 transition-all flex items-center gap-1.5 text-xs font-bold shadow-lg hover:border-cyan-400/40 shrink-0"
              title="ตั้งค่าผู้ดูแลระบบ (Admin) รหัสผ่าน 0000"
            >
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <span className="hidden sm:inline">ตั้งค่า Admin</span>
            </button>
          </div>

        </div>
      </div>

      {/* Navigation Tabs - Glass Pill Navigation Bar */}
      <div className="bg-slate-950/60 backdrop-blur-md border-t border-white/5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-start overflow-x-auto scrollbar-none py-1.5 gap-2">
          
          <button
            id="nav-tab-form"
            onClick={() => setActiveTab('form')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all whitespace-nowrap ${
              activeTab === 'form'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-[0_0_20px_rgba(6,182,212,0.4)] border border-cyan-400/50 font-extrabold scale-[1.02]'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <PlusCircle className="w-4 h-4 text-cyan-300" />
            <span>📝 บันทึกข้อมูล</span>
          </button>

          <button
            id="nav-tab-report"
            onClick={() => setActiveTab('report')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all whitespace-nowrap ${
              activeTab === 'report'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-[0_0_20px_rgba(6,182,212,0.4)] border border-cyan-400/50 font-extrabold scale-[1.02]'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 text-cyan-300" />
            <span>📄 รายงาน</span>
          </button>

          <button
            id="nav-tab-history"
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all whitespace-nowrap ${
              activeTab === 'history'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-[0_0_20px_rgba(6,182,212,0.4)] border border-cyan-400/50 font-extrabold scale-[1.02]'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <ClipboardList className="w-4 h-4 text-cyan-300" />
            <span>📋 ดูข้อมูลย้อนหลัง/แก้ไข</span>
          </button>

          <button
            id="nav-tab-dashboard"
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all whitespace-nowrap ${
              activeTab === 'dashboard'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-[0_0_20px_rgba(6,182,212,0.4)] border border-cyan-400/50 font-extrabold scale-[1.02]'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <BarChart3 className="w-4 h-4 text-cyan-300" />
            <span>📊 แดชบอร์ดสถิติ</span>
          </button>

        </div>
      </div>
    </header>
  );
};
