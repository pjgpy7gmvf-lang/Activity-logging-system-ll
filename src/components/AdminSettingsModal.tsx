import React, { useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import { SchoolConfig } from '../types';
import { fetchSchoolConfig, saveSchoolConfig } from '../firebase';
import { ShieldCheck, Lock, Upload, Image as ImageIcon, School, Save, X, RefreshCw, KeyRound, CheckCircle2 } from 'lucide-react';

interface AdminSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfigUpdated: (config: SchoolConfig) => void;
}

export const AdminSettingsModal: React.FC<AdminSettingsModalProps> = ({
  isOpen,
  onClose,
  onConfigUpdated,
}) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [passwordError, setPasswordError] = useState<string>('');

  const [config, setConfig] = useState<SchoolConfig>({
    name: 'โรงเรียนราชประชานุเคราะห์ ๕๓ จังหวัดสกลนคร',
    subtitle: '',
    systemName: 'ระบบบันทึกข้อมูลการเข้าร่วมกิจกรรมของนักเรียนประจำ',
    province: 'จังหวัดสกลนคร',
    logoUrl: '',
  });

  const [logoPreview, setLogoPreview] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      loadCurrentConfig();
      // Reset password field on open if not authenticated
      setPasswordInput('');
      setPasswordError('');
    }
  }, [isOpen]);

  const loadCurrentConfig = async () => {
    const current = await fetchSchoolConfig();
    setConfig(current);
    setLogoPreview(current.logoUrl || '');
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === '0000') {
      setIsAuthenticated(true);
      setPasswordError('');
      setPasswordInput('');
    } else {
      setPasswordError('รหัสผ่านไม่ถูกต้อง! (รหัสผ่าน Admin คือ 0000)');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      Swal.fire({
        icon: 'error',
        title: 'รูปแบบไฟล์ไม่ถูกต้อง',
        text: 'กรุณาเลือกไฟล์รูปภาพเท่านั้น (PNG, JPG, JPEG, WEBP)',
        confirmButtonColor: '#1e3a8a',
      });
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      Swal.fire({
        icon: 'warning',
        title: 'ไฟล์มีขนาดใหญ่เกินไป',
        text: 'กรุณาใช้รูปภาพขนาดไม่เกิน 3 MB เพื่อประสิทธิภาพความเร็วสูงสุด',
        confirmButtonColor: '#1e3a8a',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64Url = reader.result as string;
      setLogoPreview(base64Url);
      setConfig((prev) => ({ ...prev, logoUrl: base64Url }));
    };
    reader.readAsDataURL(file);
  };

  const handleUrlChange = (url: string) => {
    setLogoPreview(url);
    setConfig((prev) => ({ ...prev, logoUrl: url }));
  };

  const handleResetLogo = () => {
    setLogoPreview('');
    setConfig((prev) => ({ ...prev, logoUrl: '' }));
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await saveSchoolConfig(config);
      onConfigUpdated(config);
      Swal.fire({
        icon: 'success',
        title: '✅ บันทึกการตั้งค่าผู้ดูแลระบบเรียบร้อยแล้ว',
        text: 'อัปเดตโลโก้และข้อมูลโรงเรียนสำเร็จแล้ว',
        timer: 1800,
        showConfirmButton: false,
      });
      onClose();
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาดในการบันทึก',
        text: 'กรุณาลองใหม่อีกครั้ง',
        confirmButtonColor: '#1e3a8a',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in no-print">
      <div className="relative w-full max-w-lg bg-slate-900 border border-white/10 rounded-3xl shadow-2xl overflow-hidden text-slate-100 my-8">
        
        {/* Header Modal */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-600/30 border border-cyan-400/30 flex items-center justify-center text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg text-slate-100">
                ตั้งค่าระบบผู้ดูแล (Admin)
              </h3>
              <p className="text-xs text-slate-400">
                {isAuthenticated ? 'จัดการโลโก้และข้อมูลโรงเรียน' : 'ยืนยันรหัสผ่านเพื่อเข้าสู่ระบบ'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-full transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {!isAuthenticated ? (
            /* Password Authentication Screen */
            <form onSubmit={handlePasswordSubmit} className="space-y-5 py-2">
              <div className="text-center space-y-2">
                <div className="w-16 h-16 mx-auto rounded-3xl bg-cyan-500/10 border border-cyan-400/30 flex items-center justify-center text-cyan-300 text-2xl shadow-[0_0_20px_rgba(6,182,212,0.15)]">
                  <KeyRound className="w-8 h-8 text-cyan-400" />
                </div>
                <h4 className="font-bold text-base text-slate-200">
                  กรุณากรอกรหัสผ่านผู้ดูแลระบบ (Admin)
                </h4>
                <p className="text-xs text-slate-400">
                  รหัสผ่านถูกซ่อนด้วยระบบความปลอดภัย (Masked Password)
                </p>
              </div>

              <div className="space-y-2 max-w-xs mx-auto">
                <div className="relative">
                  <input
                    type="password"
                    autoFocus
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      setPasswordError('');
                    }}
                    placeholder="••••"
                    maxLength={10}
                    className="w-full bg-slate-950 border border-white/20 rounded-2xl py-3 px-4 text-center font-mono text-xl tracking-[0.5em] text-cyan-300 focus:outline-none focus:border-cyan-400 shadow-inner"
                  />
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-4" />
                </div>

                {passwordError && (
                  <p className="text-xs text-rose-400 font-semibold text-center animate-shake">
                    ⚠️ {passwordError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-slate-300 font-bold rounded-xl text-xs transition"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold rounded-xl text-xs shadow-lg transition border border-cyan-400/30 flex items-center gap-2"
                >
                  <span>เข้าสู่ระบบ Admin</span>
                  <CheckCircle2 className="w-4 h-4" />
                </button>
              </div>
            </form>
          ) : (
            /* Admin Config Settings Form */
            <form onSubmit={handleSaveConfig} className="space-y-5">
              
              {/* School Logo Section */}
              <div className="bg-slate-950/60 p-4 rounded-2xl border border-white/10 space-y-3">
                <label className="block text-xs font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-2">
                  <ImageIcon className="w-4 h-4" />
                  <span>โลโก้โรงเรียน (School Logo)</span>
                </label>

                <div className="flex flex-col sm:flex-row items-center gap-4">
                  {/* Logo Preview */}
                  <div className="w-24 h-24 rounded-2xl bg-slate-900 border-2 border-dashed border-cyan-500/40 flex items-center justify-center overflow-hidden shrink-0 relative group shadow-md">
                    {logoPreview ? (
                      <img
                        src={logoPreview}
                        alt="School Logo Preview"
                        className="w-full h-full object-contain p-1"
                      />
                    ) : (
                      <div className="text-center p-2">
                        <span className="text-3xl block">🏫</span>
                        <span className="text-[9px] text-slate-500 font-bold block">ใช้ไอคอนเดิม</span>
                      </div>
                    )}
                  </div>

                  {/* Logo Controls */}
                  <div className="flex-1 space-y-2 w-full text-xs">
                    <div>
                      <span className="text-slate-300 font-semibold block mb-1">
                        1. อัปโหลดรูปภาพจากอุปกรณ์:
                      </span>
                      <label className="inline-flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 rounded-xl font-bold cursor-pointer transition">
                        <Upload className="w-3.5 h-3.5" />
                        <span>เลือกไฟล์รูปภาพ…</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div>
                      <span className="text-slate-300 font-semibold block mb-1">
                        2. หรือวาง URL รูปภาพโลโก้:
                      </span>
                      <input
                        type="url"
                        value={logoPreview}
                        onChange={(e) => handleUrlChange(e.target.value)}
                        placeholder="https://example.com/logo.png"
                        className="w-full bg-slate-900 border border-white/10 rounded-xl p-2 text-xs font-mono text-slate-200 focus:border-cyan-400 outline-none"
                      />
                    </div>

                    {logoPreview && (
                      <button
                        type="button"
                        onClick={handleResetLogo}
                        className="text-[11px] text-rose-400 hover:text-rose-300 font-bold flex items-center gap-1 pt-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>รีเซ็ตโลโก้เป็นค่าเริ่มต้น</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* School Info Section */}
              <div className="bg-slate-950/60 p-4 rounded-2xl border border-white/10 space-y-3 text-xs">
                <label className="block text-xs font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-2">
                  <School className="w-4 h-4" />
                  <span>ข้อมูลโรงเรียน (School Details)</span>
                </label>

                <div className="space-y-2.5">
                  <div>
                    <label className="text-slate-400 font-semibold mb-1 block">ชื่อโรงเรียน:</label>
                    <input
                      type="text"
                      value={config.name}
                      onChange={(e) => setConfig({ ...config, name: e.target.value })}
                      className="w-full bg-slate-900 border border-white/10 rounded-xl p-2.5 text-xs font-bold text-slate-100 focus:border-cyan-400 outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 font-semibold mb-1 block">ชื่อระบบ:</label>
                    <input
                      type="text"
                      value={config.systemName}
                      onChange={(e) => setConfig({ ...config, systemName: e.target.value })}
                      className="w-full bg-slate-900 border border-white/10 rounded-xl p-2.5 text-xs font-bold text-slate-100 focus:border-cyan-400 outline-none"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-400 font-semibold mb-1 block">จังหวัด:</label>
                      <input
                        type="text"
                        value={config.province}
                        onChange={(e) => setConfig({ ...config, province: e.target.value })}
                        className="w-full bg-slate-900 border border-white/10 rounded-xl p-2 text-xs font-bold text-slate-100 focus:border-cyan-400 outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 font-semibold mb-1 block">สังกัด:</label>
                      <input
                        type="text"
                        value={config.subtitle}
                        onChange={(e) => setConfig({ ...config, subtitle: e.target.value })}
                        className="w-full bg-slate-900 border border-white/10 rounded-xl p-2 text-xs font-medium text-slate-100 focus:border-cyan-400 outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setIsAuthenticated(false)}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-slate-200 rounded-xl text-xs font-semibold transition"
                >
                  🔒 ล็อกเอาท์ Admin
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 bg-white/5 hover:bg-white/10 text-slate-300 font-bold rounded-xl text-xs transition"
                  >
                    ปิดหน้าต่าง
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold rounded-xl text-xs shadow-lg transition border border-cyan-400/30 flex items-center gap-2 disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    <span>{isSaving ? 'กำลังบันทึก…' : 'บันทึกการตั้งค่า'}</span>
                  </button>
                </div>
              </div>

            </form>
          )}
        </div>

      </div>
    </div>
  );
};
