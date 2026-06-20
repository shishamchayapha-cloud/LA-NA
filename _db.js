// Default Employee List (SSG001 - SSG030)
const DEFAULT_EMPLOYEES = [
  { id: "SSG001", name: "นายอภิชาติ เด่นดวง", position: "กรรมการผู้จัดการ", department: "บริหาร", email: "apichat@shisham-stanley.com" },
  { id: "SSG002", name: "นางสาวนภาลักษณ์ วงศ์ดี", position: "ผู้จัดการฝ่ายบุคคล", department: "ทรัพยากรบุคคล", email: "naphalak@shisham-stanley.com" },
  { id: "SSG003", name: "นายสมชาย ดีงาม", position: "ผู้จัดการฝ่ายผลิต", department: "การผลิต", email: "somchai@shisham-stanley.com" },
  { id: "SSG004", name: "นางสาวสมศรี รักษ์ดี", position: "เจ้าหน้าที่ฝ่ายบัญชี", department: "บัญชีและการเงิน", email: "somsri@shisham-stanley.com" },
  { id: "SSG005", name: "นายพัชศร นิ่มนาง", position: "วิศวกรฝ่ายผลิต", department: "การผลิต", email: "phatsorn@shisham-stanley.com" },
  { id: "SSG006", name: "นายอนันต์ ศรีสุข", position: "หัวหน้าชุดฝ่ายผลิต", department: "การผลิต", email: "anan@shisham-stanley.com" },
  { id: "SSG007", name: "นางสาวพรเพ็ญ แก้วดี", position: "เจ้าหน้าที่ควบคุมคุณภาพ", department: "ควบคุมคุณภาพ", email: "pornpen@shisham-stanley.com" },
  { id: "SSG008", name: "นายวิทยา รักเรียน", position: "วิศวกรวิจัยและพัฒนา", department: "วิจัยและพัฒนา", email: "wittaya@shisham-stanley.com" },
  { id: "SSG009", name: "นางสาวจิราภรณ์ มาดี", position: "เจ้าหน้าที่จัดซื้อ", department: "จัดซื้อ", email: "jiraporn@shisham-stanley.com" },
  { id: "SSG010", name: "นายสุรชัย เจริญรุ่ง", position: "เจ้าหน้าที่คลังสินค้า", department: "คลังสินค้าและโลจิสติกส์", email: "surachai@shisham-stanley.com" },
  { id: "SSG011", name: "นางสาวกนกวรรณ ปิ่นแก้ว", position: "เจ้าหน้าที่บุคคล", department: "ทรัพยากรบุคคล", email: "kanokwan@shisham-stanley.com" },
  { id: "SSG012", name: "นายเกียรติศักดิ์ มีชัย", position: "วิศวกรซ่อมบำรุง", department: "ซ่อมบำรุง", email: "kiattisak@shisham-stanley.com" },
  { id: "SSG013", name: "นางสาวชลทิชา สายน้ำ", position: "เจ้าหน้าที่ประสานงานฝ่ายขาย", department: "ฝ่ายขายและการตลาด", email: "chonticha@shisham-stanley.com" },
  { id: "SSG014", name: "นายณัฐพล ทองดี", position: "เจ้าหน้าที่ฝ่ายเทคโนโลยีสารสนเทศ", department: "ไอที", email: "nattapol@shisham-stanley.com" },
  { id: "SSG015", name: "นางสาวดวงใจ จิตซื่อ", position: "เจ้าหน้าที่ธุรการฝ่ายผลิต", department: "การผลิต", email: "duangjai@shisham-stanley.com" },
  { id: "SSG016", name: "นายทรงพล พลูผล", position: "เจ้าหน้าที่วางแผนการผลิต", department: "วางแผนการผลิต", email: "songpol@shisham-stanley.com" },
  { id: "SSG017", name: "นางสาวธนพร พรประเสริฐ", position: "เจ้าหน้าที่บัญชีลูกหนี้", department: "บัญชีและการเงิน", email: "thanaporn@shisham-stanley.com" },
  { id: "SSG018", name: "นายธีรเดช ตั้งมั่น", position: "เจ้าหน้าที่คลังสินค้า", department: "คลังสินค้าและโลจิสติกส์", email: "theeradech@shisham-stanley.com" },
  { id: "SSG019", name: "นางสาวนันท์นภัส ใจดี", position: "เจ้าหน้าที่จัดซื้อต่างประเทศ", department: "จัดซื้อ", email: "nannaphat@shisham-stanley.com" },
  { id: "SSG020", name: "นายประพันธ์ สุขเจริญ", position: "พนักงานขับรถขนส่ง", department: "คลังสินค้าและโลจิสติกส์", email: "prapan@shisham-stanley.com" },
  { id: "SSG021", name: "นางสาวปรียาภรณ์ อุ่นเรือน", position: "เจ้าหน้าที่ประชาสัมพันธ์", department: "ทรัพยากรบุคคล", email: "preeyaporn@shisham-stanley.com" },
  { id: "SSG022", name: "นายปิยะพงษ์ วงศ์สว่าง", position: "ช่างไฟฟ้า", department: "ซ่อมบำรุง", email: "piyapong@shisham-stanley.com" },
  { id: "SSG023", name: "นางสาวพัชราภรณ์ เรืองรุ่ง", position: "เจ้าหน้าที่ประกันคุณภาพ", department: "ควบคุมคุณภาพ", email: "patcharaporn@shisham-stanley.com" },
  { id: "SSG024", name: "นายพีรพล พลเยี่ยม", position: "พนักงานฝ่ายผลิต", department: "การผลิต", email: "peerapol@shisham-stanley.com" },
  { id: "SSG025", name: "นางสาวภัทรวดี ดีใจ", position: "เจ้าหน้าที่ฝ่ายขาย", department: "ฝ่ายขายและการตลาด", email: "phattarawadee@shisham-stanley.com" },
  { id: "SSG026", name: "นายมนัส คงทน", position: "พนักงานรักษาความปลอดภัย", department: "ธุรการทั่วไป", email: "manas@shisham-stanley.com" },
  { id: "SSG027", name: "นางสาวศิริพร อรุณงาม", position: "พนักงานแม่บ้าน", department: "ธุรการทั่วไป", email: "siriporn@shisham-stanley.com" },
  { id: "SSG028", name: "นายสรวิชญ์ เก่งกล้า", position: "วิศวกรควบคุมระบบ", department: "ไอที", email: "sorawit@shisham-stanley.com" },
  { id: "SSG029", name: "นางสาวสุภัทรา ชื่นใจ", position: "เจ้าหน้าที่การเงิน", department: "บัญชีและการเงิน", email: "supattra@shisham-stanley.com" },
  { id: "SSG030", name: "นายอภิสิทธิ์ รักชาติ", position: "เจ้าหน้าที่ความปลอดภัย (จป.วิชาชีพ)", department: "ทรัพยากรบุคคล", email: "apisit@shisham-stanley.com" }
].map(emp => ({
  ...emp,
  leave_balances: {
    sick: 30,      // ลาป่วย (วัน)
    personal: 6,  // ลากิจ (วัน)
    annual: 6,    // ลาพักร้อน (วัน)
    maternity: 98, // ลาคลอด (วัน)
    ordination: 120 // ลาบวช (วัน)
  }
}));

