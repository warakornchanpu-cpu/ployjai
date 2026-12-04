# PloiJai (ปล่อยใจ)

พื้นที่ปลอดภัยสำหรับระบายความในใจและรับฟังแบบนิรนาม 1 ต่อ 1 ไม่ต้องสมัครสมาชิก ไม่มีโฆษณา ข้อความและคลิปเสียง (สูงสุด 30 วินาที) จะถูกลบออกจากระบบทันทีเมื่อจบการสนทนา

- **Frontend:** Pure HTML5 + Pure CSS3 + Pure Vanilla JavaScript (ไม่ต้องใช้ Node.js, React หรือ Build Step)
- **Backend:** PHP 8 + PDO MySQL / MariaDB (`php-api/`)

## โครงสร้างโฟลเดอร์ (Folder Structure)

```text
ployjai/
├── index.html               # หน้าแรก (เลือกบทบาท, อารมณ์, แมวเพื่อนยามค่ำคืน, ปล่อยลอยฟ้า)
├── prechat.html             # หน้าคิวจับคู่ 1 ต่อ 1 และคู่มือผู้รับฟัง
├── chat.html                # ห้องสนทนา (ข้อความ, ส่งกอด/ตบบ่า, คำทักทายตามอารมณ์, คลิปเสียง 30 วิ)
├── faq.html                 # คำถามที่พบบ่อย
├── support.html             # สนับสนุนเรา (กสิกรไทย + PromptPay QR)
├── about.html               # เกี่ยวกับ PloiJai
├── contact.html             # ติดต่อเรา (อีเมล + Facebook Page)
├── terms.html               # เงื่อนไขการใช้งาน
├── privacy.html             # นโยบายความเป็นส่วนตัว
├── admin.html               # หน้าผู้ดูแลระบบ (Moderation Console)
├── 404.html                 # หน้าไม่พบข้อมูล
├── .htaccess                # Clean URLs + ส่งต่อ /api/* ไปยัง php-api/index.php + ป้องกันไฟล์ลับ
├── manifest.webmanifest     # ตั้งค่า PWA
│
├── assets/
│   ├── css/
│   │   └── style.css        # สไตล์ธีม Twilight Lilac Dusk ทั้งเว็บในไฟล์เดียว
│   ├── js/
│   │   ├── common.js        # Navbar, Footer, Vent-to-Void, ระบบเสียง Web Audio (ฝน/Lofi/กระดิ่ง)
│   │   ├── chat-client.js   # ตัวเชื่อมต่อ PHP API, จัดการคิว, Polling และอัปโหลดคลิปเสียง
│   │   ├── home.js          # โค้ดควบคุมหน้าแรก
│   │   ├── prechat.js       # โค้ดควบคุมหน้าคิวจับคู่
│   │   ├── chat.js          # โค้ดควบคุมห้องสนทนา
│   │   └── admin.js         # โค้ดควบคุมหน้าผู้ดูแลระบบ
│   └── images/              # โลโก้, ไอคอน, ภาพแมว, QR PromptPay
│
├── php-api/                 # หลังบ้าน PHP 8 + MySQL (PDO)
│   ├── index.php            # REST API ทั้งหมด (Queue, Match, Chat, Voice, Report, Admin)
│   ├── db.php               # เชื่อมต่อ MySQL + Retry อัตโนมัติ
│   ├── config.php           # โหลดค่าตั้งค่าจาก config.local.php / Environment
│   ├── config.local.example.php # ตัวอย่างไฟล์ตั้งค่าฐานข้อมูลและรหัสแอดมิน
│   ├── schema.sql           # โครงสร้างตาราง MySQL ทั้ง 7 ตาราง
│   └── .htaccess            # บล็อกการเข้าถึงไฟล์ config/schema/voice_tmp โดยตรง
│
└── scripts/
    ├── deploy-xampp.ps1     # คัดลอกไปรันบน XAMPP (http://localhost/ploijai/) ทันที
    └── package-hosting.ps1  # แพ็กเป็น ZIP สำหรับอัปโหลดขึ้น Shared Hosting (DirectAdmin/cPanel)
```

## วิธีรันบนเครื่อง (XAMPP)

1. สร้างฐานข้อมูล `ploijai` ใน phpMyAdmin แล้วนำเข้าไฟล์ `php-api/schema.sql`
2. คัดลอก `php-api/config.local.example.php` เป็น `php-api/config.local.php` และใส่รหัสผ่านฐานข้อมูล + `ADMIN_PASSCODE`
3. รันสคริปต์:
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\deploy-xampp.ps1
   ```
4. เปิดเบราว์เซอร์ไปที่ `http://localhost/ploijai/`

## วิธีอัปโหลดขึ้น Shared Hosting (DirectAdmin / cPanel)

1. รันสคริปต์สร้างไฟล์ ZIP (ไม่ต้องรัน `npm` ใดๆ):
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\package-hosting.ps1
   ```
2. อัปโหลด `ploijai-hosting-upload.zip` ไปแตกใน `public_html/`
3. ตั้งค่า `php-api/config.local.php` ให้ตรงกับฐานข้อมูล MySQL ของโฮสต์
