import React, { useState } from 'react';
import Swal from 'sweetalert2';
import { CustomDatePicker } from './CustomDatePicker';
import { ACTIVITY_TYPES, DORMITORIES, RECORDED_BY_OPTIONS, BATCH_OPTIONS, formatThaiDateString } from '../constants';
import { AttendanceFormData, ActivityTypeKey } from '../types';
import { saveRecord, checkDuplicateRecord, updateRecord } from '../firebase';
import { Save, Info, RefreshCw, AlertCircle, Users, UserCheck, Stethoscope, Home, Utensils, Briefcase, UserX, UserCheck2, Package } from 'lucide-react';

interface FormSectionProps {
  onRecordSaved?: () => void;
  initialData?: AttendanceFormData | null;
  isEditing?: boolean;
  onCancelEdit?: () => void;
}

export const FormSection: React.FC<FormSectionProps> = ({
  onRecordSaved,
  initialData,
  isEditing = false,
  onCancelEdit,
}) => {
  const getTodayString = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getTimeString = () => {
    const now = new Date();
    return now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  };

  const defaultFormState: AttendanceFormData = {
    date: getTodayString(),
    time: getTimeString(),
    batchNumber: 1,
    activityType: 'breakfast',
    dormName: DORMITORIES[0].name,
    totalCount: 0,
    presentCount: 0,
    sickCount: 0,
    homeCount: 0,
    trayCount: 0,
    activityCount: 0,
    absentCount: 0,
    absentStudentNames: '',
    recordedBy: RECORDED_BY_OPTIONS[0].value,
  };

  const [formData, setFormData] = useState<AttendanceFormData>(initialData || defaultFormState);

  const handleInputChange = (field: keyof AttendanceFormData, value: any) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value };

      // Auto clear absent student names if absentCount becomes 0
      if (field === 'absentCount' && Number(value) === 0) {
        updated.absentStudentNames = '';
      }

      // Auto calculate มารวม (presentCount) when other count fields change:
      // มารวม = ยอดเต็ม - (ลาป่วย + กลับบ้าน + ถาด + ทำกิจกรรม + ขาด)
      if (
        field === 'totalCount' ||
        field === 'sickCount' ||
        field === 'homeCount' ||
        field === 'trayCount' ||
        field === 'activityCount' ||
        field === 'absentCount'
      ) {
        const total = field === 'totalCount' ? Number(value) || 0 : Number(prev.totalCount) || 0;
        const sick = field === 'sickCount' ? Number(value) || 0 : Number(prev.sickCount) || 0;
        const home = field === 'homeCount' ? Number(value) || 0 : Number(prev.homeCount) || 0;
        const tray = field === 'trayCount' ? Number(value) || 0 : Number(prev.trayCount) || 0;
        const activity = field === 'activityCount' ? Number(value) || 0 : Number(prev.activityCount) || 0;
        const absent = field === 'absentCount' ? Number(value) || 0 : Number(prev.absentCount) || 0;

        const calculatedPresent = total - (sick + home + tray + activity + absent);
        updated.presentCount = Math.max(0, calculatedPresent);
      }

      return updated;
    });
  };

  const handleNumberChange = (field: keyof AttendanceFormData, rawValue: string) => {
    if (rawValue === '') {
      handleInputChange(field, '');
      return;
    }
    const val = parseInt(rawValue, 10);
    if (isNaN(val) || val < 0) return;
    handleInputChange(field, val);
  };

  const handleBlurNumber = (field: keyof AttendanceFormData) => {
    if (formData[field] === '' || formData[field] === null || formData[field] === undefined) {
      handleInputChange(field, 0);
    }
  };

  const handleResetForm = () => {
    setFormData({
      ...defaultFormState,
      date: getTodayString(),
      time: getTimeString(),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const total = Number(formData.totalCount) || 0;
    const present = Number(formData.presentCount) || 0;
    const sick = Number(formData.sickCount) || 0;
    const home = Number(formData.homeCount) || 0;
    const tray = Number(formData.trayCount) || 0;
    const activity = Number(formData.activityCount) || 0;
    const absent = Number(formData.absentCount) || 0;

    // 1. Math check: present + sick + home + tray + activity + absent = total
    const sum = present + sick + home + tray + activity + absent;

    if (sum !== total) {
      Swal.fire({
        icon: 'warning',
        title: '⚠️ ยอดรวมไม่ตรงกับยอดเต็ม',
        html: `
          <div class="text-left bg-amber-50 p-3 rounded-lg border border-amber-200 text-sm text-slate-800">
            <p><strong>ยอดเต็มที่ระบุ:</strong> ${total} คน</p>
            <p><strong>ผลรวมปัจจุบัน:</strong> ${sum} คน (มารวม ${present} + ลาป่วย ${sick} + กลับบ้าน ${home} + ถาด ${tray} + ทำกิจกรรม ${activity} + ขาด ${absent})</p>
            <p class="mt-2 text-rose-600 font-bold">ต่างกันอยู่ ${Math.abs(total - sum)} คน กรุณาตรวจสอบข้อมูลอีกครั้ง</p>
          </div>
        `,
        confirmButtonText: 'ตกลง ตรวจสอบอีกครั้ง',
        confirmButtonColor: '#1e3a8a',
      });
      return;
    }

    // 2. Absent names validation if absent > 0
    if (absent > 0 && !formData.absentStudentNames.trim()) {
      Swal.fire({
        icon: 'warning',
        title: '⚠️ กรุณาระบุชื่อนักเรียนที่ขาด',
        text: `มียอดนักเรียนขาด ${absent} คน กรุณาระบุชื่อนักเรียนในช่อง 'ชื่อนักเรียนที่ขาด'`,
        confirmButtonText: 'ตกลง กรอกชื่อนักเรียน',
        confirmButtonColor: '#1e3a8a',
      });
      return;
    }

    // 3. Check Duplicate Record if not editing
    if (!isEditing) {
      const existing = await checkDuplicateRecord(formData.date, formData.dormName, formData.activityType);
      if (existing) {
        const confirmResult = await Swal.fire({
          icon: 'question',
          title: '⚠️ มีการบันทึกข้อมูลแล้ว',
          html: `พบข้อมูลของ <strong>หอพัก${formData.dormName}</strong> ในวันที่ <strong>${formData.date}</strong> สำหรับกิจกรรมนี้อยู่แล้ว คุณต้องการอัปเดตทับข้อมูลเดิมหรือไม่?`,
          showCancelButton: true,
          confirmButtonText: 'ใช่, อัปเดตทับข้อมูลเดิม',
          cancelButtonText: 'ยกเลิก',
          confirmButtonColor: '#1e3a8a',
          cancelButtonColor: '#64748b',
        });

        if (!confirmResult.isConfirmed) return;

        // If user confirmed to overwrite existing doc ID
        formData.id = existing.id;
      }
    }

    // 4. Save/Update execution
    Swal.fire({
      title: 'กำลังบันทึกข้อมูล…',
      text: 'กรุณารอครู่หนึ่ง ระบบกำลังบันทึกลงฐานข้อมูล Firestore',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    try {
      const recordPayload = {
        date: formData.date,
        time: formData.time || getTimeString(),
        batchNumber: Number(formData.batchNumber) || 1,
        activityType: formData.activityType,
        dormName: formData.dormName,
        totalCount: total,
        presentCount: present,
        sickCount: sick,
        homeCount: home,
        trayCount: Number(formData.trayCount) || 0,
        activityCount: activity,
        absentCount: absent,
        absentStudentNames: absent > 0 ? formData.absentStudentNames.trim() : '',
        recordedBy: formData.recordedBy,
      };

      if (formData.id) {
        await updateRecord(formData.id, recordPayload, formData.recordedBy);
      } else {
        await saveRecord(recordPayload);
      }

      Swal.fire({
        icon: 'success',
        title: '✅ บันทึกข้อมูลเรียบร้อยแล้ว',
        timer: 1500,
        showConfirmButton: false,
      });

      if (!isEditing) {
        handleResetForm();
      }

      if (onRecordSaved) {
        onRecordSaved();
      }
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาดในการบันทึก',
        text: 'ไม่สามารถเชื่อมต่อฐานข้อมูลได้ กรุณาลองใหม่อีกครั้ง',
        confirmButtonColor: '#1e3a8a',
      });
    }
  };

  const selectedActivityObj = ACTIVITY_TYPES.find((a) => a.key === formData.activityType);
  const selectedDormObj = DORMITORIES.find((d) => d.name === formData.dormName);

  return (
    <div className="max-w-5xl mx-auto my-6 px-4 sm:px-6">
      <div className="bg-slate-900/60 backdrop-blur-2xl rounded-2xl shadow-2xl border border-white/10 p-5 sm:p-6 space-y-5">
        
        {/* Form Title Header (Glass Style) */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h2 className="text-lg sm:text-xl font-bold flex items-center text-slate-100 gap-2.5">
            <span className="bg-gradient-to-br from-cyan-500/20 to-blue-600/30 border border-cyan-400/30 p-2 rounded-xl text-cyan-300 text-lg shadow-[0_0_15px_rgba(6,182,212,0.15)]">📝</span>
            <span>{isEditing ? 'แก้ไขข้อมูลการเข้าร่วมกิจกรรม' : 'บันทึกข้อมูลใหม่'}</span>
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-[10px] bg-cyan-500/10 text-cyan-300 border border-cyan-400/30 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
              Required Field
            </span>
            {!isEditing && (
              <button
                type="button"
                onClick={handleResetForm}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-semibold rounded-xl border border-white/10 transition"
                title="ล้างฟอร์ม"
              >
                <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                <span>รีเซ็ต</span>
              </button>
            )}
          </div>
        </div>

        {/* Main Form Body */}
        <form onSubmit={handleSubmit} className="space-y-5">
          
          {/* Top Section: Date & Time, RecordedBy, BatchNumber, Activity, Dorm (Glass Tiles) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            
            {/* Custom Date Picker Glass Tile */}
            <div className="bg-slate-800/40 p-3 rounded-xl border border-white/10 hover:border-cyan-500/40 transition-all backdrop-blur-md relative z-30 focus-within:z-50 hover:z-40">
              <CustomDatePicker
                id="form-record-date"
                value={formData.date}
                onChange={(dateStr) => handleInputChange('date', dateStr)}
              />
            </div>

            {/* ผู้บันทึกข้อมูล Glass Tile */}
            <div className="bg-slate-800/40 p-3 rounded-xl border border-white/10 hover:border-cyan-500/40 transition-all backdrop-blur-md flex flex-col justify-between">
              <label htmlFor="form-recorded-by" className="text-xs font-semibold text-slate-400 mb-1 block">
                ผู้บันทึกข้อมูล 👤
              </label>
              <select
                id="form-recorded-by"
                value={formData.recordedBy}
                onChange={(e) => handleInputChange('recordedBy', e.target.value)}
                className="w-full bg-slate-900/80 border border-white/10 rounded-lg p-2 text-xs sm:text-sm font-bold text-slate-100 focus:outline-none focus:border-cyan-400"
                required
              >
                {RECORDED_BY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-slate-900 text-slate-100">
                    {opt.emoji} {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* ชุดที่ (1-20) Glass Tile */}
            <div className="bg-slate-800/40 p-3 rounded-xl border border-white/10 hover:border-cyan-500/40 transition-all backdrop-blur-md flex flex-col justify-between">
              <label htmlFor="form-batch-number" className="text-xs font-semibold text-slate-400 mb-1 block flex items-center justify-between">
                <span>ชุดที่ (1-20) 📦</span>
                <span className="text-[10px] text-cyan-300 font-mono">1-20</span>
              </label>
              <select
                id="form-batch-number"
                value={formData.batchNumber || 1}
                onChange={(e) => handleInputChange('batchNumber', parseInt(e.target.value, 10))}
                className="w-full bg-slate-900/80 border border-white/10 rounded-lg p-2 text-xs sm:text-sm font-bold text-slate-100 focus:outline-none focus:border-cyan-400"
                required
              >
                {BATCH_OPTIONS.map((batch) => (
                  <option key={batch.value} value={batch.value} className="bg-slate-900 text-slate-100">
                    {batch.emoji} {batch.label}
                  </option>
                ))}
              </select>
            </div>

            {/* ประเภทกิจกรรม Glass Tile */}
            <div className="bg-slate-800/40 p-3 rounded-xl border border-white/10 hover:border-cyan-500/40 transition-all backdrop-blur-md flex flex-col justify-between">
              <label htmlFor="form-activity-type" className="text-xs font-semibold text-slate-400 mb-1 block">
                ประเภทกิจกรรม 🏃‍♂️
              </label>
              <select
                id="form-activity-type"
                value={formData.activityType}
                onChange={(e) => handleInputChange('activityType', e.target.value as ActivityTypeKey)}
                className="w-full bg-slate-900/80 border border-white/10 rounded-lg p-2 text-xs sm:text-sm font-bold text-slate-100 focus:outline-none focus:border-cyan-400"
                required
              >
                {ACTIVITY_TYPES.map((act) => (
                  <option key={act.key} value={act.key} className="bg-slate-900 text-slate-100">
                    {act.emoji} {act.label}
                  </option>
                ))}
              </select>
            </div>

            {/* ชื่อหอพัก Glass Tile */}
            <div className="bg-slate-800/40 p-3 rounded-xl border border-white/10 hover:border-cyan-500/40 transition-all backdrop-blur-md flex flex-col justify-between">
              <label htmlFor="form-dorm-name" className="text-xs font-semibold text-slate-400 mb-1 block">
                ชื่อหอพัก 🏢
              </label>
              <select
                id="form-dorm-name"
                value={formData.dormName}
                onChange={(e) => handleInputChange('dormName', e.target.value)}
                className="w-full bg-slate-900/80 border border-white/10 rounded-lg p-2 text-xs sm:text-sm font-bold text-slate-100 focus:outline-none focus:border-cyan-400"
                required
              >
                {DORMITORIES.map((dorm) => (
                  <option key={dorm.id} value={dorm.name} className="bg-slate-900 text-slate-100">
                    {dorm.emoji} หอพัก{dorm.name}
                  </option>
                ))}
              </select>
            </div>

          </div>

          {/* Numeric Input Glass Grid */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-400 block mb-1">
              สถิติจำนวนนักเรียน (เฉพาะตัวเลข • ช่องที่ไม่ได้กรอกจะแสดงสถานะ 0)
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              
              {/* ยอดเต็ม */}
              <div className="bg-slate-800/40 p-2.5 rounded-xl border border-white/10 text-center backdrop-blur-md">
                <label htmlFor="input-total-count" className="block text-[10px] font-bold text-slate-400 mb-1">
                  👥 ยอดเต็ม
                </label>
                <input
                  id="input-total-count"
                  type="number"
                  min="0"
                  value={formData.totalCount === '' ? 0 : formData.totalCount}
                  onChange={(e) => handleNumberChange('totalCount', e.target.value)}
                  onBlur={() => handleBlurNumber('totalCount')}
                  onFocus={(e) => e.target.select()}
                  className="w-full bg-transparent border-b border-slate-600 focus:border-cyan-400 outline-none text-center font-extrabold text-base text-slate-100"
                  required
                />
              </div>

              {/* มารวม */}
              <div className="bg-emerald-950/30 p-2.5 rounded-xl border border-emerald-500/30 text-center backdrop-blur-md">
                <label htmlFor="input-present-count" className="block text-[10px] font-bold text-emerald-400 mb-1">
                  🙋 มารวม
                </label>
                <input
                  id="input-present-count"
                  type="number"
                  min="0"
                  value={formData.presentCount === '' ? 0 : formData.presentCount}
                  onChange={(e) => handleNumberChange('presentCount', e.target.value)}
                  onBlur={() => handleBlurNumber('presentCount')}
                  onFocus={(e) => e.target.select()}
                  className="w-full bg-transparent border-b border-emerald-500/40 focus:border-emerald-400 outline-none text-center font-extrabold text-base text-emerald-300"
                  required
                />
              </div>

              {/* ลาป่วย */}
              <div className="bg-amber-950/30 p-2.5 rounded-xl border border-amber-500/30 text-center backdrop-blur-md">
                <label htmlFor="input-sick-count" className="block text-[10px] font-bold text-amber-400 mb-1">
                  🤒 ลาป่วย
                </label>
                <input
                  id="input-sick-count"
                  type="number"
                  min="0"
                  value={formData.sickCount === '' ? 0 : formData.sickCount}
                  onChange={(e) => handleNumberChange('sickCount', e.target.value)}
                  onBlur={() => handleBlurNumber('sickCount')}
                  onFocus={(e) => e.target.select()}
                  className="w-full bg-transparent border-b border-amber-500/40 focus:border-amber-400 outline-none text-center font-extrabold text-base text-amber-300"
                  required
                />
              </div>

              {/* กลับบ้าน */}
              <div className="bg-sky-950/30 p-2.5 rounded-xl border border-sky-500/30 text-center backdrop-blur-md">
                <label htmlFor="input-home-count" className="block text-[10px] font-bold text-sky-400 mb-1">
                  🏠 กลับบ้าน
                </label>
                <input
                  id="input-home-count"
                  type="number"
                  min="0"
                  value={formData.homeCount === '' ? 0 : formData.homeCount}
                  onChange={(e) => handleNumberChange('homeCount', e.target.value)}
                  onBlur={() => handleBlurNumber('homeCount')}
                  onFocus={(e) => e.target.select()}
                  className="w-full bg-transparent border-b border-sky-500/40 focus:border-sky-400 outline-none text-center font-extrabold text-base text-sky-300"
                  required
                />
              </div>

              {/* ถาด */}
              <div className="bg-indigo-950/30 p-2.5 rounded-xl border border-indigo-500/30 text-center backdrop-blur-md">
                <label htmlFor="input-tray-count" className="block text-[10px] font-bold text-indigo-400 mb-1">
                  🍽️ ถาด
                </label>
                <input
                  id="input-tray-count"
                  type="number"
                  min="0"
                  value={formData.trayCount === '' ? 0 : formData.trayCount}
                  onChange={(e) => handleNumberChange('trayCount', e.target.value)}
                  onBlur={() => handleBlurNumber('trayCount')}
                  onFocus={(e) => e.target.select()}
                  className="w-full bg-transparent border-b border-indigo-500/40 focus:border-indigo-400 outline-none text-center font-extrabold text-base text-indigo-300"
                  required
                />
              </div>

              {/* ทำกิจกรรม */}
              <div className="bg-purple-950/30 p-2.5 rounded-xl border border-purple-500/30 text-center backdrop-blur-md">
                <label htmlFor="input-activity-count" className="block text-[10px] font-bold text-purple-400 mb-1">
                  💼 ทำกิจกรรม
                </label>
                <input
                  id="input-activity-count"
                  type="number"
                  min="0"
                  value={formData.activityCount === '' ? 0 : formData.activityCount}
                  onChange={(e) => handleNumberChange('activityCount', e.target.value)}
                  onBlur={() => handleBlurNumber('activityCount')}
                  onFocus={(e) => e.target.select()}
                  className="w-full bg-transparent border-b border-purple-500/40 focus:border-purple-400 outline-none text-center font-extrabold text-base text-purple-300"
                  required
                />
              </div>

              {/* ขาด */}
              <div className="bg-rose-950/30 p-2.5 rounded-xl border border-rose-500/30 text-center backdrop-blur-md">
                <label htmlFor="input-absent-count" className="block text-[10px] font-bold text-rose-400 mb-1">
                  ❌ ขาด
                </label>
                <input
                  id="input-absent-count"
                  type="number"
                  min="0"
                  value={formData.absentCount === '' ? 0 : formData.absentCount}
                  onChange={(e) => handleNumberChange('absentCount', e.target.value)}
                  onBlur={() => handleBlurNumber('absentCount')}
                  onFocus={(e) => e.target.select()}
                  className="w-full bg-transparent border-b border-rose-500/40 focus:border-rose-400 outline-none text-center font-extrabold text-base text-rose-300"
                  required
                />
              </div>

            </div>

            <p className="text-[10px] text-cyan-400 font-medium italic pt-0.5">
              ℹ️ เด็กช่วยงาน หรือปฏิบัติหน้าที่อื่น ๆ ให้กรอกจำนวนไว้ในช่อง "ทำกิจกรรม"
            </p>
          </div>

          {/* Absent Student Name Logic Section (Glass Style) - Rendered ONLY when absentCount > 0 */}
          {Number(formData.absentCount) > 0 && (
            <div className="bg-slate-800/30 rounded-xl p-3.5 border border-dashed border-rose-500/40 space-y-2 backdrop-blur-md">
              <label htmlFor="input-absent-names" className="text-xs font-semibold text-slate-200 flex items-center justify-between">
                <span>✏️ รายชื่อนักเรียนที่ขาด ({formData.absentCount} คน)</span>
                <span className="text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold px-2 py-0.5 rounded-full">จำเป็นต้องกรอก</span>
              </label>
              <textarea
                id="input-absent-names"
                rows={2}
                value={formData.absentStudentNames}
                onChange={(e) => handleInputChange('absentStudentNames', e.target.value)}
                placeholder="นายสมชาย ดีงาม, นางสาวสมศรี มีสุข"
                className="w-full bg-slate-900/80 border border-rose-500/30 rounded-lg p-2.5 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:border-rose-400 outline-none"
                required
              />
            </div>
          )}

          {/* Math Check Quick Live Counter (Glass Tile) */}
          <div className="bg-slate-800/40 p-3 rounded-xl border border-white/10 flex items-center justify-between flex-wrap gap-2 text-xs font-semibold text-slate-400 backdrop-blur-md">
            <span className="text-xs font-bold text-slate-300">
              📊 ตรวจสอบยอดรวม:
            </span>
            <span
              className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                (Number(formData.presentCount) || 0) +
                  (Number(formData.sickCount) || 0) +
                  (Number(formData.homeCount) || 0) +
                  (Number(formData.trayCount) || 0) +
                  (Number(formData.activityCount) || 0) +
                  (Number(formData.absentCount) || 0) ===
                (Number(formData.totalCount) || 0)
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
              }`}
            >
              = {(Number(formData.presentCount) || 0) +
                (Number(formData.sickCount) || 0) +
                (Number(formData.homeCount) || 0) +
                (Number(formData.trayCount) || 0) +
                (Number(formData.activityCount) || 0) +
                (Number(formData.absentCount) || 0)}{' '}
              / {Number(formData.totalCount) || 0} คน
            </span>
          </div>

          {/* Save Action Button (Neon Glowing Gradient) */}
          <div className="flex items-center justify-end gap-3 pt-2">
            {isEditing && onCancelEdit && (
              <button
                type="button"
                onClick={onCancelEdit}
                className="px-5 py-3 bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 font-bold rounded-xl text-xs sm:text-sm transition backdrop-blur-md"
              >
                ยกเลิก
              </button>
            )}

            <button
              id="btn-save-attendance"
              type="submit"
              className="w-full sm:w-auto px-8 py-3.5 bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold rounded-xl flex items-center justify-center space-x-2 shadow-[0_0_25px_rgba(6,182,212,0.35)] transition-all active:scale-[0.98] text-sm sm:text-base border border-cyan-400/40"
            >
              <span className="text-xl">💾</span>
              <span>{isEditing ? 'อัปเดตข้อมูล' : 'บันทึกข้อมูลเข้าระบบ'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