// Default Leave History
const DEFAULT_LEAVES = [
  {
    id: "LV-20260620-001",
    employee_id: "SSG005",
    employee_name: "นายพัชศร นิ่มนาง",
    position: "วิศวกรฝ่ายผลิต",
    department: "การผลิต",
    leave_type: "sick", // ลาป่วย
    start_date: "2026-06-20",
    start_time: "08:00",
    end_date: "2026-06-20",
    end_time: "17:00",
    duration_days: 1.0,
    is_half_day: false,
    half_day_type: "",
    reason: "ไข้หวัดใหญ่ ปวดศีรษะ ตัวร้อน",
    status: "approved",
    submitted_at: "2026-06-20T08:15:00Z",
    approved_at: "2026-06-20T08:30:00Z",
    approver: "นางสาวนภาลักษณ์ วงศ์ดี",
    pdf_drive_id: "1nHWVRaEmpCqTt5PzCwgPYIKJCVlk_Uye" // Mock drive folder link or file ID
  },
  {
    id: "LV-20260618-001",
    employee_id: "SSG003",
    employee_name: "นายสมชาย ดีงาม",
    position: "ผู้จัดการฝ่ายผลิต",
    department: "การผลิต",
    leave_type: "annual", // ลาพักร้อน
    start_date: "2026-06-18",
    start_time: "08:00",
    end_date: "2026-06-19",
    end_time: "17:00",
    duration_days: 2.0,
    is_half_day: false,
    half_day_type: "",
    reason: "ธุระส่วนตัว พักผ่อนกับครอบครัว",
    status: "approved",
    submitted_at: "2026-06-15T09:00:00Z",
    approved_at: "2026-06-15T10:30:00Z",
    approver: "นายอภิชาติ เด่นดวง",
    pdf_drive_id: ""
  },
  {
    id: "LV-20260620-002",
    employee_id: "SSG012",
    employee_name: "นายเกียรติศักดิ์ มีชัย",
    position: "วิศวกรซ่อมบำรุง",
    department: "ซ่อมบำรุง",
    leave_type: "personal", // ลากิจ
    start_date: "2026-06-20",
    start_time: "13:00",
    end_date: "2026-06-20",
    end_time: "17:00",
    duration_days: 0.5,
    is_half_day: true,
    half_day_type: "afternoon",
    reason: "ติดต่อราชการสำนักงานที่ดิน",
    status: "pending",
    submitted_at: "2026-06-20T09:00:00Z",
    approved_at: null,
    approver: null,
    pdf_drive_id: ""
  }
];

