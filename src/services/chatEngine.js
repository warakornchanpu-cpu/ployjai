// Pure chat & matchmaking domain logic — ready to swap simulated adapter with Socket.io or Firebase.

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
    partnerReply: 'ขอบคุณสำหรับอ้อมกอดนะ รู้สึกอบอุ่นขึ้นเยอะเลย',
    glowColor: 'rgba(242, 181, 212, 0.28)',
  },
  {
    id: 'pat',
    label: 'ตบบ่าเบาๆ',
    systemText: 'ตบบ่าให้กำลังใจเบาๆ',
    partnerReply: 'ขอบคุณที่อยู่ข้างๆ กันในคืนนี้นะครับ',
    glowColor: 'rgba(214, 194, 255, 0.28)',
  },
  {
    id: 'cocoa',
    label: 'ส่งโกโก้อุ่นๆ',
    systemText: 'เลื่อนแก้วโกโก้อุ่นๆ ให้ตรงหน้า',
    partnerReply: 'โกโก้อุ่นๆ หอมจัง ขอบคุณความใจดีนี้นะ',
    glowColor: 'rgba(203, 235, 255, 0.24)',
  },
];

const LISTENER_REPLIES = [
  'สวัสดีนะ คืนนี้เหนื่อยมาทั้งวันเลยใช่ไหม ค่อยๆ เล่าให้เราฟังได้เลยนะ เราอยู่ตรงนี้ครับ',
  'เข้าใจความรู้สึกเลยนะ เรื่องแบบนี้แบกไว้คนเดียวคงหนักน่าดู ขอบคุณที่เล่าให้เราฟังนะ',
  'ไม่เป็นไรเลยนะถ้าวันนี้จะรู้สึกอ่อนแอ พักหายใจลึกๆ ก่อนได้เสมอ เราไม่รีบไปไหนครับ',
  'เก่งมากแล้วนะที่ผ่านวันนี้มาได้ ไม่ต้องฝืนเข้มแข็งตลอดเวลาก็ได้นะครับ',
  'เราฟังอยู่นะ อยากระบายมุมไหนเพิ่ม พิมพ์ออกมาได้เต็มที่เลย พื้นที่นี้ปลอดภัยเสมอ',
];

const VENTER_REPLIES = [
  'สวัสดีครับ... ขอบคุณที่เข้ามาเป็นคนรับฟังนะ ช่วงนี้เราเหนื่อยกับงานและความคาดหวังรอบตัวมากเลย',
  'บางทีอยู่ท่ามกลางผู้คนเยอะแยะ แต่กลับรู้สึกเหงาแปลกๆ ไม่รู้จะหันไปเล่าให้ใครฟังดี',
  'พอได้พิมพ์ระบายออกมาแบบนี้แล้วรู้สึกโล่งอกขึ้นนิดนึง ขอบคุณที่ไม่ตัดสินกันนะครับ',
  'แค่มีคนคอยอ่านและรับฟังเงียบๆ แบบนี้ ก็ช่วยให้คืนนี้ไม่เคว้งคว้างแล้วล่ะ ขอบคุณจริงๆ นะ',
];

export function formatThaiTime(date = new Date()) {
  return date.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function pickRandomPersona(excludeName = '') {
  const pool = LOFI_PERSONAS.filter((name) => name !== excludeName);
  return pool[Math.floor(Math.random() * pool.length)] || LOFI_PERSONAS[0];
}

export function createInitialQueueCounts(selectedRole = null) {
  return {
    venters: selectedRole === 'venter' ? 4 : 3,
    listeners: selectedRole === 'listener' ? 3 : 2,
  };
}

export function buildMatchSession({ role, mood = null, timeStr = formatThaiTime() }) {
  const normalizedRole = role === 'listener' ? 'listener' : 'venter';
  const partnerRole = normalizedRole === 'venter' ? 'listener' : 'venter';
  const partnerPersona = pickRandomPersona();
  const moodSuffix = mood ? ` (อารมณ์ของคุณ: ${mood})` : '';

  const introReply =
    partnerRole === 'listener' ? LISTENER_REPLIES[0] : VENTER_REPLIES[0];

  return {
    roomId: `room_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    myRole: normalizedRole,
    partnerRole,
    partnerPersona,
    connectionStatus: 'connected', // 'connected' | 'reconnecting' | 'closed'
    closedPermanently: false,
    messages: [
      {
        id: 'sys-match',
        sender: 'system',
        text: `จับคู่สำเร็จแล้ว · คุณกำลังคุยกับ "${partnerPersona}" (${partnerRole === 'listener' ? 'ผู้รับฟัง' : 'ผู้ระบาย'})${moodSuffix}`,
        timestamp: timeStr,
      },
      {
        id: 'msg-welcome',
        sender: 'partner',
        text: introReply,
        timestamp: timeStr,
      },
    ],
  };
}

export function getSimulatedPartnerReply({ myRole, replyIndex = 1 }) {
  const bank = myRole === 'listener' ? VENTER_REPLIES : LISTENER_REPLIES;
  return bank[replyIndex % bank.length];
}
