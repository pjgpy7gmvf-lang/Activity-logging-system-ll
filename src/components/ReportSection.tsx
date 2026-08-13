import React, { useState, useMemo, useEffect, useRef } from 'react';
import Swal from 'sweetalert2';
import { AttendanceRecord, SchoolConfig } from '../types';
import { DORMITORIES, ACTIVITY_TYPES, SCHOOL_INFO, formatThaiDateString } from '../constants';
import { fetchSchoolConfig } from '../firebase';
import { CustomDatePicker } from './CustomDatePicker';
import { generatePdfFromElement, generateImageFromElement } from '../utils/pdfExport';
import { Printer, Download, Calendar, Filter, Building2, CheckCircle2, Loader2, Camera, Smartphone, Image } from 'lucide-react';

interface ReportSectionProps {
  records: AttendanceRecord[];
  schoolConfig?: SchoolConfig;
}

export const ReportSection: React.FC<ReportSectionProps> = ({ records, schoolConfig: propConfig }) => {
  const paperRef = useRef<HTMLDivElement>(null);
  const [isExportingPDF, setIsExportingPDF] = useState<boolean>(false);
  const [isExportingImage, setIsExportingImage] = useState<boolean>(false);
  const [isScreenshotFit, setIsScreenshotFit] = useState<boolean>(true);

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

  const getTodayString = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [reportDate, setReportDate] = useState<string>(getTodayString());
  const [selectedActivity, setSelectedActivity] = useState<string>('breakfast');

  const activityObj = ACTIVITY_TYPES.find((a) => a.key === selectedActivity);

  // Filter records matching selected date & activity
  const filteredRecords = useMemo(() => {
    return records.filter((r) => r.date === reportDate && r.activityType === selectedActivity);
  }, [records, reportDate, selectedActivity]);

  // Aggregate summary table across all 16 dormitories
  const dormSummaryList = useMemo(() => {
    return DORMITORIES.map((dorm) => {
      const rec = filteredRecords.find((r) => r.dormName === dorm.name);
      return {
        dormName: dorm.name,
        emoji: dorm.emoji,
        total: rec ? rec.totalCount : 0,
        present: rec ? rec.presentCount : 0,
        sick: rec ? rec.sickCount : 0,
        home: rec ? rec.homeCount : 0,
        activity: rec ? rec.activityCount : 0,
        absent: rec ? rec.absentCount : 0,
        tray: rec ? rec.trayCount : 0,
        absentStudentNames: rec ? rec.absentStudentNames : '',
        recordedBy: rec ? rec.recordedBy : 'ยังไม่ส่ง',
        isSubmitted: Boolean(rec),
      };
    });
  }, [filteredRecords]);

  // Grand totals
  const grandTotal = useMemo(() => {
    return dormSummaryList.reduce(
      (acc, curr) => ({
        total: acc.total + curr.total,
        present: acc.present + curr.present,
        sick: acc.sick + curr.sick,
        home: acc.home + curr.home,
        activity: acc.activity + curr.activity,
        absent: acc.absent + curr.absent,
        tray: acc.tray + curr.tray,
      }),
      { total: 0, present: 0, sick: 0, home: 0, activity: 0, absent: 0, tray: 0 }
    );
  }, [dormSummaryList]);

  // Unique reporters & batch numbers from submitted records
  const reporterInfo = useMemo(() => {
    if (filteredRecords.length === 0) {
      return {
        reportersText: '',
        batchText: '',
        combinedText: 'ยังไม่มีผู้ส่งข้อมูล',
        hasRecords: false,
      };
    }

    const uniqueReporters = Array.from(
      new Set(filteredRecords.map((r) => r.recordedBy?.trim()).filter(Boolean))
    );

    const uniqueBatches = Array.from(
      new Set(
        filteredRecords
          .map((r) => r.batchNumber)
          .filter((b) => b !== undefined && b !== null && !isNaN(Number(b)))
      )
    ).sort((a, b) => Number(a) - Number(b));

    const reportersText = uniqueReporters.join(', ');
    const batchText = uniqueBatches.map((b) => `ชุดที่ ${b}`).join(', ');

    const batchGroups = uniqueBatches.map((b) => {
      const recs = filteredRecords.filter((r) => r.batchNumber === b);
      const reps = Array.from(
        new Set(recs.map((r) => r.recordedBy?.trim()).filter(Boolean))
      ).join(', ');
      return reps ? `ชุดที่ ${b} (${reps})` : `ชุดที่ ${b}`;
    });

    return {
      reportersText,
      batchText,
      combinedText: batchGroups.join(' | ') || reportersText || 'ไม่ระบุผู้รายงาน',
      hasRecords: true,
    };
  }, [filteredRecords]);

  // Handle Browser Direct Print
  const handlePrint = () => {
    window.print();
  };

  // Handle High-Quality PDF Export with html2canvas (Flawless Thai typography)
  const handleExportPDF = async () => {
    if (!paperRef.current) return;
    setIsExportingPDF(true);

    Swal.fire({
      title: 'กำลังสร้างเอกสาร PDF...',
      text: 'กรุณารอสักครู่ ระบบกำลังจัดรูปแบบหน้ากระดาษภาษาไทย',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    try {
      const thaiDate = formatThaiDateString(reportDate).replace(/\s+/g, '_');
      const filename = `รายงาน_A4_${config.name || SCHOOL_INFO.name}_${thaiDate}.pdf`;

      await generatePdfFromElement({
        element: paperRef.current,
        filename,
        orientation: 'portrait',
      });

      Swal.fire({
        icon: 'success',
        title: 'ส่งออก PDF สำเร็จแล้ว',
        text: 'ดาวน์โหลดไฟล์รายงาน PDF เรียบร้อยแล้ว',
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error('PDF Export Error:', error);
      Swal.fire({
        icon: 'error',
        title: 'ส่งออก PDF ไม่สำเร็จ',
        text: 'เกิดข้อผิดพลาดขณะสร้างไฟล์ PDF กรุณาลองใหม่อีกครั้ง',
      });
    } finally {
      setIsExportingPDF(false);
    }
  };

  // Handle Image Export for LINE sharing / Screenshots
  const handleExportImage = async () => {
    if (!paperRef.current) return;
    setIsExportingImage(true);

    Swal.fire({
      title: 'กำลังสร้างรูปภาพรายงาน...',
      text: 'กรุณารอสักครู่ ระบบกำลังจัดรูปแบบรูปภาพคมชัดสูง',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    try {
      const thaiDate = formatThaiDateString(reportDate).replace(/\s+/g, '_');
      const filename = `รายงานสรุป_${config.name || SCHOOL_INFO.name}_${thaiDate}.png`;

      await generateImageFromElement({
        element: paperRef.current,
        filename,
      });

      Swal.fire({
        icon: 'success',
        title: 'ส่งออกรูปภาพสำเร็จแล้ว',
        text: 'ดาวน์โหลดรูปภาพรายงานเรียบร้อยแล้ว',
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error('Image Export Error:', error);
      Swal.fire({
        icon: 'error',
        title: 'บันทึกรูปภาพไม่สำเร็จ',
        text: 'เกิดข้อผิดพลาดขณะสร้างรูปภาพ กรุณาลองใหม่อีกครั้ง',
      });
    } finally {
      setIsExportingImage(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto my-4 sm:my-6 px-2 sm:px-6 space-y-4 sm:space-y-6">
      
      {/* Top Filter & Print Controller - Glass Bar */}
      <div className="bg-slate-900/60 backdrop-blur-2xl p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-2xl border border-white/10 no-print space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          <div className="flex flex-wrap items-end gap-3 sm:gap-4">
            <div className="w-full sm:w-60 relative z-30">
              <CustomDatePicker
                label="เลือกวันที่รายงาน 📅"
                value={reportDate}
                onChange={setReportDate}
              />
            </div>

            <div className="w-full sm:w-auto">
              <label className="block text-xs font-bold text-slate-300 mb-1">ประเภทกิจกรรม</label>
              <select
                value={selectedActivity}
                onChange={(e) => setSelectedActivity(e.target.value)}
                className="w-full sm:w-auto px-3 py-2 bg-slate-950/80 border border-white/10 rounded-xl text-xs font-bold text-slate-100 focus:border-cyan-400 outline-none"
              >
                {ACTIVITY_TYPES.map((a) => (
                  <option key={a.key} value={a.key} className="bg-slate-900 text-slate-100">
                    {a.emoji} {a.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Screenshot Mode Toggle */}
            <button
              onClick={() => setIsScreenshotFit(!isScreenshotFit)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition border ${
                isScreenshotFit
                  ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                  : 'bg-slate-800 text-slate-300 border-white/10 hover:bg-slate-700'
              }`}
              title="ปรับขนาดหน้ากระดาษให้พอดีกับหน้าจอมือถือ เหมาะสำหรับแคปหน้าจอ"
            >
              <Smartphone className="w-4 h-4 text-amber-400" />
              <span>{isScreenshotFit ? '📱 โหมดแคปจอมือถือ (เปิดอยู่)' : '📱 ปรับขนาดแคปจอมือถือ'}</span>
            </button>
          </div>

        </div>

        {isScreenshotFit && (
          <div className="text-[11px] font-semibold text-amber-300/90 bg-amber-950/40 px-3 py-1.5 rounded-lg border border-amber-500/20 flex items-center gap-2">
            <span>💡</span>
            <span>รายงานนี้ถูกปรับขนาดให้พอดีกับหน้าจอมือถือและแทบเลตแล้ว คุณสามารถกดแคปจอมือถือได้ทันที</span>
          </div>
        )}
      </div>

      {/* Printable / Screenshot Paper Container - Clean White Page Layout */}
      <div
        ref={paperRef}
        className={`bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 print:shadow-none print:border-none print:p-0 print:m-0 font-['Sarabun',sans-serif] ${
          isScreenshotFit
            ? 'p-2 sm:p-4 md:p-8 space-y-2.5 sm:space-y-4 max-w-full overflow-hidden'
            : 'p-4 sm:p-8 md:p-12 space-y-4 sm:space-y-6'
        }`}
      >
        
        {/* Official Header with Attached School Logo */}
        <div className="text-center space-y-0.5 pb-2 border-b-2 border-slate-900">
          <div className="flex justify-center mb-0.5">
            {config.logoUrl ? (
              <img
                src={config.logoUrl}
                alt="โลโก้โรงเรียน"
                className="h-8 sm:h-12 md:h-16 max-w-[60px] sm:max-w-[100px] object-contain mx-auto"
              />
            ) : (
              <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-full bg-slate-900 text-amber-400 flex items-center justify-center text-lg sm:text-xl font-black shadow border border-slate-800">
                🏫
              </div>
            )}
          </div>

          <h1 className="text-xs sm:text-base md:text-lg font-black text-slate-900 tracking-tight leading-tight">
            {config.name || SCHOOL_INFO.name}
          </h1>
          {config.subtitle && config.subtitle.trim() !== '' && config.subtitle !== 'สังกัดสำนักบริหารงานการศึกษาพิเศษ สำนักงานคณะกรรมการการศึกษาขั้นพื้นฐาน' && (
            <p className="text-[10px] sm:text-xs md:text-sm font-bold text-slate-700">
              {config.subtitle}
            </p>
          )}

          <div className="pt-0.5">
            <div className="inline-block bg-slate-100 text-slate-900 text-[10px] sm:text-xs md:text-sm font-black px-2 py-0.5 sm:px-3 sm:py-0.5 rounded-full border border-slate-300 shadow-xs">
              📘 รายงานสรุปการเข้าร่วมกิจกรรมนักเรียนประจำ
            </div>
          </div>

          <div className="text-[10px] sm:text-xs md:text-sm font-extrabold text-slate-800 pt-0.5 flex items-center justify-center gap-1.5 sm:gap-3 flex-wrap">
            <span>📅 {formatThaiDateString(reportDate)}</span>
            <span>•</span>
            <span>📌 {activityObj?.emoji} {activityObj?.label}</span>
            {reporterInfo.batchText && (
              <>
                <span>•</span>
                <span className="text-blue-900 font-black">📦 {reporterInfo.batchText}</span>
              </>
            )}
          </div>
        </div>

        {/* Summary Table - Fit for Mobile & Tablet Screen Capture */}
        <div className="w-full overflow-x-auto -mx-1 sm:mx-0">
          <table className="w-full text-center border-collapse border-2 border-slate-900 text-[10px] sm:text-xs md:text-[16px] leading-tight">
            <thead>
              <tr className="bg-slate-100 text-slate-900 font-black border-b-2 border-slate-900 text-[11px] sm:text-xs md:text-[18px]">
                <th className="p-0.5 sm:p-1.5 border border-slate-400 w-5 sm:w-8">ที่</th>
                <th className="p-0.5 sm:p-1.5 border border-slate-400 text-left">หอพัก</th>
                <th className="p-0.5 sm:p-1.5 border border-slate-400 w-7 sm:w-12">เต็ม</th>
                <th className="p-0.5 sm:p-1.5 border border-slate-400 w-7 sm:w-12">มารวม</th>
                <th className="p-0.5 sm:p-1.5 border border-slate-400 w-6 sm:w-10">ป่วย</th>
                <th className="p-0.5 sm:p-1.5 border border-slate-400 w-6 sm:w-10">บ้าน</th>
                <th className="p-0.5 sm:p-1.5 border border-slate-400 w-7 sm:w-12">กิจกรรม</th>
                <th className="p-0.5 sm:p-1.5 border border-slate-400 w-6 sm:w-10">ขาด</th>
                <th className="p-0.5 sm:p-1.5 border border-slate-400 w-6 sm:w-10">ถาด</th>
              </tr>
            </thead>
            <tbody>
              {dormSummaryList.map((item, idx) => (
                <tr key={item.dormName} className="border border-slate-300 even:bg-slate-50 text-[10px] sm:text-xs md:text-[16px]">
                  <td className="p-0.5 sm:p-1 border border-slate-300 font-semibold">{idx + 1}</td>
                  <td className="p-0.5 sm:p-1 border border-slate-300 text-left font-bold text-slate-900 whitespace-nowrap">
                    {item.emoji} หอพัก{item.dormName}
                  </td>
                  <td className="p-0.5 sm:p-1 border border-slate-300 font-bold text-slate-900">{item.total ?? 0}</td>
                  <td className="p-0.5 sm:p-1 border border-slate-300 font-bold text-emerald-800">{item.present ?? 0}</td>
                  <td className="p-0.5 sm:p-1 border border-slate-300 font-bold text-amber-800">{item.sick ?? 0}</td>
                  <td className="p-0.5 sm:p-1 border border-slate-300 font-bold text-sky-800">{item.home ?? 0}</td>
                  <td className="p-0.5 sm:p-1 border border-slate-300 font-bold text-purple-800">{item.activity ?? 0}</td>
                  <td className="p-0.5 sm:p-1 border border-slate-300 font-bold text-rose-800">{item.absent ?? 0}</td>
                  <td className="p-0.5 sm:p-1 border border-slate-300 font-bold text-slate-700">{item.tray ?? 0}</td>
                </tr>
              ))}
              
              {/* Grand Total Row */}
              <tr className="bg-slate-200 font-black border-t-2 border-slate-900 text-slate-900 text-[11px] sm:text-xs md:text-[18px]">
                <td className="p-1 sm:p-1.5 border border-slate-400 text-center" colSpan={2}>
                  รวมทั้งหมด
                </td>
                <td className="p-1 sm:p-1.5 border border-slate-400">{grandTotal.total}</td>
                <td className="p-1 sm:p-1.5 border border-slate-400 text-emerald-900">{grandTotal.present}</td>
                <td className="p-1 sm:p-1.5 border border-slate-400 text-amber-900">{grandTotal.sick}</td>
                <td className="p-1 sm:p-1.5 border border-slate-400 text-sky-900">{grandTotal.home}</td>
                <td className="p-1 sm:p-1.5 border border-slate-400 text-purple-900">{grandTotal.activity}</td>
                <td className="p-1 sm:p-1.5 border border-slate-400 text-rose-900">{grandTotal.absent}</td>
                <td className="p-1 sm:p-1.5 border border-slate-400">{grandTotal.tray}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Absent Students Summary Section - Displayed ONLY when there are absent students */}
        {grandTotal.absent > 0 && (
          <div className="p-2 sm:p-3 bg-rose-50/80 border-2 border-rose-300 rounded-xl text-slate-900 space-y-1.5">
            <div className="flex items-center justify-between border-b border-rose-200 pb-1">
              <h4 className="text-[11px] sm:text-xs md:text-[18px] font-black text-rose-950 flex items-center gap-1">
                <span>📝 รายชื่อนักเรียนที่ขาดกิจกรรม (แยกตามหอพัก)</span>
              </h4>
              <span className="text-[10px] sm:text-xs md:text-[16px] font-bold text-rose-800 bg-rose-100 px-2 py-0.5 rounded-full border border-rose-300 shrink-0">
                รวมขาด {grandTotal.absent} คน
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[10px] sm:text-xs md:text-[16px] pt-0.5">
              {dormSummaryList
                .filter((d) => d.absent > 0)
                .map((d) => (
                  <div
                    key={d.dormName}
                    className="p-1.5 sm:p-2 bg-white rounded-lg border border-rose-200 shadow-xs flex flex-col gap-0.5"
                  >
                    <div className="font-black text-slate-900 text-[11px] sm:text-xs md:text-[16px] flex items-center justify-between border-b border-slate-100 pb-0.5">
                      <span>{d.emoji} หอพัก{d.dormName}</span>
                      <span className="text-rose-700 font-extrabold bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200">
                        ขาด {d.absent} คน
                      </span>
                    </div>
                    <p className="text-slate-800 font-bold text-[10px] sm:text-xs md:text-[16px] pt-0.5 break-words leading-tight">
                      {d.absentStudentNames?.trim() || '(ไม่ได้ระบุรายชื่อ)'}
                    </p>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Data Recorder & Batch Summary Section */}
        <div className="p-2 sm:p-3 bg-slate-100 border border-slate-300 rounded-xl text-slate-900 text-[10px] sm:text-xs md:text-[16px] font-bold flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <span>👤 <span className="font-extrabold">ผู้รายงาน / คนกรอกข้อมูล:</span></span>
            <span className="text-slate-900 font-black">{reporterInfo.combinedText}</span>
          </div>
          {reporterInfo.batchText && (
            <span className="bg-slate-200 text-slate-900 px-2 py-0.5 rounded-lg border border-slate-300 font-black text-[10px] sm:text-xs md:text-[16px]">
              {reporterInfo.batchText}
            </span>
          )}
        </div>

        <div className="pt-1.5 text-right text-[8px] sm:text-xs font-mono text-slate-500 border-t border-slate-200">
          วันที่พิมพ์รายงาน: {new Date().toLocaleString('th-TH')}
        </div>

      </div>

    </div>
  );
};


