export type ActivityTypeKey = 'exercise' | 'breakfast' | 'lunch' | 'dinner';

export interface ActivityTypeOption {
  key: ActivityTypeKey;
  label: string;
  emoji: string;
}

export interface DormitoryOption {
  id: string;
  name: string;
  emoji: string;
}

export interface AttendanceRecord {
  id?: string;
  timestamp?: any; // Firestore Timestamp
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  batchNumber?: number; // ชุดที่ (1-20)
  activityType: ActivityTypeKey;
  dormName: string;
  totalCount: number; // ยอดเต็ม
  presentCount: number; // มารวม
  sickCount: number; // ลาป่วย
  homeCount: number; // กลับบ้าน
  trayCount: number; // ถาด
  activityCount: number; // ทำกิจกรรม
  absentCount: number; // ขาด
  absentStudentNames: string; // ชื่อนักเรียนที่ขาด
  recordedBy: string; // "เวรพัฒนาเช้า" | "เวรประจำวัน"
  createdAt?: any;
  updatedAt?: any;
  updatedBy?: string;
}

export interface AttendanceFormData {
  id?: string;
  date: string;
  time: string;
  batchNumber: number; // ชุดที่ (1-20)
  activityType: ActivityTypeKey;
  dormName: string;
  totalCount: number | '';
  presentCount: number | '';
  sickCount: number | '';
  homeCount: number | '';
  trayCount: number | '';
  activityCount: number | '';
  absentCount: number | '';
  absentStudentNames: string;
  recordedBy: string;
}

export interface SchoolConfig {
  name: string;
  subtitle: string;
  systemName: string;
  province: string;
  logoUrl?: string; // Custom Base64 or Image URL for school logo
}

export interface FilterState {
  startDate: string;
  endDate: string;
  activityType: string;
  dormName: string;
  batchNumber: string; // 'all' or '1'..'20'
  searchQuery: string;
}

export interface DashboardStats {
  todayRecordsCount: number;
  reportedDormsCount: number;
  unreportedDorms: string[];
  totalStudentsSum: number;
  presentSum: number;
  sickSum: number;
  homeSum: number;
  activitySum: number;
  absentSum: number;
  traySum: number;
}
