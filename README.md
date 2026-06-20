# 🍃 ลานะ (LA-NA) - ระบบลางานออนไลน์และอนุมัติผ่าน LINE

ระบบลางานออนไลน์สำหรับ **บริษัท ชิแชม สแตนลี่ กรุ๊ป จำกัด** (Shisham Stanley Group Co., Ltd.) ที่ช่วยให้พนักงานสามารถยื่นใบลา ตรวจสอบวันลาคงเหลือ และรับสิทธิ์การอนุมัติใบลา 1 ระดับผ่าน LINE Bot พร้อมสร้างไฟล์เอกสารใบลา PDF สวยงามแบบอัตโนมัติเพื่อจัดเก็บลง Google Drive

---

## 🌟 ฟีเจอร์หลัก (Key Features)
1. **พอร์ทัลพนักงาน (Employee Portal)**: ค้นหาและดูสิทธิ์วันลาคงเหลือของพนักงานแต่ละคน (SSG001 - SSG030) แบบเรียลไทม์
2. **คำนวณวันลาคงเหลืออัตโนมัติ**: จัดการสิทธิ์การลาตามกฎหมายไทย (ลาป่วย, ลากิจ, ลาพักร้อน, ลาคลอด, ลาบวช) รองรับการลาครึ่งวัน (เช้า/บ่าย)
3. **แจ้งเตือนและอนุมัติผ่าน LINE**: ส่ง Flex Message ขออนุมัติการลาไปยังผู้จัดการเพื่อกดปุ่มอนุมัติหรือปฏิเสธได้ทันที
4. **สรุปแดชบอร์ด (Dashboard)**: แสดงสถิติภาพรวมผู้ลางานวันนี้, ปฏิทินวันลา, และกราฟแยกประเภทการลาแบบ Real-time
5. **สร้างเอกสาร PDF อัตโนมัติ**: มีหัวกระดาษเป็นโลโก้ของบริษัท ชื่อ รายละเอียดครบถ้วน และส่งอัปโหลดเข้า Google Drive ทันทีที่ผู้จัดการอนุมัติ
6. **LINE & Google Drive Simulator Sandbox**: หน้าจอมีโทรศัพท์จำลองระบบแชทของ LINE เพื่อส่งข้อความยื่นใบลา และปุ่มอนุมัติเพื่อทดลองใช้ระบบและดูการออก PDF ได้ทันทีโดยไม่ต้องตั้งค่าคีย์ตั้งต้น!

---

## 🛠️ โครงสร้างเทคโนโลยีที่ใช้ (Tech Stack)
- **Frontend**: HTML5, Vanilla CSS (Premium Glassmorphism), Javascript (Chart.js, Boxicons)
- **Backend**: Cloudflare Pages Functions (Serverless V8 Engine)
- **PDF Generation**: `pdf-lib` และ `@pdf-lib/fontkit` (ดึงฟอนต์ Sarabun เพื่อให้แสดงผลภาษาไทยได้อย่างถูกต้องใน PDF)
- **Database**: Cloudflare KV (Key-Value Store)
- **Cloud Infrastructure & Hosting**: Cloudflare Pages & GitHub

---

## 🚀 ขั้นตอนการจัดเก็บบน GitHub และอัปโหลดไปยัง Cloudflare Pages

### ขั้นตอนที่ 1: ผลักดันโค้ด (Push) ขึ้น GitHub
1. เปิด Git Bash หรือ Terminal ในโฟลเดอร์โครงการนี้
2. สร้าง Repository ใหม่บน GitHub และรันคำสั่ง:
   ```bash
   git init
   git add .
   git commit -m "Initial commit - La-Na System"
   git branch -M main
   git remote add origin <ลิงก์-github-repo-ของคุณ>
   git push -u origin main
   ```

