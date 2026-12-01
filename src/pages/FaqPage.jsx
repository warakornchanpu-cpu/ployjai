import React, { useState } from 'react';
import { Icon } from '@iconify/react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const FAQ_ITEMS = [
  {
    q: 'คู่สนทนาจะรู้ไหมว่าเราเป็นใคร หรือเห็นอีเมล Google ของเราไหม?',
    a: 'ไม่เห็นเด็ดขาดครับ ระบบใช้ Google Sign-In เพื่อป้องกันบอทและการกระทำผิดกฎเท่านั้น ในห้องแชทระบบจะสุ่มชื่อนามแฝงแนว Lofi (เช่น แมวดำริมหน้าต่าง) ให้ใหม่ทุกครั้ง และไม่เปิดเผยชื่อหรืออีเมลของคุณ',
  },
  {
    q: 'เมื่อกด "ปิดห้องสนทนา" แล้ว จะกลับมาอ่านข้อความเดิมได้ไหม?',
    a: 'ไม่ได้ครับ เพื่อความเป็นส่วนตัวสูงสุด ทันทีที่ฝ่ายใดฝ่ายหนึ่งกดยืนยันปิดห้องสนทนา ห้องนั้นจะถูกปิดถาวรและไม่เก็บประวัติแชทย้อนหลังให้เปิดดูอีก',
  },
  {
    q: 'ระบบจัดคิวจับคู่ทำงานอย่างไร?',
    a: 'ทำงานแบบมาก่อนได้จับคู่ก่อน (FIFO) แยกระหว่างฝั่ง "ผู้ระบาย" และ "ผู้รับฟัง" คุณสามารถเปิดเสียงแจ้งเตือนในหน้ารอคิวไว้ได้ ทันทีที่จับคู่สำเร็จจะมีเสียงเตือนเบาๆ และพาเข้าห้องอัตโนมัติ',
  },
  {
    q: 'โหมด "ปล่อยลอยฟ้า (Vent to the Void)" ต่างจากห้องสนทนาอย่างไร?',
    a: 'เป็นพื้นที่สำหรับวันที่คุณยังไม่อยากพูดคุยโต้ตอบกับใคร แต่อยากพิมพ์ระบายความอึดอัดออกมาแล้วปล่อยให้ข้อความค่อยๆ ลอยหายขึ้นไปบนท้องฟ้าโดยไม่มีการบันทึกข้อมูลลงเซิร์ฟเวอร์',
  },
  {
    q: 'หากอินเทอร์เน็ตหลุดระหว่างคุย ต้องทำอย่างไร?',
    a: 'หากสัญญาณสะดุดชั่วคราวและคุณยังไม่ได้กดปุ่มปิดห้อง ระบบจะพยายามเชื่อมต่อกลับเข้าห้องสนทนาเดิมให้อัตโนมัติ แนะนำว่าอย่าเพิ่งกดรีเฟรชหรือปิดแท็บเบราว์เซอร์ครับ',
  },
  {
    q: 'มารยาทและกฎเหล็กของการใช้งาน PloiJai มีอะไรบ้าง?',
    a: 'ห้ามคุกคามทางเพศ ห้ามใช้ถ้อยคำด่าทอซ้ำเติม ห้ามขอข้อมูลส่วนตัวหรือนัดพบภายนอก และห้ามโฆษณาขายสินค้า หากพบพฤติกรรมไม่เหมาะสมสามารถกดปิดห้องสนทนาได้ทันที',
  },
];

export default function FaqPage() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <Navbar />

      <main className="safe-x mx-auto w-full max-w-3xl flex-1 py-8 sm:py-12">
        <div className="mb-8 text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D6C2FF]/18 text-[#D6C2FF]">
            <Icon icon="solar:question-circle-bold-duotone" className="h-7 w-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#FAF7FF]">คำถามที่พบบ่อย (FAQ)</h1>
          <p className="text-sm text-[#DCD2F5]">
            รวมข้อสงสัยเกี่ยวกับความเป็นส่วนตัว วิธีใช้งาน และกติกาการดูแลพื้นที่ปลอดภัยร่วมกัน
          </p>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q} className="glass-card overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 sm:px-6 py-4 text-left cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-medium text-[#FAF7FF]">{item.q}</span>
                  <Icon
                    icon="solar:alt-arrow-down-bold-duotone"
                    className={`h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-[#D6C2FF] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="border-t border-white/10 px-5 sm:px-6 py-4 text-xs sm:text-sm leading-relaxed text-[#DCD2F5]">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      <Footer />
    </div>
  );
}
