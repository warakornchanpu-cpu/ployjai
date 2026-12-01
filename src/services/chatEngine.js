// Shared PloiJai chat constants and Thai timestamp helper used by both client and server.

export const LOFI_PERSONAS = [
  'แมวดำริมหน้าต่าง',
  'พระจันทร์เสี้ยวสีพาสเทล',
  'โกโก้อุ่นยามดึก',
  'เมฆน้อยลอยเอื่อย',
  'โคมไฟไม้สักทอง',
  'ดาวตกหลังเที่ยงคืน',
  'สมุดบันทึกหน้าสุดท้าย',
  'เสียงฝนบนหลังคาไม้',
];

export const EMPATHY_ACTIONS = [
  {
    id: 'hug',
    label: 'ส่งกอด',
    systemText: 'ส่งอ้อมกอดอุ่นๆ ให้คู่สนทนา',
    glowColor: 'rgba(242, 181, 212, 0.28)',
  },
  {
    id: 'pat',
    label: 'ตบบ่าเบาๆ',
    systemText: 'ตบบ่าให้กำลังใจเบาๆ',
    glowColor: 'rgba(214, 194, 255, 0.28)',
  },
  {
    id: 'cocoa',
    label: 'ส่งโกโก้อุ่นๆ',
    systemText: 'เลื่อนแก้วโกโก้อุ่นๆ ให้ตรงหน้า',
    glowColor: 'rgba(203, 235, 255, 0.24)',
  },
];

export function formatThaiTime(date = new Date()) {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}
