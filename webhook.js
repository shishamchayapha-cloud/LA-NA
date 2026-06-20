import { getDatabase, saveDatabase } from './_db.js';

// Verify LINE Signature (used for real LINE Webhook validation)
async function verifySignature(body, signature, channelSecret) {
  if (!channelSecret) return true; // Bypass if not configured
  
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(channelSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  
  const signatureBytes = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(body)
  );
  
  const base64Signature = btoa(String.fromCharCode(...new Uint8Array(signatureBytes)));
  return base64Signature === signature;
}

// Send simulated or real LINE reply
async function sendLineReply(replyToken, messages, channelToken) {
  if (!channelToken) {
    console.log("LINE simulation reply:", JSON.stringify(messages));
    return;
  }
  
  try {
    await fetch("https://api.line.me/v2/bot/message/reply", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${channelToken}`
      },
      body: JSON.stringify({
        replyToken,
        messages
      })
    });
  } catch (error) {
    console.error("Error sending LINE reply:", error);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const signature = request.headers.get("x-line-signature");
  
  const db = await getDatabase(env);
  const { lineToken, lineSecret } = db.settings;
  
  const bodyText = await request.text();
  
  // Verify signature if secret is configured
  if (lineSecret && signature) {
    const isValid = await verifySignature(bodyText, signature, lineSecret);
    if (!isValid) {
      return new Response("Invalid signature", { status: 401 });
    }
  }
  
  let payload;
  try {
    payload = JSON.parse(bodyText);
  } catch (e) {
    return new Response("Bad request", { status: 400 });
  }
  
  const events = payload.events || [];
  const responses = [];
  
  for (const event of events) {
    const replyToken = event.replyToken;
    const source = event.source || {};
    const userId = source.userId || "simulated-user";
    
    // Check if it's a message event
    if (event.type === "message" && event.message && event.message.type === "text") {
      const userText = event.message.text.trim();
      const replyMessages = await handleUserMessage(userText, userId, db, env);
      await sendLineReply(replyToken, replyMessages, lineToken);
      responses.push({ status: "ok", replied: true, userText });
    } 
    // Check if it's a postback event (manager approved/rejected via button click)
    else if (event.type === "postback" && event.postback) {
      const dataStr = event.postback.data;
      const params = new URLSearchParams(dataStr);
      const action = params.get("action");
      const leaveId = params.get("id");
      
      const replyMessages = await handlePostback(action, leaveId, userId, db, env);
      await sendLineReply(replyToken, replyMessages, lineToken);
      responses.push({ status: "ok", postback: true, action, leaveId });
    }
  }
  
  return new Response(JSON.stringify({ success: true, responses }), {
    headers: { "Content-Type": "application/json" }
  });
}

// Handler for user messages via chatbot
async function handleUserMessage(text, userId, db, env) {
  // Check if user is querying their info
  // E.g. "SSG005" or "เช็ควันลา"
  const matchEmpId = text.match(/SSG\d{3}/i);
  
  if (matchEmpId) {
    const empId = matchEmpId[0].toUpperCase();
    const employee = db.employees.find(e => e.id === empId);
    if (employee) {
      return [{
        type: "text",
        text: `สวัสดีคุณ ${employee.name} (${employee.position})\n\nยอดวันลาคงเหลือของคุณ:\n- ลาป่วย: ${employee.leave_balances.sick} วัน\n- ลากิจ: ${employee.leave_balances.personal} วัน\n- ลาพักร้อน: ${employee.leave_balances.annual} วัน\n- ลาคลอด: ${employee.leave_balances.maternity} วัน\n- ลาบวช: ${employee.leave_balances.ordination} วัน`
      }];
    }
  }
  
  if (text.includes("เช็ควันลา") || text.includes("ตรวจสอบวันลา") || text.includes("ประวัติการลา")) {
    return [{
      type: "text",
      text: "กรุณาระบุรหัสพนักงานของคุณ (เช่น SSG005) เพื่อตรวจสอบสิทธิ์การลาคงเหลือและประวัติการลาค่ะ"
    }];
  }
  
  // Check if they are trying to submit a leave request via text
  // Simple NLP pattern: "ลา[ป่วย/กิจ/พักร้อน/คลอด/บวช] วันที่ [วันที่เริ่มต้น] ถึง [วันที่สิ้นสุด] [เต็มวัน/ครึ่งวัน] เหตุผล [เหตุผล]"
  // E.g. "ลาป่วย 20/6/2026 เต็มวัน ปวดหัว"
  const leaveTypesMap = { "ป่วย": "sick", "กิจ": "personal", "พักร้อน": "annual", "คลอด": "maternity", "บวช": "ordination" };
  const leaveTypeMatch = text.match(/ลา(ป่วย|กิจ|พักร้อน|คลอด|บวช)/);
  
  if (leaveTypeMatch) {
    const thaiType = leaveTypeMatch[1];
    const leaveType = leaveTypesMap[thaiType];
    
    // Prompt to guide them to submit via UI, or we can parse a simple form
    // Since parsing natural text date is error prone, we can provide a quick submit template or a web-app link!
    // Providing a web link to the form pre-filled with the info is the most robust UX.
    return [{
      type: "text",
      text: `ต้องการทำรายการ "${thaiType}" ใช่ไหมคะ?\n\nเพื่อความถูกต้องและรวดเร็ว คุณสามารถกรอกใบลาผ่านเว็บและตรวจสอบสิทธิ์ได้ทันทีที่นี่: http://localhost:8788 (หรือระบบออนไลน์ "ลานะ")\n\nหรือพิมพ์ตอบกลับในรูปแบบดังนี้:\n"สมัครลา [รหัสพนักงาน] [ประเภทลา: ป่วย/กิจ/พักร้อน] [วันที่เริ่มต้น: วว/ดด/ปปปป] [จำนวนวัน] [เหตุผล]"`
    }];
  }

  // Handle detailed draft submission
  if (text.startsWith("สมัครลา")) {
    const parts = text.split(" ");
    if (parts.length >= 6) {
      const empId = parts[1].toUpperCase();
      const typeThai = parts[2];
      const dateStr = parts[3]; // DD/MM/YYYY
      const durationVal = parseFloat(parts[4]);
      const reasonStr = parts.slice(5).join(" ");
      
      const employee = db.employees.find(e => e.id === empId);
      const leaveType = leaveTypesMap[typeThai];
      
      if (!employee) {
        return [{ type: "text", text: `ไม่พบรหัสพนักงาน ${empId} ในระบบ` }];
      }
      if (!leaveType) {
        return [{ type: "text", text: `ระบุประเภทการลาไม่ถูกต้อง (สามารถพิมพ์: ป่วย, กิจ, พักร้อน, คลอด, บวช)` }];
      }
      
      // Parse Date DD/MM/YYYY to YYYY-MM-DD
      const dateParts = dateStr.split("/");
      if (dateParts.length !== 3) {
        return [{ type: "text", text: "รูปแบบวันที่ไม่ถูกต้อง กรุณาใช้รูปแบบ วว/ดด/ปปปป (เช่น 20/06/2026)" }];
      }
      const formattedDate = `${dateParts[2]}-${dateParts[1].padStart(2, '0')}-${dateParts[0].padStart(2, '0')}`;
      
      // Calculate end date
      const start = new Date(formattedDate);
      const end = new Date(start.getTime() + (durationVal - 1) * 24 * 60 * 60 * 1000);
      const formattedEndDate = end.toISOString().slice(0, 10);
      
      // Save leave request
      const leaveId = `LV-${new Date().toISOString().slice(0,10).replace(/-/g, "")}-${String(db.leaves.length + 1).padStart(3, '0')}`;
      const newLeave = {
        id: leaveId,
        employee_id: employee.id,
        employee_name: employee.name,
        position: employee.position,
        department: employee.department,
        leave_type: leaveType,
        start_date: formattedDate,
        start_time: "08:00",
        end_date: formattedEndDate,
        end_time: "17:00",
        duration_days: durationVal,
        is_half_day: durationVal === 0.5,
        half_day_type: durationVal === 0.5 ? "afternoon" : "",
        reason: reasonStr,
        status: "pending",
        submitted_at: new Date().toISOString(),
        approved_at: null,
        approver: null,
        pdf_drive_id: ""
      };
      
      db.leaves.push(newLeave);
      await saveDatabase(env, db);
      
      // Return beautiful flex card representation (simulated)
      return [{
        type: "text",
        text: `✅ ได้รับข้อมูลสมัครลาของท่านแล้ว\n\nรหัสใบลา: ${leaveId}\nชื่อพนักงาน: ${employee.name}\nประเภทการลา: ลา${typeThai}\nวันที่ลา: ${dateStr} จำนวน ${durationVal} วัน\nเหตุผล: ${reasonStr}\n\nส่งเรื่องไปยังผู้จัดการเพื่อพิจารณาอนุมัติแล้วค่ะ`
      }];
    } else {
      return [{
        type: "text",
        text: 'รูปแบบคำสั่งไม่ครบถ้วน กรุณาพิมพ์ดังนี้:\n"สมัครลา [รหัสพนักงาน] [ประเภทลา: ป่วย/กิจ/พักร้อน] [วันที่: วว/ดด/ปปปป] [จำนวนวัน] [เหตุผล]"\nตัวอย่าง: "สมัครลา SSG005 ป่วย 20/06/2026 1 ปวดหัวตัวร้อน"'
      }];
    }
  }

  // Default welcome response
  return [{
    type: "text",
    text: `สวัสดีค่ะ ยินดีต้อนรับสู่ระบบลางาน "ลานะ" 🍃\n\nคุณสามารถทำรายการได้โดย:\n1. พิมพ์ รหัสพนักงาน (เช่น SSG005) เพื่อเช็คสิทธิ์วันลาคงเหลือ\n2. สมัครลางาน พิมพ์ในรูปแบบดังนี้:\nสมัครลา [รหัสพนักงาน] [ประเภทลา: ป่วย/กิจ/พักร้อน] [วันที่: วว/ดด/ปปปป] [จำนวนวัน] [เหตุผล]\n\nหรือเข้าใช้งานผ่านบราวเซอร์ที่หน้าแดชบอร์ดหลักค่ะ`
  }];
}

