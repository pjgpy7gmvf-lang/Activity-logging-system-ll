import React, { useState, useMemo, useRef, useEffect } from 'react';
import Swal from 'sweetalert2';
import * as XLSX from 'xlsx';
import { AttendanceRecord, FilterState, SchoolConfig } from '../types';
import { deleteRecord, fetchSchoolConfig } from '../firebase';
import { ACTIVITY_TYPES, DORMITORIES, SCHOOL_INFO, formatThaiDateString } from '../constants';
import { FormSection } from './FormSection';
import { CustomDatePicker } from './CustomDatePicker';
import { generatePdfFromElement } from '../utils/pdfExport';
import {
  Search,
  Filter,
  FileSpreadsheet,
  FileText,
  FileCode,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
  Users,
  AlertCircle,
  Building,
  Calendar,
  Clock,
  UserCheck,
  Building2,
  ListFilter,
  Loader2,
} from 'lucide-react';

interface HistorySectionProps {
  records: AttendanceRecord[];
  onRefreshNeeded: () => void;
  schoolConfig?: SchoolConfig;
}

export const HistorySection: React.FC<HistorySectionProps> = ({ records, onRefreshNeeded, schoolConfig: propConfig }) => {
  const historyPaperRef = useRef<HTMLDivElement>(null);
  const [isExportingPDF, setIsExportingPDF] = useState<boolean>(false);

  const [config, setConfig] = useState<SchoolConfig>(propConfig || {
    name: SCHOOL_INFO.name,
    subtitle: SCHOOL_INFO.subtitle,
    systemName: SCHOOL_INFO.systemName,
    province: SCHOOL_INFO.province,
    logoUrl: '',
  });

  useEffect(() => {
    if (propConfig) {
      setConfig(propConfig);
    } else {
      fetchSchoolConfig().then((fetched) => {
        if (fetched) setConfig(fetched);
      });
    }
  }, [propConfig]);
  const [filters, setFilters] = useState<FilterState>({
    startDate: '',
    endDate: '',
    activityType: 'all',
    dormName: 'all',
    searchQuery: '',
  });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);

  // Filter logic
  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      // Date range filter
      if (filters.startDate && rec.date < filters.startDate) return false;
      if (filters.endDate && rec.date > filters.endDate) return false;

      // Activity Type filter
      if (filters.activityType !== 'all' && rec.activityType !== filters.activityType) return false;

      // Dormitory filter
      if (filters.dormName !== 'all' && rec.dormName !== filters.dormName) return false;

      // Search Query filter (search by dorm, absent names, recorder)
      if (filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase();
        const dormMatch = rec.dormName.toLowerCase().includes(query);
        const absentMatch = (rec.absentStudentNames || '').toLowerCase().includes(query);
        const recorderMatch = (rec.recordedBy || '').toLowerCase().includes(query);
        if (!dormMatch && !absentMatch && !recorderMatch) return false;
      }

      return true;
    });
  }, [records, filters]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredRecords.length / itemsPerPage) || 1;
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredRecords.slice(start, start + itemsPerPage);
  }, [filteredRecords, currentPage]);

  const getActivityLabel = (key: string) => {
    const act = ACTIVITY_TYPES.find((a) => a.key === key);
    return act ? `${act.emoji} ${act.label}` : key;
  };

  const getDormEmoji = (name: string) => {
    const dorm = DORMITORIES.find((d) => d.name === name);
    return dorm ? dorm.emoji : '🏢';
  };

  const handleResetFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      activityType: 'all',
      dormName: 'all',
      searchQuery: '',
    });
    setCurrentPage(1);
  };

  // Delete Action
  const handleDelete = async (record: AttendanceRecord) => {
    if (!record.id) return;

    const confirmResult = await Swal.fire({
      title: '⚠️ ยืนยันการลบข้อมูลนี้?',
      html: `คุณต้องการลบข้อมูลการเข้าร่วมกิจกรรมของ <strong>หอพัก${record.dormName}</strong> วันที่ <strong>${record.date}</strong> หรือไม่?<br/><span class="text-xs text-rose-600">การกระทำนี้ไม่สามารถยกเลิกได้</span>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'ใช่, ลบข้อมูล',
      cancelButtonText: 'ยกเลิก',
    });

    if (confirmResult.isConfirmed) {
      try {
        Swal.fire({
          title: 'กำลังลบข้อมูล…',
          allowOutsideClick: false,
          didOpen: () => Swal.showLoading(),
        });

        await deleteRecord(record.id);

        Swal.fire({
          icon: 'success',
          title: 'ลบข้อมูลเรียบร้อยแล้ว',
          timer: 1500,
          showConfirmButton: false,
        });

        onRefreshNeeded();
      } catch (error) {
        console.error(error);
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาดในการลบ',
          text: 'ไม่สามารถลบข้อมูลได้ กรุณาลองใหม่อีกครั้ง',
          confirmButtonColor: '#1e3a8a',
        });
      }
    }
  };

  // Export Excel
  const handleExportExcel = () => {
    if (filteredRecords.length === 0) {
      Swal.fire({ icon: 'info', title: 'ไม่มีข้อมูลสำหรับส่งออก', text: 'กรุณาปรับตัวกรองค้นหา' });
      return;
    }

    const exportData = filteredRecords.map((r, idx) => ({
      'ลำดับ': idx + 1,
      'วันที่': r.date,
      'เวลา': r.time || '-',
      'ประเภทกิจกรรม': getActivityLabel(r.activityType),
      'ชื่อหอพัก': `หอพัก${r.dormName}`,
      'ยอดเต็ม': r.totalCount,
      'มารวม': r.presentCount,
      'ลาป่วย': r.sickCount,
      'กลับบ้าน': r.homeCount,
      'ถาด': r.trayCount,
      'ทำกิจกรรม': r.activityCount,
      'ขาด': r.absentCount,
      'รายชื่อนักเรียนที่ขาด': r.absentStudentNames || '-',
      'ผู้บันทึก': r.recordedBy,
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'รายงานการเข้าร่วมกิจกรรม');

    XLSX.writeFile(workbook, `รายงานการเข้าร่วมกิจกรรม_หอพัก_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  // Export CSV
  const handleExportCSV = () => {
    if (filteredRecords.length === 0) {
      Swal.fire({ icon: 'info', title: 'ไม่มีข้อมูลสำหรับส่งออก' });
      return;
    }

    const headers = [
      'ลำดับ,วันที่,เวลา,ประเภทกิจกรรม,หอพัก,ยอดเต็ม,มารวม,ลาป่วย,กลับบ้าน,ถาด,ทำกิจกรรม,ขาด,รายชื่อนักเรียนขาด,ผู้บันทึก'
    ];

    const rows = filteredRecords.map((r, idx) => [
      idx + 1,
      `"${r.date}"`,
      `"${r.time || ''}"`,
      `"${getActivityLabel(r.activityType)}"`,
      `"หอพัก${r.dormName}"`,
      r.totalCount,
      r.presentCount,
      r.sickCount,
      r.homeCount,
      r.trayCount,
      r.activityCount,
      r.absentCount,
      `"${(r.absentStudentNames || '').replace(/"/g, '""')}"`,
      `"${r.recordedBy}"`,
    ].join(','));

    const csvContent = '\uFEFF' + [headers, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `รายงานกิจกรรม_นักเรียนประจำ_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export High-Quality PDF with html2canvas (Flawless Thai typography)
  const handleExportPDF = async () => {
    if (filteredRecords.length === 0) {
      Swal.fire({ icon: 'info', title: 'ไม่มีข้อมูลสำหรับส่งออก' });
      return;
    }

    if (!historyPaperRef.current) return;
    setIsExportingPDF(true);

    Swal.fire({
      title: 'กำลังสร้างเอกสาร PDF...',
      text: 'กรุณารอสักครู่ ระบบกำลังจัดรูปแบบรายงานภาษาไทยพร้อมตราโรงเรียน',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const filename = `รายงานประวัติการเข้าร่วมกิจกรรม_${config.name || SCHOOL_INFO.name}_${todayStr}.pdf`;

      await generatePdfFromElement({
        element: historyPaperRef.current,
        filename,
        orientation: 'landscape',
      });

      Swal.fire({
        icon: 'success',
        title: 'ส่งออก PDF สำเร็จแล้ว',
        text: 'ดาวน์โหลดรายงาน PDF เรียบร้อยแล้ว',
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error('History PDF Export Error:', error);
      Swal.fire({
        icon: 'error',
        title: 'ส่งออก PDF ไม่สำเร็จ',
        text: 'เกิดข้อผิดพลาดขณะสร้างไฟล์ PDF กรุณาลองใหม่อีกครั้ง',
      });
    } finally {
      setIsExportingPDF(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto my-6 px-4 sm:px-6 space-y-6">
      
      {/* Edit Record Modal Modal */}
      {editingRecord && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative w-full max-w-4xl bg-slate-900 rounded-3xl border border-white/15 shadow-2xl overflow-hidden my-8 animate-in zoom-in-95">
            <button
              onClick={() => setEditingRecord(null)}
              className="absolute top-4 right-4 z-10 p-2 bg-white/10 hover:bg-white/20 text-slate-300 rounded-full transition border border-white/10"
            >
              <X className="w-5 h-5" />
            </button>
            <FormSection
              isEditing={true}
              initialData={{
                id: editingRecord.id,
                date: editingRecord.date,
                time: editingRecord.time || '08:00',
                activityType: editingRecord.activityType,
                dormName: editingRecord.dormName,
                totalCount: editingRecord.totalCount,
                presentCount: editingRecord.presentCount,
                sickCount: editingRecord.sickCount,
                homeCount: editingRecord.homeCount,
                trayCount: editingRecord.trayCount,
                activityCount: editingRecord.activityCount,
                absentCount: editingRecord.absentCount,
                absentStudentNames: editingRecord.absentStudentNames || '',
                recordedBy: editingRecord.recordedBy || 'เวรประจำวัน',
                batchNumber: editingRecord.batchNumber || 1,
              }}
              onCancelEdit={() => setEditingRecord(null)}
              onRecordSaved={() => {
                setEditingRecord(null);
                onRefreshNeeded();
              }}
            />
          </div>
        </div>
      )}

      {/* Header Banner - Glass Style */}
      <div className="bg-slate-900/60 backdrop-blur-2xl rounded-2xl p-5 sm:p-6 text-white shadow-2xl border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-cyan-500/10 text-cyan-300 px-3 py-0.5 rounded-full text-xs font-bold mb-1 border border-cyan-400/30">
            <ListFilter className="w-3.5 h-3.5 text-cyan-400" />
            <span>ประวัติข้อมูลย้อนหลัง</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-100">
            📋 ตรวจสอบและค้นหาข้อมูลการเข้าร่วมกิจกรรม
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            ค้นหา ย้อนหลัง แก้ไขข้อมูล ลบข้อมูล และส่งออกรายงานในรูปแบบ Excel / PDF / CSV
          </p>
        </div>

        {/* Quick Refresh Button */}
        <button
          onClick={onRefreshNeeded}
          className="self-start md:self-center flex items-center gap-2 px-3.5 py-2 bg-white/5 hover:bg-white/10 text-slate-200 rounded-xl text-xs font-bold border border-white/10 transition backdrop-blur shadow-xs"
        >
          <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
          <span>ดึงข้อมูลล่าสุด</span>
        </button>
      </div>

      {/* Filter & Search Bar - Glass Card */}
      <div className="bg-slate-900/60 backdrop-blur-2xl p-5 rounded-2xl shadow-2xl border border-white/10 space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="text-xs font-bold text-slate-200 flex items-center gap-2">
            <Filter className="w-4 h-4 text-cyan-400" />
            <span>ตัวกรองข้อมูลและการค้นหา</span>
          </h3>
          <button
            onClick={handleResetFilters}
            className="text-xs text-rose-400 hover:text-rose-300 font-bold hover:underline"
          >
            ล้างตัวกรองทั้งหมด
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          
          {/* Date Start Glass Input */}
          <div className="bg-slate-800/40 p-2.5 rounded-xl border border-white/10 relative z-30">
            <CustomDatePicker
              label="ตั้งแต่วันที่ 📅"
              value={filters.startDate}
              onChange={(dateStr) => setFilters((prev) => ({ ...prev, startDate: dateStr }))}
            />
          </div>

          {/* Date End Glass Input */}
          <div className="bg-slate-800/40 p-2.5 rounded-xl border border-white/10 relative z-20">
            <CustomDatePicker
              label="ถึงวันที่ 📅"
              value={filters.endDate}
              onChange={(dateStr) => setFilters((prev) => ({ ...prev, endDate: dateStr }))}
            />
          </div>

          {/* Activity Type Glass Input */}
          <div className="bg-slate-800/40 p-2.5 rounded-xl border border-white/10">
            <label className="block text-[10px] font-bold text-slate-400 mb-1">ประเภทกิจกรรม</label>
            <select
              value={filters.activityType}
              onChange={(e) => setFilters((prev) => ({ ...prev, activityType: e.target.value }))}
              className="w-full bg-slate-900/80 border border-white/10 rounded-lg p-1.5 text-xs font-bold text-slate-100 outline-none focus:border-cyan-400"
            >
              <option value="all" className="bg-slate-900 text-slate-100">-- ทุกประเภทกิจกรรม --</option>
              {ACTIVITY_TYPES.map((a) => (
                <option key={a.key} value={a.key} className="bg-slate-900 text-slate-100">
                  {a.emoji} {a.label}
                </option>
              ))}
            </select>
          </div>

          {/* Dormitory Glass Input */}
          <div className="bg-slate-800/40 p-2.5 rounded-xl border border-white/10">
            <label className="block text-[10px] font-bold text-slate-400 mb-1">หอพัก</label>
            <select
              value={filters.dormName}
              onChange={(e) => setFilters((prev) => ({ ...prev, dormName: e.target.value }))}
              className="w-full bg-slate-900/80 border border-white/10 rounded-lg p-1.5 text-xs font-bold text-slate-100 outline-none focus:border-cyan-400"
            >
              <option value="all" className="bg-slate-900 text-slate-100">-- ทุกหอพัก (16 หอ) --</option>
              {DORMITORIES.map((d) => (
                <option key={d.id} value={d.name} className="bg-slate-900 text-slate-100">
                  {d.emoji} หอพัก{d.name}
                </option>
              ))}
            </select>
          </div>

          {/* Search Input Glass */}
          <div className="bg-slate-800/40 p-2.5 rounded-xl border border-white/10">
            <label className="block text-[10px] font-bold text-slate-400 mb-1">ค้นหาคำสำคัญ</label>
            <div className="relative">
              <input
                type="text"
                value={filters.searchQuery}
                onChange={(e) => setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))}
                placeholder="ชื่อนักเรียน, หอพัก..."
                className="w-full pl-7 pr-2 py-1.5 bg-slate-900/80 border border-white/10 rounded-lg text-xs font-bold text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-400"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2.5" />
            </div>
          </div>

        </div>

        {/* Action Export Row (Glass Pills) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
          <div className="text-xs font-semibold text-slate-300">
            พบข้อมูลทั้งหมด <span className="text-cyan-300 font-extrabold text-sm">{filteredRecords.length}</span> รายการ
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportExcel}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/80 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition border border-emerald-400/30"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Excel</span>
            </button>

            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600/80 hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition border border-blue-400/30"
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>

            <button
              onClick={handleExportPDF}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600/80 hover:bg-rose-600 text-white rounded-xl text-xs font-bold transition border border-rose-400/30"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Table Glass Container */}
      <div className="bg-slate-900/60 backdrop-blur-2xl rounded-2xl shadow-2xl border border-white/10 overflow-hidden">
        {paginatedRecords.length === 0 ? (
          <div className="p-10 text-center text-slate-400 space-y-2">
            <AlertCircle className="w-10 h-10 text-amber-400 mx-auto" />
            <h4 className="text-base font-bold text-slate-200">ไม่พบข้อมูลการบันทึก</h4>
            <p className="text-xs text-slate-400">
              ไม่พบรายการที่ตรงกับเงื่อนไขการค้นหา หรือยังไม่มีข้อมูลในระบบ
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950/80 text-cyan-300 text-xs font-bold uppercase tracking-wider border-b border-white/10">
                  <th className="py-3 px-4">วันที่ / เวลา</th>
                  <th className="py-3 px-4">หอพัก</th>
                  <th className="py-3 px-4 text-center">ชุดที่</th>
                  <th className="py-3 px-4">กิจกรรม</th>
                  <th className="py-3 px-4 text-center">ยอดเต็ม</th>
                  <th className="py-3 px-4 text-center">มารวม</th>
                  <th className="py-3 px-4 text-center">ป่วย</th>
                  <th className="py-3 px-4 text-center">กลับบ้าน</th>
                  <th className="py-3 px-4 text-center">ถาด</th>
                  <th className="py-3 px-4 text-center">ทำกิจกรรม</th>
                  <th className="py-3 px-4 text-center">ขาด</th>
                  <th className="py-3 px-4">ผู้รายงาน</th>
                  <th className="py-3 px-4 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs sm:text-sm font-medium">
                {paginatedRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-cyan-500/10 transition">
                    
                    {/* Date / Time */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-bold text-slate-100">{formatThaiDateString(rec.date)}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{rec.time || '08:00'} น.</div>
                    </td>

                    {/* Dormitory */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-extrabold text-cyan-300 flex items-center gap-1.5">
                        <span>{getDormEmoji(rec.dormName)}</span>
                        <span>หอพัก{rec.dormName}</span>
                      </div>
                    </td>

                    {/* Batch Number */}
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span className="bg-cyan-500/10 text-cyan-300 border border-cyan-400/30 px-2 py-0.5 rounded-md font-bold text-xs">
                        ชุดที่ {rec.batchNumber || 1}
                      </span>
                    </td>

                    {/* Activity */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="text-slate-200 font-bold">
                        {getActivityLabel(rec.activityType)}
                      </div>
                    </td>

                    {/* Counts */}
                    <td className="py-3 px-4 text-center font-bold text-slate-200">{rec.totalCount}</td>
                    
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold rounded-md text-xs">
                        {rec.presentCount}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span className={rec.sickCount > 0 ? 'px-2 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold rounded-md text-xs' : 'text-slate-500'}>
                        {rec.sickCount}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span className={rec.homeCount > 0 ? 'px-2 py-0.5 bg-sky-500/20 text-sky-300 border border-sky-500/30 font-bold rounded-md text-xs' : 'text-slate-500'}>
                        {rec.homeCount}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center text-slate-300 font-bold">{rec.trayCount ?? 0}</td>

                    <td className="py-3 px-4 text-center">
                      <span className={rec.activityCount > 0 ? 'px-2 py-0.5 bg-purple-500/20 text-purple-300 border border-purple-500/30 font-bold rounded-md text-xs' : 'text-slate-500'}>
                        {rec.activityCount}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span className={rec.absentCount > 0 ? 'px-2 py-0.5 bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold rounded-md text-xs' : 'text-slate-500'}>
                        {rec.absentCount}
                      </span>
                      {rec.absentCount > 0 && rec.absentStudentNames && (
                        <div className="text-[10px] text-rose-400 mt-0.5 max-w-xs truncate" title={rec.absentStudentNames}>
                          ({rec.absentStudentNames})
                        </div>
                      )}
                    </td>

                    {/* Recorded By */}
                    <td className="py-3 px-4 whitespace-nowrap text-xs font-medium text-slate-400">
                      {rec.recordedBy}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => setEditingRecord(rec)}
                          className="p-1 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 rounded-lg transition"
                          title="แก้ไขข้อมูล"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(rec)}
                          className="p-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-400/30 rounded-lg transition"
                          title="ลบข้อมูล"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="p-3 bg-slate-950/60 border-t border-white/10 flex items-center justify-between">
            <div className="text-xs text-slate-400 font-medium">
              หน้า <span className="font-bold text-slate-100">{currentPage}</span> จากทั้งหมด <span className="font-bold text-slate-100">{totalPages}</span> หน้า
            </div>

            <div className="flex items-center gap-1.5">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                className="p-1.5 rounded-lg bg-slate-800 border border-white/10 text-slate-200 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-700 transition"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                className="p-1.5 rounded-lg bg-slate-800 border border-white/10 text-slate-200 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-700 transition"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Hidden/Printable Container for High-Quality Landscape PDF Export */}
      <div className="fixed left-[-9999px] top-0 pointer-events-none w-[1100px]">
        <div
          ref={historyPaperRef}
          className="bg-white text-slate-900 p-8 font-['Sarabun',sans-serif] space-y-4"
        >
          {/* Official Header with School Logo */}
          <div className="text-center space-y-1 pb-4 border-b-2 border-slate-900">
            <div className="flex justify-center mb-2">
              {config.logoUrl ? (
                <img src={config.logoUrl} alt="โลโก้โรงเรียน" className="h-16 max-w-[100px] object-contain mx-auto" />
              ) : (
                <div className="w-14 h-14 rounded-full bg-slate-900 text-amber-400 flex items-center justify-center text-2xl font-black shadow border border-slate-800">
                  🏫
                </div>
              )}
            </div>
            <h1 className="text-xl font-black text-slate-900">{config.name || SCHOOL_INFO.name}</h1>
            <p className="text-xs font-bold text-slate-700">{config.subtitle || SCHOOL_INFO.subtitle}</p>
            <p className="text-sm font-extrabold text-slate-900 pt-1">
              📘 รายงานประวัติการบันทึกข้อมูลการเข้าร่วมกิจกรรมของนักเรียนประจำ
            </p>
            <p className="text-xs font-semibold text-slate-600">
              วันที่พิมพ์รายงาน: {new Date().toLocaleDateString('th-TH')} • รวมทั้งหมด {filteredRecords.length} รายการ
            </p>
          </div>

          {/* Table */}
          <table className="w-full text-center border-collapse border-2 border-slate-900 text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-900 font-extrabold border-b-2 border-slate-900">
                <th className="p-1.5 border border-slate-400 w-8">ที่</th>
                <th className="p-1.5 border border-slate-400 w-20">วันที่</th>
                <th className="p-1.5 border border-slate-400 w-28">กิจกรรม</th>
                <th className="p-1.5 border border-slate-400 text-left">หอพัก</th>
                <th className="p-1.5 border border-slate-400 w-12">เต็ม</th>
                <th className="p-1.5 border border-slate-400 w-12">มารวม</th>
                <th className="p-1.5 border border-slate-400 w-10">ป่วย</th>
                <th className="p-1.5 border border-slate-400 w-10">บ้าน</th>
                <th className="p-1.5 border border-slate-400 w-12">กิจกรรม</th>
                <th className="p-1.5 border border-slate-400 w-10">ขาด</th>
                <th className="p-1.5 border border-slate-400 text-left">รายชื่อนักเรียนขาด</th>
                <th className="p-1.5 border border-slate-400 text-left w-24">ผู้บันทึก</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((r, idx) => (
                <tr key={r.id || idx} className="border border-slate-300 even:bg-slate-50">
                  <td className="p-1.5 border border-slate-300 font-medium">{idx + 1}</td>
                  <td className="p-1.5 border border-slate-300 font-bold">{r.date}</td>
                  <td className="p-1.5 border border-slate-300 font-semibold">{getActivityLabel(r.activityType)}</td>
                  <td className="p-1.5 border border-slate-300 text-left font-bold">หอพัก{r.dormName}</td>
                  <td className="p-1.5 border border-slate-300 font-bold">{r.totalCount}</td>
                  <td className="p-1.5 border border-slate-300 font-bold text-emerald-800">{r.presentCount}</td>
                  <td className="p-1.5 border border-slate-300 font-bold text-amber-800">{r.sickCount}</td>
                  <td className="p-1.5 border border-slate-300 font-bold text-sky-800">{r.homeCount}</td>
                  <td className="p-1.5 border border-slate-300 font-bold text-purple-800">{r.activityCount}</td>
                  <td className="p-1.5 border border-slate-300 font-bold text-rose-800">{r.absentCount}</td>
                  <td className="p-1.5 border border-slate-300 text-left text-[10px] text-slate-800">{r.absentStudentNames || '-'}</td>
                  <td className="p-1.5 border border-slate-300 text-left text-[10px] text-slate-700">{r.recordedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Signatures */}
          <div className="pt-6 grid grid-cols-2 gap-8 text-center text-xs font-bold text-slate-900">
            <div className="space-y-8">
              <p>ลงชื่อ..........................................................ผู้รายงาน</p>
              <p>(..........................................................)</p>
            </div>
            <div className="space-y-8">
              <p>ลงชื่อ..........................................................ผู้ตรวจสอบ</p>
              <p>(..........................................................)</p>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};
