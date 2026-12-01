# PloiJai (ปล่อยใจ)

พื้นที่ปลอดภัยสำหรับระบายความในใจและรับฟังแบบนิรนาม 1 ต่อ 1 ในบรรยากาศ Lofi / Pastel Dusk

## รันพัฒนาในเครื่อง (Local Development)

```bash
npm install
npm run server   # รัน Socket.io + SQLite Moderation Server ที่ http://localhost:3001
npm run dev      # รัน Vite Frontend ที่ http://localhost:5173
```

## รันโหมดใช้งานจริงพอร์ตเดียว (Production)

```bash
npm run build
npm start        # เสิร์ฟทั้งหน้าเว็บ (dist/) และ Socket.io ที่พอร์ตเดียว (PORT=3001)
```

## การตั้งค่า `.env` ก่อนเปิดใช้งานจริง

คัดลอก `.env.example` เป็น `.env` แล้วกำหนดค่า:
- `ADMIN_PASSCODE`: รหัสผ่านสำหรับเข้าหน้า `/admin` เพื่อดูรายงานและแบน/ปลดแบนผู้ใช้
- `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `FIREBASE_PROJECT_ID`: เมื่อใส่ครบ ระบบจะเปลี่ยนจากโหมดทดสอบเป็น Google Sign-In จริงพร้อมตรวจลายเซ็น JWT ฝั่งเซิร์ฟเวอร์อัตโนมัติ