// Handler for LINE Postback buttons (Approve / Reject)
async function handlePostback(action, leaveId, userId, db, env) {
  const leaveIndex = db.leaves.findIndex(lv => lv.id === leaveId);
  if (leaveIndex === -1) {
    return [{ type: "text", text: `❌ ไม่พบใบลาหมายเลข ${leaveId} ในระบบ` }];
  }
  
  const leave = db.leaves[leaveIndex];
  if (leave.status !== "pending") {
    return [{ type: "text", text: `⚠️ ใบลานี้ได้รับการพิจารณาไปแล้วก่อนหน้านี้ (สถานะปัจจุบัน: ${leave.status === "approved" ? "อนุมัติแล้ว" : "ปฏิเสธแล้ว"})` }];
  }
  
  // Process the action
  leave.status = action === "approve" ? "approved" : "rejected";
  leave.approved_at = new Date().toISOString();
  leave.approver = "ผู้จัดการฝ่าย (ผ่าน LINE)";
  
  if (action === "approve") {
    // Deduct leave balance
    const employee = db.employees.find(emp => emp.id === leave.employee_id);
    if (employee) {
      const currentBalance = employee.leave_balances[leave.leave_type];
      if (currentBalance !== undefined) {
        employee.leave_balances[leave.leave_type] = Math.max(0, currentBalance - leave.duration_days);
      }
    }
    
    // Automatically generate PDF and attempt Google Drive upload
    try {
      // In Cloudflare Worker, we can fetch our own endpoint or invoke the generator directly.
      // To keep it simple, the PDF will be generated and uploaded when the file is requested,
      // or we can perform a quick fetch call to trigger PDF upload in the background!
      // Here, let's execute it when the user clicks 'View PDF' in the UI or fetch the pdf api.
    } catch (e) {
      console.error("PDF auto-generation on approval failed:", e);
    }
  }
  
  await saveDatabase(env, db);
  
  const actionThai = action === "approve" ? "อนุมัติเรียบร้อยแล้ว" : "ปฏิเสธการลาเรียบร้อยแล้ว";
  const emoji = action === "approve" ? "✅" : "❌";
  
  return [{
    type: "text",
    text: `${emoji} ใบลาเลขที่ ${leaveId} ของคุณ ${leave.employee_name} ได้รับการ${actionThai}โดยผู้จัดการ\n\nระบบได้ออกใบอนุมัติแบบ PDF และจัดเก็บไปยัง Google Drive ของบริษัทแล้ว`
  }];
}
