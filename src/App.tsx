import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { FormSection } from './components/FormSection';
import { HistorySection } from './components/HistorySection';
import { DashboardSection } from './components/DashboardSection';
import { ReportSection } from './components/ReportSection';
import { AdminSettingsModal } from './components/AdminSettingsModal';
import { fetchRecords, testFirestoreConnection, seedSampleRecordsIfEmpty, fetchSchoolConfig } from './firebase';
import { AttendanceRecord, SchoolConfig } from './types';
import { SCHOOL_INFO } from './constants';
import { Loader2 } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'form' | 'history' | 'dashboard' | 'report'>('form');
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);
  const [schoolConfig, setSchoolConfig] = useState<SchoolConfig>({
    name: SCHOOL_INFO.name,
    subtitle: SCHOOL_INFO.subtitle,
    systemName: SCHOOL_INFO.systemName,
    province: SCHOOL_INFO.province,
    logoUrl: '',
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const isConnected = await testFirestoreConnection();
      setDbConnected(isConnected);
      await seedSampleRecordsIfEmpty();
      const data = await fetchRecords();
      setRecords(data);
      const config = await fetchSchoolConfig();
      if (config) {
        setSchoolConfig(config);
      }
    } catch (error) {
      console.error('Error loading attendance records:', error);
      setDbConnected(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col font-['Sarabun',sans-serif] relative overflow-x-hidden selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Subtle ambient neon glow background spheres */}
      <div className="fixed top-0 left-1/4 w-[500px] h-[500px] bg-cyan-600/10 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="fixed bottom-0 right-1/4 w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[140px] pointer-events-none -z-10" />
      <div className="fixed top-1/3 right-10 w-[350px] h-[350px] bg-purple-600/10 rounded-full blur-[100px] pointer-events-none -z-10" />

      {/* Header with Navigation */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        schoolConfig={schoolConfig}
        onOpenAdminModal={() => setIsAdminModalOpen(true)}
      />

      {/* Database Connection Status Banner - Dark Glass */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 w-full no-print">
        {dbConnected === true && (
          <div className="bg-slate-900/60 backdrop-blur-md border border-emerald-500/30 text-emerald-300 text-xs px-3.5 py-2 rounded-xl flex items-center justify-between shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            <div className="flex items-center gap-2 font-semibold">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span>สถานะฐานข้อมูล: เชื่อมต่อ Firebase Cloud Firestore เรียบร้อยแล้ว</span>
            </div>
            <span className="text-[10px] bg-emerald-500/20 font-bold px-2.5 py-0.5 rounded-full text-emerald-300 border border-emerald-500/30">
              ออนไลน์
            </span>
          </div>
        )}
        {dbConnected === false && (
          <div className="bg-slate-900/60 backdrop-blur-md border border-amber-500/30 text-amber-300 text-xs px-3.5 py-2 rounded-xl flex items-center justify-between shadow-[0_0_15px_rgba(245,158,11,0.1)]">
            <div className="flex items-center gap-2 font-semibold">
              <span className="w-2 h-2 rounded-full bg-amber-400"></span>
              <span>กำลังเชื่อมต่อฐานข้อมูล Firebase Firestore... หากโหลดช้าสามารถกดเชื่อมต่อใหม่ได้</span>
            </div>
            <button
              onClick={loadData}
              className="px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold rounded-lg text-xs transition backdrop-blur"
            >
              🔄 เชื่อมต่อใหม่
            </button>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <main className="flex-1 pb-12">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 space-y-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-full border-2 border-cyan-500/20 border-t-cyan-400 animate-spin" />
              <Loader2 className="w-8 h-8 text-cyan-400 animate-spin absolute top-4 left-4" />
            </div>
            <p className="text-base font-bold text-slate-200 tracking-wide">กำลังเชื่อมต่อและโหลดข้อมูลจาก Firestore…</p>
            <p className="text-xs text-slate-400">{schoolConfig.name}</p>
          </div>
        ) : (
          <>
            {activeTab === 'form' && (
              <FormSection onRecordSaved={loadData} />
            )}

            {activeTab === 'history' && (
              <HistorySection records={records} onRefreshNeeded={loadData} />
            )}

            {activeTab === 'dashboard' && (
              <DashboardSection records={records} />
            )}

            {activeTab === 'report' && (
              <ReportSection records={records} schoolConfig={schoolConfig} />
            )}
          </>
        )}
      </main>

      {/* Admin Settings Modal */}
      <AdminSettingsModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        onConfigUpdated={(newConfig) => setSchoolConfig(newConfig)}
      />

      {/* Footer - Glassmorphism */}
      <footer className="bg-slate-950/80 backdrop-blur-xl border-t border-white/10 text-slate-400 py-6 text-center text-xs no-print">
        <div className="max-w-7xl mx-auto px-4 space-y-1.5">
          <p className="font-bold text-slate-200 text-sm tracking-wide">
            🏫 {schoolConfig.name}
          </p>
          <p className="text-cyan-400 font-semibold">
            {schoolConfig.systemName}
          </p>
          <p className="text-slate-500 pt-0.5 text-[11px]">
            ฐานข้อมูล Firebase Cloud Firestore • พัฒนาเพื่อการบริหารจัดการนักเรียนประจำ
          </p>
        </div>
      </footer>
    </div>
  );
}