export async function getDatabase(env) {
  // If KV is available, retrieve data from KV
  if (env && env.LANA_DB) {
    let employees = await env.LANA_DB.get("employees", { type: "json" });
    let leaves = await env.LANA_DB.get("leaves", { type: "json" });
    let settings = await env.LANA_DB.get("settings", { type: "json" });

    if (!employees || !leaves) {
      // Initialize with default values if empty
      employees = DEFAULT_EMPLOYEES;
      leaves = DEFAULT_LEAVES;
      
      // Update balances for approved leaves
      leaves.forEach(leave => {
        if (leave.status === "approved") {
          const emp = employees.find(e => e.id === leave.employee_id);
          if (emp && emp.leave_balances[leave.leave_type]) {
            emp.leave_balances[leave.leave_type] = Math.max(0, emp.leave_balances[leave.leave_type] - leave.duration_days);
          }
        }
      });

      settings = {
        lineToken: "",
        lineSecret: "9e01d3d6d418d44e3deb25b78b98b1b9",
        googleClientId: "",
        googlePrivateKey: "",
        googleFolderId: "1nHWVRaEmpCqTt5PzCwgPYIKJCVlk_Uye", // User's folder
        companyName: "บริษัท ชิแชม สแตนลี่ กรุ๊ป จำกัด",
        companyAddress: "เลขที่ 71/8 หมู่ที่ 4 ตำบลมาบไผ่ อำเภอบ้านบึง จังหวัดชลบุรี 20170",
        companyTaxId: "0205556012065",
        companyPhones: "038190427, 0840846931, 0847527790"
      };

      await env.LANA_DB.put("employees", JSON.stringify(employees));
      await env.LANA_DB.put("leaves", JSON.stringify(leaves));
      await env.LANA_DB.put("settings", JSON.stringify(settings));
    }
    return { employees, leaves, settings };
  } else {
    // Return memory-based database for development fallback
    if (!globalThis.__LANA_DB__) {
      const employees = JSON.parse(JSON.stringify(DEFAULT_EMPLOYEES));
      const leaves = JSON.parse(JSON.stringify(DEFAULT_LEAVES));
      
      // Update balances for approved leaves
      leaves.forEach(leave => {
        if (leave.status === "approved") {
          const emp = employees.find(e => e.id === leave.employee_id);
          if (emp && emp.leave_balances[leave.leave_type]) {
            emp.leave_balances[leave.leave_type] = Math.max(0, emp.leave_balances[leave.leave_type] - leave.duration_days);
          }
        }
      });

      globalThis.__LANA_DB__ = {
        employees,
        leaves,
        settings: {
          lineToken: "",
          lineSecret: "9e01d3d6d418d44e3deb25b78b98b1b9",
          googleClientId: "",
          googlePrivateKey: "",
          googleFolderId: "1nHWVRaEmpCqTt5PzCwgPYIKJCVlk_Uye",
          companyName: "บริษัท ชิแชม สแตนลี่ กรุ๊ป จำกัด",
          companyAddress: "เลขที่ 71/8 หมู่ที่ 4 ตำบลมาบไผ่ อำเภอบ้านบึง จังหวัดชลบุรี 20170",
          companyTaxId: "0205556012065",
          companyPhones: "038190427, 0840846931, 0847527790"
        }
      };
    }
    return globalThis.__LANA_DB__;
  }
}

export async function saveDatabase(env, data) {
  if (env && env.LANA_DB) {
    if (data.employees) await env.LANA_DB.put("employees", JSON.stringify(data.employees));
    if (data.leaves) await env.LANA_DB.put("leaves", JSON.stringify(data.leaves));
    if (data.settings) await env.LANA_DB.put("settings", JSON.stringify(data.settings));
  } else {
    if (data.employees) globalThis.__LANA_DB__.employees = data.employees;
    if (data.leaves) globalThis.__LANA_DB__.leaves = data.leaves;
    if (data.settings) globalThis.__LANA_DB__.settings = data.settings;
  }
  return true;
}
