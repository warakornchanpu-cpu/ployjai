import React from 'react';
import { Icon } from '@iconify/react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const DOCUMENTS = {
  tos: {
    badge: 'Terms of Service',
    title: 'เงื่อนไขการใช้งาน (Terms of Service)',
    updatedAt: 'อัปเดตล่าสุด: 30 พฤศจิกายน 2026',
    sections: [
      {
        heading: '1. วัตถุประสงค์ของพื้นที่บริการ',
        body: 'PloiJai (ปล่อยใจ) จัดทำขึ้นเพื่อเป็นพื้นที่พูดคุยระบายความรู้สึกและรับฟังอย่างเข้าใจแบบนิรนาม 1 ต่อ 1 โดยผู้ใช้ทั่วไป มิใช่บริการให้คำปรึกษาทางการแพทย์ จิตเวช หรือฉุกเฉิน',
      },
      {
        heading: '2. มารยาทและข้อห้ามในการสนทนา',
        body: 'ห้ามใช้ถ้อยคำคุกคาม ดูหมิ่น ล่วงละเมิดทางเพศ ยุยงให้ทำร้ายตนเอง ขอข้อมูลส่วนบุคคล นัดพบภายนอก หรือส่งข้อความโฆษณาเชิงพาณิชย์ทุกรูปแบบ',
      },
      {
        heading: '3. การรักษาความลับของคู่สนทนา',
        body: 'ห้ามบันทึกภาพหน้าจอ คัดลอก หรือนำเนื้อหาบทสนทนาของคู่สนทนาไปเผยแพร่ต่อในพื้นที่สาธารณะโดยเด็ดขาด เพื่อให้ทุกคนรู้สึกปลอดภัยในการเปิดใจ',
      },
      {
        heading: '4. สิทธิในการระงับการเข้าถึง',
        body: 'ผู้ดูแลระบบขอสงวนสิทธิ์ในการระงับหรือจำกัดการเข้าถึงอุปกรณ์หรือเครือข่ายที่ฝ่าฝืนเงื่อนไขการใช้งานทันทีโดยไม่ต้องแจ้งให้ทราบล่วงหน้า เพื่อรักษาความปลอดภัยของพื้นที่ส่วนรวม',
      },
    ],
  },
  privacy: {
    badge: 'Privacy Policy',
    title: 'นโยบายความเป็นส่วนตัว (Privacy Policy)',
    updatedAt: 'อัปเดตล่าสุด: 1 ธันวาคม 2026',
    sections: [
      {
        heading: '1. การใช้งานแบบนิรนามโดยไม่ต้องสมัครสมาชิก',
        body: 'PloiJai ไม่ขอชื่อจริง อีเมล เบอร์โทรศัพท์ หรือบัญชีโซเชียลใดๆ ระบบสร้างเฉพาะรหัสอุปกรณ์นิรนามชั่วคราวและแฮชของ IP เพื่อป้องกันการก่อกวนและสแปมเท่านั้น โดยไม่แสดงข้อมูลใดๆ ให้คู่สนทนาเห็น',
      },
      {
        heading: '2. ข้อความสนทนาแบบชั่วคราว (Ephemeral Messages)',
        body: 'ข้อความในห้องแชทถูกใช้ส่งต่อเฉพาะขณะสนทนา และจะถูกลบออกจากฐานข้อมูลทันทีเมื่อห้องถูกปิดลง ส่วนโหมดปล่อยลอยฟ้าไม่ส่งข้อมูลใดๆ ขึ้นเซิร์ฟเวอร์เลย',
      },
      {
        heading: '3. การจัดเก็บสถานะในเบราว์เซอร์',
        body: 'เว็บไซต์ใช้เฉพาะ localStorage และ sessionStorage ที่จำเป็นต่อการรักษาการเชื่อมต่อห้องสนทนาและรหัสอุปกรณ์นิรนาม ไม่มีการฝังคุกกี้โฆษณาติดตามพฤติกรรมข้ามเว็บไซต์',
      },
      {
        heading: '4. การเปิดเผยข้อมูลต่อบุคคลภายนอก',
        body: 'PloiJai ไม่จำหน่าย แลกเปลี่ยน หรือเปิดเผยข้อมูลส่วนบุคคลของผู้ใช้งานให้แก่บุคคลภายนอก เว้นแต่เป็นไปตามที่กฎหมายกำหนด',
      },
    ],
  },
};

export default function LegalPage({ docType = 'tos' }) {
  const doc = DOCUMENTS[docType] || DOCUMENTS.tos;
  const iconId = docType === 'privacy' ? 'solar:shield-check-bold-duotone' : 'solar:document-text-bold-duotone';

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <Navbar />

      <main className="safe-x mx-auto w-full max-w-3xl flex-1 py-8 sm:py-12">
        <article className="glass-card p-6 sm:p-10 space-y-6">
          <div className="border-b border-white/10 pb-5 space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D6C2FF]/30 bg-[#D6C2FF]/10 px-3 py-1 text-xs text-[#D6C2FF]">
              <Icon icon={iconId} className="h-4 w-4" />
              <span>{doc.badge}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#FAF7FF]">{doc.title}</h1>
            <p className="text-xs text-[#DCD2F5]">{doc.updatedAt}</p>
          </div>

          <div className="space-y-5">
            {doc.sections.map((sec) => (
              <section key={sec.heading} className="space-y-1.5">
                <h2 className="text-base sm:text-lg font-semibold text-[#D6C2FF]">{sec.heading}</h2>
                <p className="text-sm leading-relaxed text-[#DCD2F5]">{sec.body}</p>
              </section>
            ))}
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
