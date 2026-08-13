import { ActivityTypeOption, DormitoryOption } from './types';

export const SCHOOL_INFO = {
  name: 'โรงเรียนราชประชานุเคราะห์ ๕๓ จังหวัดสกลนคร',
  subtitle: '',
  systemName: 'ระบบบันทึกข้อมูลการเข้าร่วมกิจกรรมของนักเรียนประจำ',
  province: 'จังหวัดสกลนคร',
};

export const ACTIVITY_TYPES: ActivityTypeOption[] = [
  { key: 'exercise', label: 'กิจกรรมออกกำลังกายและอนุรักษ์พลังงาน', emoji: '🏃‍♂️' },
  { key: 'breakfast', label: 'รับประทานอาหารเช้า', emoji: '🍳' },
  { key: 'lunch', label: 'รับประทานอาหารกลางวัน', emoji: '🍛' },
  { key: 'dinner', label: 'รับประทานอาหารเย็น', emoji: '🍽️' },
];

export const DORMITORIES: DormitoryOption[] = [
  { id: 'dorm-1', name: 'ชงโค', emoji: '🌸' },
  { id: 'dorm-2', name: 'ทานตะวัน', emoji: '🌻' },
  { id: 'dorm-3', name: 'ไทรย้อย', emoji: '🌳' },
  { id: 'dorm-4', name: 'ราชพฤกษ์', emoji: '🏵️' },
  { id: 'dorm-5', name: 'พวงทอง', emoji: '🌺' },
  { id: 'dorm-6', name: 'สักสยามินทร์', emoji: '🌲' },
  { id: 'dorm-7', name: 'จามจุรี', emoji: '🌿' },
  { id: 'dorm-8', name: 'อินทนิล', emoji: '🪻' },
  { id: 'dorm-9', name: 'บานบุรี', emoji: '💛' },
  { id: 'dorm-10', name: 'พุทธรักษา', emoji: '🪷' },
  { id: 'dorm-11', name: 'ชมพู่', emoji: '🍎' },
  { id: 'dorm-12', name: 'พวงชมพู', emoji: '🌷' },
  { id: 'dorm-13', name: 'ปาริชาติ', emoji: '🌹' },
  { id: 'dorm-14', name: 'พวงแสด', emoji: '🧡' },
  { id: 'dorm-15', name: 'ชัยพฤกษ์', emoji: '🎋' },
  { id: 'dorm-16', name: 'เฟื่องฟ้า', emoji: '💜' },
];

export const RECORDED_BY_OPTIONS = [
  { value: 'เวรพัฒนาเช้า', label: 'เวรพัฒนาเช้า', emoji: '🌅' },
  { value: 'เวรประจำวัน', label: 'เวรประจำวัน', emoji: '📆' },
];

export const BATCH_OPTIONS = Array.from({ length: 20 }, (_, i) => ({
  value: i + 1,
  label: `ชุดที่ ${i + 1}`,
  emoji: '📦',
}));

export const formatThaiDateString = (dateStr: string): string => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = parseInt(parts[0], 10) + 543;
  const monthIndex = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  const thaiMonths = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];
  if (isNaN(year) || isNaN(monthIndex) || isNaN(day) || monthIndex < 0 || monthIndex > 11) {
    return dateStr;
  }
  return `${day} ${thaiMonths[monthIndex]} ${year}`;
};
