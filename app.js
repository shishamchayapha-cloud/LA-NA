// State Variables
let employeesData = [];
let leavesData = [];
let settingsData = {};
let selectedEmployeeId = "SSG005"; // Default selected employee (Our test case)
let leaveTypeChartInstance = null;

// DOM Elements
const themeToggle = document.getElementById("theme-toggle");
const navItems = document.querySelectorAll(".nav-item");
const tabPanels = document.querySelectorAll(".tab-panel");
const pageTitle = document.getElementById("page-title");
const currentDateTxt = document.getElementById("current-date-txt");

// Initialize application
document.addEventListener("DOMContentLoaded", () => {
  setupTheme();
  setupNavigation();
  setupDateDisplay();
  
  // Load initial settings and data
  loadSettings().then(() => {
    loadData().then(() => {
      initEmployeeDropdown();
      updateDashboardUI();
      updateEmployeePortalUI();
      setupFormListeners();
      setupLineSimulator();
    });
  });
  
  // Set up search filter for dashboard table
  document.getElementById("dashboard-table-search").addEventListener("input", filterDashboardTable);
});

// Setup Light/Dark Theme
function setupTheme() {
  const savedTheme = localStorage.getItem("theme") || "dark";
  if (savedTheme === "dark") {
    document.body.classList.add("dark-mode");
    themeToggle.querySelector(".toggle-circle").style.left = "25px";
  } else {
    document.body.classList.remove("dark-mode");
    themeToggle.querySelector(".toggle-circle").style.left = "3px";
  }
  
  themeToggle.addEventListener("click", () => {
    const isDark = document.body.classList.toggle("dark-mode");
    localStorage.setItem("theme", isDark ? "dark" : "light");
    
    // Toggle active state on icons
    const icons = document.querySelectorAll(".theme-icon");
    icons.forEach(icon => icon.classList.toggle("active"));
    
    // Re-render charts to adjust text color if needed
    if (leaveTypeChartInstance) {
      renderLeaveTypeChart();
    }
  });
}

// Navigation Tabs Router
function setupNavigation() {
  navItems.forEach(item => {
    item.addEventListener("click", (e) => {
      e.preventDefault();
      const tabId = item.getAttribute("data-tab");
      
      // Update active nav link
      navItems.forEach(nav => nav.classList.remove("active"));
      item.classList.add("active");
      
      // Update active tab panel
      tabPanels.forEach(panel => {
        if (panel.id === `${tabId}-tab`) {
          panel.classList.add("active");
        } else {
          panel.classList.remove("active");
        }
      });
      
      // Update page title
      const titles = {
        "dashboard": "สรุปภาพรวมระบบลา",
        "employee-portal": "พอร์ทัลพนักงาน & สิทธิ์การลา",
        "line-simulator": "LINE Notification Sandbox",
        "admin-settings": "ตั้งค่าระบบลางาน"
      };
      pageTitle.innerText = titles[tabId] || "ระบบลางาน ลานะ";
      
      // Refresh page components if needed
      if (tabId === "dashboard") {
        loadData().then(() => updateDashboardUI());
      } else if (tabId === "employee-portal") {
        loadData().then(() => updateEmployeePortalUI());
      }
    });
  });
}

// Format Current Date Display
function setupDateDisplay() {
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  currentDateTxt.innerText = new Date("2026-06-20").toLocaleDateString('th-TH', options);
}

// Load Settings from API
async function loadSettings() {
  try {
    // We try to request local storage settings first as fallback, or configure via API
    const response = await fetch("/api/employees"); // Just to test API status
    if (response.ok) {
      // In wrangler pages, settings are managed inside KV store
      // Since we want config fields prefilled, let's load or save defaults
    }
  } catch (error) {
    console.warn("Could not load settings from server. Running in fallback mode.");
  }
  
  // Setup default/local storage settings
  const localSettings = localStorage.getItem("lana_settings");
  if (localSettings) {
    settingsData = JSON.parse(localSettings);
  } else {
    settingsData = {
      companyName: "บริษัท ชิแชม สแตนลี่ กรุ๊ป จำกัด",
      companyAddress: "เลขที่ 71/8 หมู่ที่ 4 ตำบลมาบไผ่ อำเภอบ้านบึง จังหวัดชลบุรี 20170",
      companyTaxId: "0205556012065",
      companyPhones: "038190427, 0840846931, 0847527790",
      googleFolderId: "1nHWVRaEmpCqTt5PzCwgPYIKJCVlk_Uye",
      googleClientId: "",
      googlePrivateKey: "",
      lineToken: "",
      lineSecret: "9e01d3d6d418d44e3deb25b78b98b1b9"
    };
    localStorage.setItem("lana_settings", JSON.stringify(settingsData));
  }
  
  // Pre-fill Admin Configuration Fields
  document.getElementById("cfg-company-name").value = settingsData.companyName;
  document.getElementById("cfg-company-address").value = settingsData.companyAddress;
  document.getElementById("cfg-company-taxid").value = settingsData.companyTaxId;
  document.getElementById("cfg-company-phones").value = settingsData.companyPhones;
  document.getElementById("cfg-gdrive-folder").value = settingsData.googleFolderId;
  document.getElementById("cfg-gdrive-email").value = settingsData.googleClientId || "";
  document.getElementById("cfg-gdrive-key").value = settingsData.googlePrivateKey || "";
  document.getElementById("cfg-line-token").value = settingsData.lineToken || "";
  document.getElementById("cfg-line-secret").value = settingsData.lineSecret || "";
  
  // Set webhook display based on current window location
  document.getElementById("webhook-url-display").value = `${window.location.origin}/api/webhook`;
}

