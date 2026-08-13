import React, { useState, useRef, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, RotateCcw, Check } from 'lucide-react';

interface CustomDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (dateStr: string) => void;
  label?: string;
  id?: string;
}

export const CustomDatePicker: React.FC<CustomDatePickerProps> = ({
  value,
  onChange,
  label = 'วันที่บันทึกข้อมูล 📅',
  id = 'custom-date-picker',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Parse current selected value or default to today
  const selectedDateObj = value ? new Date(value + 'T00:00:00') : new Date();
  
  const [viewYear, setViewYear] = useState(selectedDateObj.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDateObj.getMonth());

  useEffect(() => {
    if (value) {
      const d = new Date(value + 'T00:00:00');
      if (!isNaN(d.getTime())) {
        setViewYear(d.getFullYear());
        setViewMonth(d.getMonth());
      }
    }
  }, [value]);

  // Close calendar popover on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const thaiMonths = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];

  const thaiDayShort = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];

  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay = getFirstDayOfMonth(viewYear, viewMonth);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(viewYear - 1);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(viewYear + 1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    const formattedMonth = String(viewMonth + 1).padStart(2, '0');
    const formattedDay = String(day).padStart(2, '0');
    const dateStr = `${viewYear}-${formattedMonth}-${formattedDay}`;
    onChange(dateStr);
    setIsOpen(false);
  };

  const handleSelectToday = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    onChange(dateStr);
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setIsOpen(false);
  };

  const formatThaiDisplay = (dateStr: string) => {
    if (!dateStr) return 'เลือกวันที่';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const year = parseInt(parts[0], 10) + 543;
    const monthIndex = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    return `${day} ${thaiMonths[monthIndex]} ${year}`;
  };

  const isToday = (day: number) => {
    const now = new Date();
    return (
      now.getDate() === day &&
      now.getMonth() === viewMonth &&
      now.getFullYear() === viewYear
    );
  };

  const isSelected = (day: number) => {
    if (!value) return false;
    const parts = value.split('-');
    if (parts.length !== 3) return false;
    return (
      parseInt(parts[2], 10) === day &&
      parseInt(parts[1], 10) - 1 === viewMonth &&
      parseInt(parts[0], 10) === viewYear
    );
  };

  return (
    <div className={`relative w-full ${isOpen ? 'z-[100]' : 'z-10'}`} ref={containerRef}>
      <label htmlFor={id} className="block text-xs font-bold text-slate-300 mb-1 flex items-center justify-between">
        <span>{label}</span>
        <span className="text-cyan-400 font-normal text-[10px]">(ย้อนหลัง/ล่วงหน้า)</span>
      </label>

      {/* Input Display Button - Dark Glass */}
      <button
        id={id}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 bg-slate-900/80 border border-white/10 hover:border-cyan-400/50 rounded-xl shadow-sm text-slate-100 font-semibold transition-all text-left backdrop-blur-md"
      >
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 rounded-lg">
            <CalendarIcon className="w-4 h-4 text-cyan-300" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-bold text-slate-100">
              {formatThaiDisplay(value)}
            </div>
          </div>
        </div>

        <span className="text-[10px] font-bold text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded-lg border border-cyan-400/30 hover:bg-cyan-500/20 transition">
          เปลี่ยน 📅
        </span>
      </button>

      {/* Calendar Popover - Dark Glass Float */}
      {isOpen && (
        <div className="absolute z-[110] mt-2 left-0 w-full sm:w-80 min-w-[280px] max-w-[calc(100vw-2rem)] bg-slate-900/98 backdrop-blur-3xl rounded-2xl shadow-[0_25px_60px_rgba(0,0,0,0.9)] border border-cyan-400/40 p-4 transition-all duration-200 animate-in fade-in zoom-in-95">
          {/* Header Month/Year Selector */}
          <div className="flex items-center justify-between mb-3 bg-slate-950/80 text-white p-2.5 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1 hover:bg-white/10 rounded-lg transition text-cyan-300"
              title="เดือนก่อนหน้า"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="text-center font-bold text-sm text-slate-100">
              {thaiMonths[viewMonth]} พ.ศ. {viewYear + 543}
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1 hover:bg-white/10 rounded-lg transition text-cyan-300"
              title="เดือนถัดไป"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Day of week headers */}
          <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs text-slate-400 mb-2">
            {thaiDayShort.map((dayName, idx) => (
              <div
                key={dayName}
                className={idx === 0 ? 'text-rose-400' : idx === 6 ? 'text-amber-400' : 'text-slate-400'}
              >
                {dayName}
              </div>
            ))}
          </div>

          {/* Grid Days */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {/* Empty slots before day 1 */}
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`empty-${i}`} className="h-9" />
            ))}

            {/* Days of month */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const selected = isSelected(day);
              const today = isToday(day);

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`h-9 w-full rounded-xl text-xs font-semibold flex items-center justify-center transition-all ${
                    selected
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-extrabold shadow-md scale-105 border border-cyan-400'
                      : today
                      ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40 hover:bg-amber-500/30'
                      : 'hover:bg-white/10 text-slate-200'
                  }`}
                >
                  {day}
                  {selected && <Check className="w-3 h-3 ml-0.5 text-white" />}
                </button>
              );
            })}
          </div>

          {/* Footer Quick Actions */}
          <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between">
            <button
              type="button"
              onClick={handleSelectToday}
              className="flex items-center gap-1.5 text-xs font-bold text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 px-3 py-1.5 rounded-lg border border-cyan-400/30 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>ใช้วันนี้</span>
            </button>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-xs font-medium text-slate-400 hover:text-slate-200 px-2 py-1"
            >
              ปิด
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
