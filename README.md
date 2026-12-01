# PloiJai (ปล่อยใจ)

พื้นที่ปลอดภัยสำหรับการระบายความในใจและรับฟังแบบนิรนาม 1 ต่อ 1 (Zero-Login Anonymous Peer Support) ในบรรยากาศ Twilight Lilac Dusk พร้อมเสียงฝนและ Lofi สังเคราะห์ผ่าน Web Audio API

## Tech Stack
- **Frontend:** React 19, Vite 6, Tailwind CSS v4, React Router v7 (View Transitions), Iconify (`solar:*-bold-duotone`)
- **Backend:** PHP 8 + PDO MySQL (`php-api/`)
- **Database:** MySQL / MariaDB (`ploijai_db`, `utf8mb4_unicode_ci`) — ใช้งานผ่าน XAMPP / phpMyAdmin ได้ทันที
- **Privacy:** ไม่ต้องสมัครสมาชิก/ไม่เก็บอีเมล ข้อความใน `chat_messages` ถูกลบถาวรทันทีเมื่อปิดห้องสนทนา

## วิธีรันพัฒนาในเครื่อง (XAMPP)
1. เปิด **Apache** และ **MySQL** ใน XAMPP Control Panel
2. ติดตั้งแพ็กเกจ frontend:
   ```bash
   npm install
   ```
3. สร้างไฟล์ลับ `php-api/config.local.php` โดยคัดลอกจาก `php-api/config.local.example.php` และตั้ง `admin_passcode`
4. รันหลังบ้าน PHP + หน้าเว็บ Vite:
   ```bash
   npm run php:server
   npm run dev
   ```
   *(ฐานข้อมูล `ploijai_db` และตารางทั้ง 6 ตารางจะถูกสร้างอัตโนมัติใน MySQL เมื่อมีการเรียก API ครั้งแรก หรือ import จาก `php-api/schema.sql` ผ่าน phpMyAdmin ได้เช่นกัน)*

## วิธี Deploy ลง XAMPP Apache (`http://localhost/ploijai/`)
```bash
npm run deploy:xampp
```

## การทดสอบ (End-to-End Test กับ PHP + MySQL จริง)
```bash
npm test
```

## การนำขึ้น Hosting / VPS จริง
1. Import `php-api/schema.sql` ลงฐานข้อมูล MySQL บนโฮสต์
2. อัปโหลดไฟล์ใน `dist/` (บิลด์ด้วย `npm run build`) และโฟลเดอร์ `php-api/` พร้อม `.htaccess`
3. สร้าง `php-api/config.local.php` (จาก `config.local.example.php`) แล้วใส่ `db_host`, `db_user`, `db_pass`, `admin_passcode` และ `allowed_origins` จริง
4. เปิด HTTPS (SSL) บนโดเมนจริง