// Fetch Employees and Leaves Data from API
async function loadData() {
  try {
    const [empRes, leaveRes] = await Promise.all([
      fetch("/api/employees"),
      fetch("/api/leaves")
    ]);
    
    if (empRes.ok && leaveRes.ok) {
      employeesData = await empRes.json();
      leavesData = await leaveRes.json();
      return;
    }
  } catch (error) {
    console.error("API Fetch error, falling back to mock dataset", error);
  }
  
  // Fallback / Mock Data (If API not available, although wrangler dev handles it)
  // Let's seed initial data if not loaded
  if (employeesData.length === 0) {
    // Generate 30 mock employees
    for (let i = 1; i <= 30; i++) {
      const id = `SSG${String(i).padStart(3, '0')}`;
      let name = `พนักงาน ทดสอบ ${i}`;
      let role = "พนักงานทั่วไป";
      let dept = "ฝ่ายผลิต";
      
      if (i === 1) { name = "นายอภิชาติ เด่นดวง"; role = "กรรมการผู้จัดการ"; dept = "บริหาร"; }
      else if (i === 2) { name = "นางสาวนภาลักษณ์ วงศ์ดี"; role = "ผู้จัดการฝ่ายบุคคล"; dept = "ทรัพยากรบุคคล"; }
      else if (i === 3) { name = "นายสมชาย ดีงาม"; role = "ผู้จัดการฝ่ายผลิต"; dept = "การผลิต"; }
      else if (i === 4) { name = "นางสาวสมศรี รักษ์ดี"; role = "เจ้าหน้าที่ฝ่ายบัญชี"; dept = "บัญชีและการเงิน"; }
      else if (i === 5) { name = "นายพัชศร นิ่มนาง"; role = "วิศวกรฝ่ายผลิต"; dept = "การผลิต"; }
      else if (i === 6) { name = "นายอนันต์ ศรีสุข"; role = "หัวหน้าชุดฝ่ายผลิต"; dept = "การผลิต"; }
      else if (i === 7) { name = "นางสาวพรเพ็ญ แก้วดี"; role = "เจ้าหน้าที่ควบคุมคุณภาพ"; dept = "ควบคุมคุณภาพ"; }
      else if (i === 12) { name = "นายเกียรติศักดิ์ มีชัย"; role = "วิศวกรซ่อมบำรุง"; dept = "ซ่อมบำรุง"; }
      
      employeesData.push({
        id, name, position: role, department: dept,
        leave_balances: { sick: 30, personal: 6, annual: 6, maternity: 98, ordination: 120 }
      });
    }
    
    leavesData = [
      {
        id: "LV-20260620-001",
        employee_id: "SSG005",
        employee_name: "นายพัชศร นิ่มนาง",
        position: "วิศวกรฝ่ายผลิต",
        department: "การผลิต",
        leave_type: "sick",
        start_date: "2026-06-20",
        start_time: "08:00",
        end_date: "2026-06-20",
        end_time: "17:00",
        duration_days: 1.0,
        is_half_day: false,
        reason: "ไข้หวัดใหญ่ ปวดศีรษะ ตัวร้อน",
        status: "approved",
        submitted_at: "2026-06-20T08:15:00Z",
        approved_at: "2026-06-20T08:30:00Z",
        approver: "นางสาวนภาลักษณ์ วงศ์ดี"
      }
    ];
  }
}

// Populate Employee Dropdown
function initEmployeeDropdown() {
  const select = document.getElementById("employee-select");
  select.innerHTML = "";
  
  employeesData.forEach(emp => {
    const option = document.createElement("option");
    option.value = emp.id;
    option.text = `${emp.id} - ${emp.name} (${emp.position})`;
    if (emp.id === selectedEmployeeId) {
      option.selected = true;
    }
    select.appendChild(option);
  });
  
  select.addEventListener("change", (e) => {
    selectedEmployeeId = e.target.value;
    updateEmployeePortalUI();
  });
}