### ขั้นตอนที่ 2: ตั้งค่าหน้าเว็บ Cloudflare Pages
1. เข้าไปที่บัญชี [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. ไปที่เมนู **Workers & Pages** -> คลิก **Create Application** -> แท็บ **Pages** -> เลือก **Connect to Git**
3. เลือกบัญชี GitHub และเลือก Repository โครงการนี้
4. ในส่วน **Build settings**:
   - **Framework preset**: `None`
   - **Build command**: (ปล่อยว่างไว้)
   - **Build output directory**: `public`
5. กด **Save and Deploy** หน้าเว็บจะถูก Deploy ไปยัง Subdomain เช่น `https://la-na.pages.dev` ทันที!

### ขั้นตอนที่ 3: เปิดใช้งานฐานข้อมูล Cloudflare KV (ฐานข้อมูลฟรี)
1. ใน Cloudflare Dashboard ไปที่ **Workers & Pages** -> คลิก **KV** -> คลิก **Create Namespace**
2. ตั้งชื่อ Namespace ว่า `LANA_DB`
3. ไปที่โครงการ Pages ที่เราเพิ่ง Deploy -> คลิกแท็บ **Settings** -> เมนู **Functions**
4. เลื่อนลงมาที่หัวข้อ **KV namespace bindings** -> คลิก **Add binding**
   - **Variable name**: `LANA_DB`
   - **KV namespace**: เลือก namespace `LANA_DB` ที่คุณเพิ่งสร้างขึ้น
5. กดบันทึก (Save) และคลิก **Redeploy** โครงการอีกครั้ง เพื่อให้ระบบจำลองข้อมูลพนักงาน SSG001 - SSG030 ไปยังฐานข้อมูล KV อัตโนมัติ

---

## 📂 การเชื่อมต่อ Google Drive (เพื่อเก็บไฟล์ PDF ใบลา)
ระบบนี้ถูกผูกเข้ากับลิงก์ Google Drive ของคุณโดยค่าเริ่มต้น:
[โฟลเดอร์ Google Drive เก็บเอกสารใบลา](https://drive.google.com/drive/folders/1nHWVRaEmpCqTt5PzCwgPYIKJCVlk_Uye?usp=sharing)
*(ID โฟลเดอร์: `1nHWVRaEmpCqTt5PzCwgPYIKJCVlk_Uye`)*

### ขั้นตอนการตั้งค่าเชื่อมโยงสิทธิ์:
1. ไปที่ [Google Cloud Console](https://console.cloud.google.com/)
2. สร้างโปรเจกต์ใหม่และเปิดใช้งาน **Google Drive API**
3. ไปที่เมนู **IAM & Admin** -> **Service Accounts** -> คลิก **Create Service Account**
4. ดาวน์โหลดคีย์ข้อมูลส่วนตัวในรูปแบบไฟล์ **JSON**
5. เปิดไฟล์ JSON และคัดลอกข้อมูลสองส่วนนี้:
   - `client_email` (อีเมล Service Account)
   - `private_key` (คีย์ส่วนตัวขึ้นต้นด้วย `-----BEGIN PRIVATE KEY-----`)
6. นำอีเมล `client_email` ไป **กดแชร์สิทธิ์ (Share)** ที่โฟลเดอร์ Google Drive ของคุณ ให้เป็นระดับผู้แก้ไข **(Editor)** เพื่อให้บอทส่งไฟล์ได้
7. เข้าไปที่หน้าเว็บบอร์ดระบบลางานในเมนู **"ตั้งค่าระบบ" (Settings)** และนำค่าทั้งสองไปกรอกในช่องตั้งค่า Google Drive และกดบันทึก

---

## 💬 การเชื่อมต่อ LINE Messaging API (ไลน์แชทบอท)
หากต้องการเชื่อมต่อระบบลางานกับ LINE Official Account (บอท) ของจริง:
1. สมัครหรือเข้าใช้งาน [LINE Developers Console](https://developers.line.biz/)
2. สร้าง Provider และสร้างแชนแนลใหม่ประเภท **Messaging API**
3. ในแท็บ Messaging API ของ LINE Console:
   - คัดลอก **Channel Access Token (Long-lived)**
   - คัดลอก **Channel Secret** (ที่แท็บ Basic Settings)
4. นำ URL หน้าเว็บบน Cloudflare Pages ของคุณตามด้วย `/api/webhook` ไปใส่ในช่อง **Webhook URL** ใน LINE Developers (ตัวอย่าง: `https://la-na.pages.dev/api/webhook`) และกดเปิดสวิตช์ **Use Webhook**
5. นำ Token และ Secret ไปกรอกในเมนู **"ตั้งค่าระบบ"** ในหน้าระบบลางาน และกดบันทึก

---

## 📈 วิธีทดสอบผ่านระบบจำลอง (Simulator Sandbox)
โดยไม่ต้องตั้งค่า API Key จริง คุณก็สามารถทดสอบ Flow ได้ง่ายๆ:
1. ไปที่แท็บ **"พอร์ทัลพนักงาน"**
2. เลือกพนักงานรหัส `SSG005 นายพัชศร นิ่มนาง` (หรือคนอื่นๆ)
3. ยื่นลางาน กรอกเหตุผล เช่น "ปวดหัวตัวร้อน" แล้วคลิกส่งใบลา
4. ระบบจะส่งเสียงแจ้งเตือนและสลับหน้าต่างไปยังแท็บ **"LINE จำลอง"** ด้านขวามือ คุณจะเห็นการ์ดขออนุมัติยื่นลาปรากฏขึ้นบน LINE ทันที
5. ในฐานะผู้จัดการ ให้คลิกปุ่ม **"อนุมัติ"** บนการ์ด
6. ดูผลลัพธ์ในหน้าแดชบอร์ดหลัก ประวัติการลาของพนักงานจะอัปเดตและสามารถคลิกดาวน์โหลดเอกสาร PDF เพื่อดูความสวยงามได้ทันที!