// Update Dashboard Statistics, Charts, and Calendar
function updateDashboardUI() {
  // 1. Calculate Statistics
  const totalEmployees = employeesData.length;
  const pendingLeaves = leavesData.filter(l => l.status === "pending");
  const approvedLeaves = leavesData.filter(l => l.status === "approved");
  
  // Find active leaves today (2026-06-20)
  const todayStr = "2026-06-20";
  const activeToday = leavesData.filter(l => {
    if (l.status !== "approved") return false;
    const start = new Date(l.start_date);
    const end = new Date(l.end_date);
    const today = new Date(todayStr);
    return today >= start && today <= end;
  });
  
  // Update UI Stats Cards
  document.getElementById("dashboard-pending-count").innerText = `${pendingLeaves.length} รายการ`;
  document.getElementById("dashboard-active-count").innerText = `${activeToday.length} คน`;
  
  const pendingBadge = document.getElementById("pending-badge");
  if (pendingLeaves.length > 0) {
    pendingBadge.innerText = pendingLeaves.length;
    pendingBadge.style.display = "inline-block";
  } else {
    pendingBadge.style.display = "none";
  }
  
  if (activeToday.length > 0) {
    const names = activeToday.map(l => `${l.employee_name.split(" ")[1] || l.employee_name} (${translateTypeThai(l.leave_type)})`).join(", ");
    document.getElementById("dashboard-active-sub").innerText = names;
  } else {
    document.getElementById("dashboard-active-sub").innerText = "ไม่มีพนักงานลางานวันนี้";
  }
  
  document.getElementById("dashboard-approved-count").innerText = `${approvedLeaves.length} ไฟล์`;
  
  // 2. Render Leave Table
  renderLeaveTable("dashboard-leave-tbody", leavesData);
  
  // 3. Render Chart
  renderLeaveTypeChart();
  
  // 4. Render Calendar
  renderCalendar();
}

// Translate leave type to Thai
function translateTypeThai(type) {
  const types = {
    sick: "ลาป่วย",
    personal: "ลากิจ",
    annual: "ลาพักร้อน",
    maternity: "ลาคลอด",
    ordination: "ลาบวช"
  };
  return types[type] || type;
}

// Render Leave requests inside table
function renderLeaveTable(elementId, dataset) {
  const tbody = document.getElementById(elementId);
  tbody.innerHTML = "";
  
  if (dataset.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center" style="padding: 30px; text-align: center; color: var(--text-muted);">ไม่พบข้อมูลรายการลางาน</td></tr>`;
    return;
  }
  
  dataset.forEach(leave => {
    const tr = document.createElement("tr");
    
    // Status color class
    let statusClass = "pending";
    let statusTxt = "รออนุมัติ";
    if (leave.status === "approved") {
      statusClass = "approved";
      statusTxt = "อนุมัติแล้ว";
    } else if (leave.status === "rejected") {
      statusClass = "rejected";
      statusTxt = "ปฏิเสธ";
    }
    
    const formattedStartDate = formatDateThai(leave.start_date);
    const formattedEndDate = formatDateThai(leave.end_date);
    const period = leave.start_date === leave.end_date 
      ? `${formattedStartDate} (${leave.is_half_day ? 'ครึ่งวัน' : 'เต็มวัน'})` 
      : `${formattedStartDate} - ${formattedEndDate}`;
      
    // Generate PDF Link
    let pdfActionCell = `<span style="color: var(--text-muted); font-size: 12px;"><i class='bx bx-lock-alt'></i> รออนุมัติเพื่อสร้าง</span>`;
    if (leave.status === "approved") {
      pdfActionCell = `<a href="/api/pdf?id=${leave.id}&action=download" target="_blank" class="pdf-link-btn"><i class='bx bxs-file-pdf'></i> ดาวน์โหลด PDF</a>`;
    } else if (leave.status === "rejected") {
      pdfActionCell = `<span style="color: var(--danger); font-size: 12px;"><i class='bx bx-x-circle'></i> ปฏิเสธแล้ว</span>`;
    }
    
    tr.innerHTML = `
      <td><strong>${leave.id}</strong></td>
      <td>
        <div style="font-weight: 600;">${leave.employee_name}</div>
        <span style="font-size: 11px; color: var(--text-muted);">${leave.employee_id}</span>
      </td>
      <td>${leave.department}</td>
      <td><span class="leave-type-indicator ${leave.leave_type}">${translateTypeThai(leave.leave_type)}</span></td>
      <td>${period}</td>
      <td style="font-weight: bold; color: var(--primary);">${leave.duration_days} วัน</td>
      <td><span class="status-badge ${statusClass}">${statusTxt}</span></td>
      <td>${pdfActionCell}</td>
    `;
    tbody.appendChild(tr);
  });
}

// Date formatter
function formatDateThai(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
}

// Render Dashboard Chart.js
function renderLeaveTypeChart() {
  const ctx = document.getElementById('leaveTypeChart').getContext('2d');
  
  // Calculate leave counts
  const counts = { sick: 0, personal: 0, annual: 0, maternity: 0, ordination: 0 };
  leavesData.forEach(l => {
    if (l.status === "approved" && counts[l.leave_type] !== undefined) {
      counts[l.leave_type] += l.duration_days;
    }
  });
  
  const isDark = document.body.classList.contains("dark-mode");
  const textColor = isDark ? "#9ca3af" : "#64748b";
  const gridColor = isDark ? "#1f2937" : "#e2e8f0";
  
  if (leaveTypeChartInstance) {
    leaveTypeChartInstance.destroy();
  }
  
  leaveTypeChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['ลาป่วย', 'ลากิจ', 'ลาพักร้อน', 'ลาคลอด', 'ลาบวช'],
      datasets: [{
        label: 'จำนวนวันที่ลาอนุมัติแล้ว (วัน)',
        data: [counts.sick, counts.personal, counts.annual, counts.maternity, counts.ordination],
        backgroundColor: [
          '#ef4444', // Sick (Red)
          '#f59e0b', // Personal (Yellow)
          '#10b981', // Annual (Green)
          '#3b82f6', // Maternity (Blue)
          '#a855f7'  // Ordination (Purple)
        ],
        borderRadius: 8,
        borderWidth: 0,
        barPercentage: 0.5
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          bodyFont: { family: 'Sarabun' },
          titleFont: { family: 'Sarabun' }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: textColor, font: { family: 'Sarabun', size: 12 } }
        },
        y: {
          grid: { color: gridColor },
          ticks: { 
            color: textColor, 
            font: { family: 'Outfit', size: 11 },
            stepSize: 1
          },
          min: 0
        }
      }
    }
  });
}

// Render Calendar Widget for June 2026
function renderCalendar() {
  const container = document.getElementById("calendar-days");
  container.innerHTML = "";
  
  // Year: 2026, Month: June (index 5)
  const year = 2026;
  const month = 5; // June is 5 (0-indexed)
  
  const firstDayIndex = new Date(year, month, 1).getDay(); // Day of week of 1st June
  const totalDays = new Date(year, month + 1, 0).getDate(); // Days in June (30)
  
  // Pre-fill empty days for alignment
  for (let i = 0; i < firstDayIndex; i++) {
    const emptyDay = document.createElement("div");
    emptyDay.classList.add("calendar-day", "empty");
    container.appendChild(emptyDay);
  }
  
  // Fill calendar days
  for (let day = 1; day <= totalDays; day++) {
    const dayBtn = document.createElement("div");
    dayBtn.classList.add("calendar-day");
    dayBtn.innerText = day;
    
    const currentDateStr = `${year}-${String(month+1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    
    // Check if it is today (20 June 2026)
    if (day === 20) {
      dayBtn.classList.add("today");
    }
    
    // Find leaves on this day
    const dayLeaves = leavesData.filter(l => {
      const start = new Date(l.start_date);
      const end = new Date(l.end_date);
      const target = new Date(currentDateStr);
      return target >= start && target <= end;
    });
    
    if (dayLeaves.length > 0) {
      const primaryStatus = dayLeaves.some(l => l.status === "approved") ? "approved" : "pending";
      
      if (primaryStatus === "approved") {
        dayBtn.classList.add("has-leave");
      } else {
        dayBtn.classList.add("pending-leave");
      }
      
      // Draw small dot indicators for leave types
      dayLeaves.forEach(l => {
        const dot = document.createElement("span");
        dot.classList.add("calendar-leave-dot", l.leave_type);
        dayBtn.appendChild(dot);
      });
      
      // Add tooltip showing who is on leave
      dayBtn.title = dayLeaves.map(l => `${l.employee_name}: ${translateTypeThai(l.leave_type)} (${l.status === 'approved' ? 'อนุมัติ' : 'รออนุมัติ'})`).join("\n");
    }
    
    container.appendChild(dayBtn);
  }
}

// Update Employee Portal View based on Selected Employee
function updateEmployeePortalUI() {
  const employee = employeesData.find(emp => emp.id === selectedEmployeeId);
  if (!employee) return;
  
  // Update Profile Card
  document.getElementById("emp-avatar-display").innerText = employee.id;
  document.getElementById("emp-name-display").innerText = employee.name;
  document.getElementById("emp-role-display").innerText = `${employee.position} (${employee.department})`;
  document.getElementById("employee-history-title").innerText = `ประวัติการลางานของ ${employee.name} (${employee.id})`;
  
  // Render Leave Balance Bars
  const balancesDiv = document.getElementById("balances-container");
  balancesDiv.innerHTML = "";
  
  const leaveLimits = { sick: 30, personal: 6, annual: 6, maternity: 98, ordination: 120 };
  const leaveLabels = {
    sick: "ลาป่วย (Sick Leave)",
    personal: "ลากิจ (Personal Leave)",
    annual: "ลาพักร้อน (Annual Leave)",
    maternity: "ลาคลอด (Maternity Leave)",
    ordination: "ลาบวช (Ordination Leave)"
  };
  
  Object.keys(employee.leave_balances).forEach(type => {
    const bal = employee.leave_balances[type];
    const limit = leaveLimits[type] || 30;
    const percent = Math.min(100, Math.max(0, (bal / limit) * 100));
    
    const balItem = document.createElement("div");
    balItem.classList.add("balance-item");
    balItem.innerHTML = `
      <div class="balance-labels">
        <span class="balance-name">${leaveLabels[type]}</span>
        <span class="balance-val">${bal} / ${limit} วันคงเหลือ</span>
      </div>
      <div class="progress-track">
        <div class="progress-bar ${type}" style="width: ${percent}%"></div>
      </div>
    `;
    balancesDiv.appendChild(balItem);
  });
  
  // Filter history table for this employee
  const employeeHistory = leavesData.filter(l => l.employee_id === selectedEmployeeId);
  renderLeaveTable("employee-history-tbody", employeeHistory);
}

// Setup Form listeners and calculators
function setupFormListeners() {
  const form = document.getElementById("submit-leave-form");
  const leaveTypeSelect = document.getElementById("leave-type");
  const leaveModeSelect = document.getElementById("leave-mode");
  const startDateInput = document.getElementById("start-date");
  const endDateInput = document.getElementById("end-date");
  const startTimeInput = document.getElementById("start-time");
  const endTimeInput = document.getElementById("end-time");
  const durationTxt = document.getElementById("calculated-duration-txt");
  const durationBox = document.getElementById("duration-badge-box");
  const endDateGroup = document.getElementById("end-date-group");
  
  // Pre-fill today's date
  const today = "2026-06-20";
  startDateInput.value = today;
  endDateInput.value = today;
  
  // Handle half day selection (locks date range to 1 day)
  leaveModeSelect.addEventListener("change", () => {
    const mode = leaveModeSelect.value;
    if (mode.startsWith("half-")) {
      endDateInput.value = startDateInput.value;
      endDateGroup.style.display = "none";
      startTimeInput.value = mode === "half-morning" ? "08:00" : "13:00";
      endTimeInput.value = mode === "half-morning" ? "12:00" : "17:00";
    } else {
      endDateGroup.style.display = "block";
      startTimeInput.value = "08:00";
      endTimeInput.value = "17:00";
    }
    calculateDuration();
  });
  
  startDateInput.addEventListener("change", () => {
    if (leaveModeSelect.value.startsWith("half-")) {
      endDateInput.value = startDateInput.value;
    }
    calculateDuration();
  });
  
  endDateInput.addEventListener("change", calculateDuration);
  
  function calculateDuration() {
    const isHalfDay = leaveModeSelect.value.startsWith("half-");
    if (isHalfDay) {
      durationTxt.innerText = "คำนวณวันลา: 0.5 วัน";
      return 0.5;
    }
    
    const start = new Date(startDateInput.value);
    const end = new Date(endDateInput.value);
    
    if (isNaN(start) || isNaN(end) || end < start) {
      durationTxt.innerText = "วันที่สิ้นสุดต้องไม่น้อยกว่าวันเริ่มต้น";
      return 0;
    }
    
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    durationTxt.innerText = `คำนวณวันลา: ${diffDays} วัน`;
    return diffDays;
  }
  
  calculateDuration();
  
  // Handle form submit (Request Leave)
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    
    const isHalfDay = leaveModeSelect.value.startsWith("half-");
    const halfDayType = isHalfDay ? (leaveModeSelect.value === "half-morning" ? "morning" : "afternoon") : "";
    
    const payload = {
      employee_id: selectedEmployeeId,
      leave_type: leaveTypeSelect.value,
      start_date: startDateInput.value,
      start_time: startTimeInput.value,
      end_date: isHalfDay ? startDateInput.value : endDateInput.value,
      end_time: endTimeInput.value,
      is_half_day: isHalfDay,
      half_day_type: halfDayType,
      reason: document.getElementById("leave-reason").value
    };
    
    try {
      const response = await fetch("/api/leaves", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      const resData = await response.json();
      if (!response.ok) {
        showToast("ข้อผิดพลาด", resData.error || "ไม่สามารถยื่นใบลาได้", "danger");
        return;
      }
      
      // Request successful
      showToast("ยื่นใบลาสำเร็จ", "ส่งการแจ้งเตือนไปยังผู้จัดการผ่าน LINE แล้ว", "success");
      form.reset();
      startDateInput.value = today;
      endDateInput.value = today;
      leaveModeSelect.value = "full";
      endDateGroup.style.display = "block";
      calculateDuration();
      
      // Reload details and inject simulated Flex Message in simulated mobile LINE
      await loadData();
      updateDashboardUI();
      updateEmployeePortalUI();
      
      // Add message to LINE sandbox
      simulateIncomingLeaveRequestInLine(resData.leave);
      
    } catch (err) {
      showToast("ข้อผิดพลาด", "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ในการยื่นคำลาได้", "danger");
    }
  });
  
  // Save Settings General Form
  document.getElementById("settings-general-form").addEventListener("submit", (e) => {
    e.preventDefault();
    settingsData.companyName = document.getElementById("cfg-company-name").value;
    settingsData.companyAddress = document.getElementById("cfg-company-address").value;
    settingsData.companyTaxId = document.getElementById("cfg-company-taxid").value;
    settingsData.companyPhones = document.getElementById("cfg-company-phones").value;
    
    localStorage.setItem("lana_settings", JSON.stringify(settingsData));
    showToast("บันทึกสำเร็จ", "บันทึกการปรับตั้งค่าบริษัทเรียบร้อย", "success");
    
    // Sync settings with KV backend if possible
    saveSettingsToServer();
  });
  
  // Save Google Drive API config
  document.getElementById("settings-gdrive-form").addEventListener("submit", (e) => {
    e.preventDefault();
    settingsData.googleFolderId = document.getElementById("cfg-gdrive-folder").value;
    settingsData.googleClientId = document.getElementById("cfg-gdrive-email").value;
    settingsData.googlePrivateKey = document.getElementById("cfg-gdrive-key").value;
    
    localStorage.setItem("lana_settings", JSON.stringify(settingsData));
    showToast("บันทึกสำเร็จ", "เชื่อมโยงข้อมูล Google Drive เรียบร้อย", "success");
    
    saveSettingsToServer();
  });
  
  // Save LINE settings
  document.getElementById("settings-line-form").addEventListener("submit", (e) => {
    e.preventDefault();
    settingsData.lineToken = document.getElementById("cfg-line-token").value;
    settingsData.lineSecret = document.getElementById("cfg-line-secret").value;
    
    localStorage.setItem("lana_settings", JSON.stringify(settingsData));
    showToast("บันทึกสำเร็จ", "บันทึกข้อมูล LINE OA API Token แล้ว", "success");
    
    saveSettingsToServer();
  });
  
  // Copy webhook btn
  document.getElementById("btn-copy-webhook").addEventListener("click", () => {
    const urlDisplay = document.getElementById("webhook-url-display");
    urlDisplay.select();
    document.execCommand("copy");
    showToast("คัดลอกแล้ว", "คัดลอก Webhook URL ไปยัง Clipboard สำเร็จ", "success");
  });
}

// Send settings values to backend server
async function saveSettingsToServer() {
  try {
    // We create a settings sync route
    // Since our database helper handles settings inside KV, we can send a save database request
    await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settingsData)
    });
  } catch (e) {
    console.warn("Could not sync settings to Cloudflare KV: ", e.message);
  }
}

// Show Alert Toast Notification
function showToast(title, desc, type = "primary") {
  const toast = document.getElementById("toast");
  const tTitle = document.getElementById("toast-title");
  const tDesc = document.getElementById("toast-desc");
  const icon = toast.querySelector(".toast-icon");
  
  tTitle.innerText = title;
  tDesc.innerText = desc;
  
  // Adjust styles/icons based on alert type
  toast.className = `toast-notification active`;
  if (type === "success") {
    toast.style.borderColor = "var(--success)";
    icon.className = "bx bx-check-circle toast-icon";
    icon.style.color = "var(--success)";
  } else if (type === "danger") {
    toast.style.borderColor = "var(--danger)";
    icon.className = "bx bx-error-circle toast-icon";
    icon.style.color = "var(--danger)";
  } else {
    toast.style.borderColor = "var(--primary)";
    icon.className = "bx bx-bell toast-icon";
    icon.style.color = "var(--primary)";
  }
  
  setTimeout(() => {
    toast.classList.remove("active");
  }, 4000);
}

// Search filter for table
function filterDashboardTable() {
  const searchVal = document.getElementById("dashboard-table-search").value.toLowerCase();
  const filtered = leavesData.filter(l => 
    l.employee_name.toLowerCase().includes(searchVal) ||
    l.employee_id.toLowerCase().includes(searchVal) ||
    translateTypeThai(l.leave_type).toLowerCase().includes(searchVal) ||
    l.id.toLowerCase().includes(searchVal)
  );
  renderLeaveTable("dashboard-leave-tbody", filtered);
}

/* ==========================================================================
   LINE APP CHATBOT SIMULATOR LOGIC
   ========================================================================== */

function setupLineSimulator() {
  const chatInput = document.getElementById("line-chat-input");
  const sendBtn = document.getElementById("line-send-btn");
  
  // Preload any active pending leave requests into LINE feed
  const pendingLeaves = leavesData.filter(l => l.status === "pending");
  pendingLeaves.forEach(leave => {
    simulateIncomingLeaveRequestInLine(leave);
  });
  
  sendBtn.addEventListener("click", () => {
    const text = chatInput.value.trim();
    if (!text) return;
    
    addUserMessageToLine(text);
    chatInput.value = "";
    
    // Call LINE webhook endpoint to process simulated message
    processSimulatedLineMessage(text);
  });
  
  chatInput.addEventListener("keyup", (e) => {
    if (e.key === "Enter") {
      sendBtn.click();
    }
  });
}

// Add user speech bubble to LINE chat mockup
function addUserMessageToLine(text) {
  const feed = document.getElementById("line-chat-messages");
  const time = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  
  const msgRow = document.createElement("div");
  msgRow.classList.add("line-msg-row", "user");
  msgRow.innerHTML = `
    <div class="line-msg-bubble-group">
      <div class="line-msg-bubble">${text}</div>
      <span class="line-msg-time">${time}</span>
    </div>
  `;
  
  feed.appendChild(msgRow);
  scrollLineToBottom();
}

// Add chatbot response to LINE chat mockup
function addBotMessageToLine(text) {
  const feed = document.getElementById("line-chat-messages");
  const time = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  
  const msgRow = document.createElement("div");
  msgRow.classList.add("line-msg-row", "bot");
  msgRow.innerHTML = `
    <div class="line-msg-avatar"><i class='bx bx-leaf'></i></div>
    <div class="line-msg-bubble-group">
      <div class="line-msg-bubble">${text}</div>
      <span class="line-msg-time">${time}</span>
    </div>
  `;
  
  feed.appendChild(msgRow);
  scrollLineToBottom();
}

// Add simulated Flex Message containing approval card
function simulateIncomingLeaveRequestInLine(leave) {
  const feed = document.getElementById("line-chat-messages");
  
  // Avoid duplicating existing flex cards in simulator
  if (document.getElementById(`action-buttons-${leave.id}`)) return;
  
  const time = new Date(leave.submitted_at || new Date()).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  const formattedDate = formatDateThai(leave.start_date);
  const period = leave.start_date === leave.end_date 
    ? `${formattedDate} (${leave.is_half_day ? 'ครึ่งวัน' : 'เต็มวัน'})` 
    : `${formattedDate} - ${formatDateThai(leave.end_date)}`;
    
  const msgRow = document.createElement("div");
  msgRow.classList.add("line-msg-row", "bot");
  
  let actionButtons = `
    <button class="flex-btn btn-approve" onclick="approveLeaveSimulated('${leave.id}', 'approve')">อนุมัติ</button>
    <button class="flex-btn btn-reject" onclick="approveLeaveSimulated('${leave.id}', 'reject')">ปฏิเสธ</button>
  `;
  
  if (leave.status === "approved") {
    actionButtons = `<span class="action-status-badge approved"><i class='bx bx-check-circle'></i> อนุมัติแล้วโดย ${leave.approver || 'ผู้จัดการ'}</span>`;
  } else if (leave.status === "rejected") {
    actionButtons = `<span class="action-status-badge rejected"><i class='bx bx-x-circle'></i> ปฏิเสธการลาโดย ${leave.approver || 'ผู้จัดการ'}</span>`;
  }
  
  msgRow.innerHTML = `
    <div class="line-msg-avatar"><i class='bx bx-leaf'></i></div>
    <div class="line-msg-bubble-group">
      <div class="line-flex-card">
        <div class="flex-card-header">
          <i class='bx bx-envelope'></i> คำขออนุมัติลางานออนไลน์
        </div>
        <div class="flex-card-body">
          <div class="flex-row">
            <span class="flex-label">รหัสพนักงาน</span>
            <span class="flex-val highlight">${leave.employee_id}</span>
          </div>
          <div class="flex-row">
            <span class="flex-label">ชื่อพนักงาน</span>
            <span class="flex-val font-semibold">${leave.employee_name}</span>
          </div>
          <div class="flex-row">
            <span class="flex-label">ประเภทการลา</span>
            <span class="flex-val text-sick ${leave.leave_type}">${translateTypeThai(leave.leave_type)}</span>
          </div>
          <div class="flex-row">
            <span class="flex-label">ระยะเวลา</span>
            <span class="flex-val">${period}</span>
          </div>
          <div class="flex-row">
            <span class="flex-label">จำนวน</span>
            <span class="flex-val">${leave.duration_days} วัน</span>
          </div>
          <div class="flex-row">
            <span class="flex-label">เหตุผล</span>
            <span class="flex-val italic">${leave.reason || '-'}</span>
          </div>
        </div>
        <div class="flex-card-actions" id="action-buttons-${leave.id}">
          ${actionButtons}
        </div>
      </div>
      <span class="line-msg-time">${time}</span>
    </div>
  `;
  
  feed.appendChild(msgRow);
  scrollLineToBottom();
  
  // Highlight tab indicator badge
  const tabItem = document.querySelector('[data-tab="line-simulator"]');
  if (!tabItem.classList.contains("active")) {
    tabItem.classList.add("pulse-highlight");
  }
}

// Process Manual LINE message inputs
async function processSimulatedLineMessage(text) {
  const payload = {
    events: [{
      type: "message",
      replyToken: "simulated-token-" + Date.now(),
      source: { userId: selectedEmployeeId, type: "user" },
      message: { id: "msg-" + Date.now(), type: "text", text }
    }]
  };
  
  try {
    const response = await fetch("/api/webhook", {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "x-line-signature": "simulated" 
      },
      body: JSON.stringify(payload)
    });
    
    const data = await response.json();
    if (data.success && data.responses.length > 0) {
      // Find replies and display
      // Our simulated API prints replies to console. Let's make webhook API return responses!
      // In webhook.js, we return response array: responses.push({ status: "ok", replied: true, userText })
      // To simulate chatbot responses nicely, we can fetch updated DB or reply directly
      setTimeout(async () => {
        await loadData();
        updateDashboardUI();
        updateEmployeePortalUI();
        
        // Simulating the bot answer bubble
        // Let's deduce what the bot replied based on command
        if (text.toUpperCase().match(/SSG\d{3}/)) {
          const empId = text.toUpperCase().match(/SSG\d{3}/)[0];
          const emp = employeesData.find(e => e.id === empId);
          if (emp) {
            addBotMessageToLine(`สวัสดีคุณ <strong>${emp.name}</strong> (${emp.position})<br><br>ยอดวันลาคงเหลือของคุณ:<br>- ลาป่วย: ${emp.leave_balances.sick} วัน<br>- ลากิจ: ${emp.leave_balances.personal} วัน<br>- ลาพักร้อน: ${emp.leave_balances.annual} วัน<br>- ลาคลอด: ${emp.leave_balances.maternity} วัน<br>- ลาบวช: ${emp.leave_balances.ordination} วัน`);
          } else {
            addBotMessageToLine(`ไม่พบพนักงานรหัส ${empId} ในระบบค่ะ`);
          }
        } else if (text.startsWith("สมัครลา")) {
          addBotMessageToLine(`✅ ได้รับข้อมูลสมัครลาของท่านเรียบร้อยแล้วค่ะ! ระบบกำลังส่งการ์ดขออนุมัติไปยังผู้จัดการ และทำการบันทึกข้อมูลใบลาเข้าระบบลานะ...`);
          // Reload leaves and show the flex card
          setTimeout(() => {
            const latestLeave = leavesData[0]; // Sorted desc
            simulateIncomingLeaveRequestInLine(latestLeave);
          }, 1000);
        } else {
          addBotMessageToLine(`สวัสดีค่ะ ยินดีต้อนรับสู่ระบบลางาน "ลานะ" 🍃\n\nคุณสามารถทำรายการได้โดย:\n1. พิมพ์ รหัสพนักงาน (เช่น SSG005) เพื่อเช็คสิทธิ์วันลาคงเหลือ\n2. พิมพ์ยื่นใบลา เช่น:\n"สมัครลา [รหัสพนักงาน] [ประเภทลา: ป่วย/กิจ/พักร้อน] [วันที่: วว/ดด/ปปปป] [จำนวนวัน] [เหตุผล]"`);
        }
      }, 500);
    }
  } catch (err) {
    console.error("Error communicating with LINE webhook simulator:", err);
  }
}

// Approve/Reject from mobile Flex Card Buttons
window.approveLeaveSimulated = async function(leaveId, action) {
  const payload = {
    leave_id: leaveId,
    status: action === "approve" ? "approved" : "rejected",
    approver: "คุณนภาลักษณ์ วงศ์ดี"
  };
  
  try {
    const response = await fetch("/api/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    
    const resData = await response.json();
    if (!response.ok) {
      showToast("ข้อผิดพลาด", resData.error || "เกิดข้อผิดพลาดในการอนุมัติ", "danger");
      return;
    }
    
    showToast(action === "approve" ? "อนุมัติสำเร็จ" : "ปฏิเสธแล้ว", `ทำรายการใบลา ${leaveId} เรียบร้อยแล้ว`, "success");
    
    // Automatically trigger PDF generation and upload (it runs inside approve endpoint or we fetch /api/pdf)
    if (action === "approve") {
      // Trigger Google Drive upload sync in background
      fetch(`/api/pdf?id=${leaveId}&action=upload`)
        .then(async (driveRes) => {
          const driveData = await driveRes.json();
          if (driveRes.ok) {
            showToast("Google Drive Sync", "อัปโหลดใบอนุมัติ PDF เข้า Google Drive สำเร็จ", "success");
          } else {
            console.warn("Drive sync warn: ", driveData.error);
          }
          await loadData();
          updateDashboardUI();
          updateEmployeePortalUI();
        })
        .catch(err => console.error("Drive upload sync error:", err));
    }
    
    // Update local UI
    await loadData();
    updateDashboardUI();
    updateEmployeePortalUI();
    
    // Update Flex card buttons in LINE Simulator screen
    const actionContainer = document.getElementById(`action-buttons-${leaveId}`);
    if (actionContainer) {
      if (action === "approve") {
        actionContainer.innerHTML = `<span class="action-status-badge approved"><i class='bx bx-check-circle'></i> อนุมัติแล้วโดย HR นภาลักษณ์</span>`;
      } else {
        actionContainer.innerHTML = `<span class="action-status-badge rejected"><i class='bx bx-x-circle'></i> ปฏิเสธการลาโดย HR นภาลักษณ์</span>`;
      }
    }
    
    // Reply back in Chat feed
    const textStatus = action === "approve" ? "อนุมัติเรียบร้อยแล้ว" : "ปฏิเสธการลาเรียบร้อยแล้ว";
    const emoji = action === "approve" ? "✅" : "❌";
    setTimeout(() => {
      addBotMessageToLine(`${emoji} ระบบได้รับคำอนุมัติใบลาเลขที่ ${leaveId} แล้วและดำเนินการออกเอกสาร PDF ให้พนักงานเรียบร้อยค่ะ`);
    }, 800);
    
  } catch (err) {
    showToast("ข้อผิดพลาด", "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่อบันทึกรายการได้", "danger");
  }
};

function scrollLineToBottom() {
  const feed = document.getElementById("line-chat-messages");
  feed.scrollTop = feed.scrollHeight;
}
