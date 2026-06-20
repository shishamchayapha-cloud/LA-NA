import { getDatabase, saveDatabase } from './_db.js';

// Helper to sign JWT using Web Crypto API for Google Service Account
async function getGoogleAccessToken(clientEmail, privateKeyPem) {
  const cleanPem = privateKeyPem
    .replace(/\\n/g, '\n')
    .replace(/"/g, '')
    .trim();
    
  const pemHeader = "-----BEGIN PRIVATE KEY-----";
  const pemFooter = "-----END PRIVATE KEY-----";
  
  let pemBody = cleanPem;
  if (cleanPem.includes(pemHeader)) {
    pemBody = cleanPem.substring(
      cleanPem.indexOf(pemHeader) + pemHeader.length,
      cleanPem.indexOf(pemFooter)
    );
  }
  
  pemBody = pemBody.replace(/\s/g, "");
  
  // Convert base64 to ArrayBuffer
  const binaryDerString = atob(pemBody);
  const binaryDer = new Uint8Array(binaryDerString.length);
  for (let i = 0; i < binaryDerString.length; i++) {
    binaryDer[i] = binaryDerString.charCodeAt(i);
  }
  
  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    binaryDer.buffer,
    {
      name: "RSASSA-PKCS1-v1_5",
      hash: { name: "SHA-256" }
    },
    false,
    ["sign"]
  );
  
  const header = { alg: "RS256", typ: "JWT" };
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iss: clientEmail,
    scope: "https://www.googleapis.com/auth/drive",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now
  };
  
  const base64UrlEncode = (obj) => {
    const str = JSON.stringify(obj);
    const base64 = btoa(unescape(encodeURIComponent(str)));
    return base64.replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  };
  
  const jwtHeader = base64UrlEncode(header);
  const jwtPayload = base64UrlEncode(payload);
  const signatureInput = `${jwtHeader}.${jwtPayload}`;
  
  const encoder = new TextEncoder();
  const signatureBytes = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    encoder.encode(signatureInput)
  );
  
  // Convert signature to base64url
  const signatureBase64 = btoa(String.fromCharCode(...new Uint8Array(signatureBytes)));
  const jwtSignature = signatureBase64.replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  
  const jwt = `${signatureInput}.${jwtSignature}`;
  
  // Request OAuth2 Token
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`
  });
  
  const tokenData = await tokenRes.json();
  if (tokenData.error) {
    throw new Error(`Google Auth Error: ${tokenData.error_description || tokenData.error}`);
  }
  return tokenData.access_token;
}

// Upload file bytes to Google Drive Folder
async function uploadToGoogleDrive(accessToken, folderId, fileName, pdfBytes) {
  const metadata = {
    name: fileName,
    parents: folderId ? [folderId] : []
  };
  
  const boundary = "lana_multipart_boundary";
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--\r\n`;
  
  const metadataPart = `Content-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}`;
  
  // Combine metadata and binary PDF parts
  const encoder = new TextEncoder();
  const metadataBytes = encoder.encode(delimiter + metadataPart + `\r\nContent-Type: application/pdf\r\n\r\n`);
  const closeBytes = encoder.encode(closeDelimiter);
  
  const multipartBody = new Uint8Array(metadataBytes.length + pdfBytes.byteLength + closeBytes.length);
  multipartBody.set(metadataBytes, 0);
  multipartBody.set(new Uint8Array(pdfBytes), metadataBytes.length);
  multipartBody.set(closeBytes, metadataBytes.length + pdfBytes.byteLength);
  
  const res = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": `multipart/related; boundary=${boundary}`,
      "Content-Length": multipartBody.length
    },
    body: multipartBody
  });
  
  const data = await res.json();
  if (data.error) {
    throw new Error(`Google Drive API Error: ${data.error.message}`);
  }
  return data.id; // File ID
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const leaveId = url.searchParams.get("id");
  const action = url.searchParams.get("action"); // 'download' or 'upload'
  
  const db = await getDatabase(env);
  
  if (!leaveId) {
    return new Response(JSON.stringify({ error: "ระบุรหัสใบลา" }), {
      status: 400,
      headers: { "Content-Type": "application/json" }
    });
  }
  
  const leave = db.leaves.find(lv => lv.id === leaveId);
  if (!leave) {
    return new Response(JSON.stringify({ error: "ไม่พบใบลาที่ระบุ" }), {
      status: 404,
      headers: { "Content-Type": "application/json" }
    });
  }
  
  try {
    // Generate PDF document using pdf-lib
    // We import from ESM.sh to run in Cloudflare worker context
    const { PDFDocument, rgb } = await import('https://esm.sh/pdf-lib@1.17.1');
    const fontkit = (await import('https://esm.sh/@pdf-lib/fontkit@1.1.1')).default;
    
    const pdfDoc = await PDFDocument.create();
    pdfDoc.registerFontkit(fontkit);
    
    // Load Thai Font (Sarabun) from Google Fonts CDN
    const fontUrl = "https://fonts.gstatic.com/s/sarabun/v13/dt813yXaD2l4S41Kj7OAdyY2.ttf"; // Sarabun Regular
    const fontBoldUrl = "https://fonts.gstatic.com/s/sarabun/v13/dt833yXaD2l4S41Kj7O82hzmka0.ttf"; // Sarabun Bold
    
    const [fontRes, fontBoldRes] = await Promise.all([
      fetch(fontUrl),
      fetch(fontBoldUrl)
    ]);
    
    const [fontBytes, fontBoldBytes] = await Promise.all([
      fontRes.arrayBuffer(),
      fontBoldRes.arrayBuffer()
    ]);
    
    const regularFont = await pdfDoc.embedFont(fontBytes);
    const boldFont = await pdfDoc.embedFont(fontBoldBytes);
    
    const page = pdfDoc.addPage([595.27, 841.89]); // A4 Size
    const { width, height } = page.getSize();
    
    // Embed Logo
    let hasLogo = false;
    try {
      const logoUrl = new URL('/logo.png', request.url);
      const logoRes = await fetch(logoUrl);
      if (logoRes.ok) {
        const logoBytes = await logoRes.arrayBuffer();
        const logoImage = await pdfDoc.embedPng(logoBytes);
        const logoWidth = 140;
        const logoHeight = 40;
        page.drawImage(logoImage, {
          x: 50,
          y: height - 80,
          width: logoWidth,
          height: logoHeight
        });
        hasLogo = true;
      }
    } catch (e) {
      console.error("Failed to embed logo:", e);
    }
    
    // Draw Header Text (Company Info)
    const companyTitle = db.settings.companyName;
    const companyAddr = db.settings.companyAddress;
    const taxIdStr = `เลขประจำตัวผู้เสียภาษี: ${db.settings.companyTaxId}`;
    const phonesStr = `โทร: ${db.settings.companyPhones}`;
    
    // Company Header Info on the right side
    page.drawText(companyTitle, { x: width - 320, y: height - 55, size: 14, font: boldFont, color: rgb(0.1, 0.1, 0.1) });
    page.drawText(companyAddr, { x: width - 320, y: height - 72, size: 9, font: regularFont, color: rgb(0.3, 0.3, 0.3) });
    page.drawText(`${taxIdStr} | ${phonesStr}`, { x: width - 320, y: height - 85, size: 9, font: regularFont, color: rgb(0.3, 0.3, 0.3) });
    
    // Draw Header divider line
    page.drawLine({
      start: { x: 50, y: height - 100 },
      end: { x: width - 50, y: height - 100 },
      thickness: 1,
      color: rgb(0.7, 0.7, 0.7)
    });
    
    // Title of Document
    const titleText = "ใบอนุมัติการลางาน (Leave Request Approval Form)";
    const titleWidth = boldFont.widthOfTextAtSize(titleText, 16);
    page.drawText(titleText, {
      x: (width - titleWidth) / 2,
      y: height - 135,
      size: 16,
      font: boldFont,
      color: rgb(0.08, 0.45, 0.31) // Green accent color
    });
    
    // Document ID and Date
    const refStr = `เลขที่เอกสาร: ${leave.id}`;
    const submitDateStr = `วันที่ยื่นขอลา: ${new Date(leave.submitted_at).toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
    
    page.drawText(refStr, { x: 50, y: height - 165, size: 10, font: boldFont, color: rgb(0.2, 0.2, 0.2) });
    page.drawText(submitDateStr, { x: width - 250, y: height - 165, size: 10, font: regularFont, color: rgb(0.4, 0.4, 0.4) });
    
    // Outer content box grid (Table)
    const tableTop = height - 180;
    const tableHeight = 290;
    const col1X = 60;
    const col2X = 200;
    const col3X = 350;
    const col4X = 460;
    
    // Draw table border
    page.drawRectangle({
      x: 50,
      y: tableTop - tableHeight,
      width: width - 100,
      height: tableHeight,
      borderColor: rgb(0.8, 0.8, 0.8),
      borderWidth: 1,
      color: rgb(0.98, 0.98, 0.98)
    });
    
    // Inner rows helper function
    const drawRow = (y, label, val, isBold = false) => {
      page.drawText(label, { x: col1X, y, size: 11, font: boldFont, color: rgb(0.2, 0.2, 0.2) });
      page.drawText(String(val), { x: col2X, y, size: 11, font: isBold ? boldFont : regularFont, color: rgb(0.1, 0.1, 0.1) });
    };
    
    const translateLeaveType = (type) => {
      const types = {
        sick: "ลาป่วย (Sick Leave)",
        personal: "ลากิจ (Personal Leave)",
        annual: "ลาพักร้อน (Annual Leave)",
        maternity: "ลาคลอด (Maternity Leave)",
        ordination: "ลาบวช (Ordination Leave)"
      };
      return types[type] || type;
    };
    
    const translateStatus = (status) => {
      const statuses = {
        pending: "รออนุมัติ (Pending)",
        approved: "อนุมัติแล้ว (Approved)",
        rejected: "ปฏิเสธ (Rejected)"
      };
      return statuses[status] || status;
    };
    
    // Write data rows
    let currentY = tableTop - 25;
    
    drawRow(currentY, "รหัสพนักงาน:", leave.employee_id, true);
    currentY -= 25;
    drawRow(currentY, "ชื่อ-นามสกุล:", leave.employee_name);
    currentY -= 25;
    drawRow(currentY, "ตำแหน่ง / แผนก:", `${leave.position} / ${leave.department}`);
    currentY -= 25;
    drawRow(currentY, "ประเภทการลา:", translateLeaveType(leave.leave_type), true);
    currentY -= 25;
    
    // Formatting leave period
    const startStr = `${new Date(leave.start_date).toLocaleDateString('th-TH', { day: 'numeric', month: 'numeric', year: 'numeric' })} เวลา ${leave.start_time} น.`;
    const endStr = `${new Date(leave.end_date).toLocaleDateString('th-TH', { day: 'numeric', month: 'numeric', year: 'numeric' })} เวลา ${leave.end_time} น.`;
    drawRow(currentY, "ลาตั้งแต่วันที่:", `${startStr} ถึง ${endStr}`);
    
    currentY -= 25;
    const durationStr = `${leave.duration_days} วัน ${leave.is_half_day ? `(ครึ่งวัน - ${leave.half_day_type === 'morning' ? 'เช้า' : 'บ่าย'})` : '(เต็มวัน)'}`;
    drawRow(currentY, "ระยะเวลาการลา:", durationStr);
    
    currentY -= 25;
    drawRow(currentY, "เหตุผลการลา:", leave.reason);
    
    currentY -= 30;
    // Status and approval details
    page.drawLine({ start: { x: 50, y: currentY + 15 }, end: { x: width - 50, y: currentY + 15 }, thickness: 1, color: rgb(0.8, 0.8, 0.8) });
    
    const statusVal = translateStatus(leave.status);
    const statusColor = leave.status === "approved" ? rgb(0.08, 0.45, 0.31) : (leave.status === "rejected" ? rgb(0.75, 0.1, 0.1) : rgb(0.7, 0.5, 0.0));
    page.drawText("สถานะใบลา:", { x: col1X, y: currentY, size: 12, font: boldFont, color: rgb(0.2, 0.2, 0.2) });
    page.drawText(statusVal, { x: col2X, y: currentY, size: 12, font: boldFont, color: statusColor });
    
    currentY -= 25;
    if (leave.status !== "pending") {
      drawRow(currentY, "ผู้อนุมัติ/ปฏิเสธ:", leave.approver || "-");
      currentY -= 25;
      const approvedDateStr = leave.approved_at ? new Date(leave.approved_at).toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : "-";
      drawRow(currentY, "วันเวลาที่อนุมัติ:", approvedDateStr);
    } else {
      drawRow(currentY, "การอนุมัติ:", "รอการยืนยันจากหัวหน้างาน");
    }
    
    // Bottom signatures
    const sigY = tableTop - tableHeight - 70;
    
    // Employee Signature Line
    page.drawLine({ start: { x: 70, y: sigY }, end: { x: 230, y: sigY }, thickness: 1, color: rgb(0.5, 0.5, 0.5) });
    page.drawText(`( ${leave.employee_name} )`, { x: 90, y: sigY - 18, size: 10, font: regularFont, color: rgb(0.3, 0.3, 0.3) });
    page.drawText("พนักงานผู้ขอลา", { x: 120, y: sigY - 32, size: 9, font: boldFont, color: rgb(0.4, 0.4, 0.4) });
    
    // Approver Signature Line
    page.drawLine({ start: { x: width - 230, y: sigY }, end: { x: width - 70, y: sigY }, thickness: 1, color: rgb(0.5, 0.5, 0.5) });
    const approverName = leave.approver ? `( ${leave.approver} )` : "( .................................................... )";
    page.drawText(approverName, { x: width - 210, y: sigY - 18, size: 10, font: regularFont, color: rgb(0.3, 0.3, 0.3) });
    page.drawText("ผู้อนุมัติ (ผู้จัดการฝ่าย)", { x: width - 180, y: sigY - 32, size: 9, font: boldFont, color: rgb(0.4, 0.4, 0.4) });
    
    // Footer notes
    const footerY = sigY - 80;
    page.drawText("เอกสารใบลาฉบับนี้ถูกสร้างและอนุมัติผ่านระบบอิเล็กทรอนิกส์ 'ลานะ'", {
      x: 50,
      y: footerY,
      size: 8,
      font: regularFont,
      color: rgb(0.6, 0.6, 0.6)
    });
    
    const pdfBytes = await pdfDoc.save();
    
    // Handle actions: upload or download
    if (action === "upload" || (leave.status === "approved" && action !== "download")) {
      const clientEmail = db.settings.googleClientId;
      const privateKey = db.settings.googlePrivateKey;
      const folderId = db.settings.googleFolderId || "1nHWVRaEmpCqTt5PzCwgPYIKJCVlk_Uye";
      
      if (clientEmail && privateKey) {
        try {
          const accessToken = await getGoogleAccessToken(clientEmail, privateKey);
          const fileName = `LeaveRequest_${leave.employee_id}_${leave.id}.pdf`;
          const driveFileId = await uploadToGoogleDrive(accessToken, folderId, fileName, pdfBytes);
          
          // Update DB with Drive File ID
          leave.pdf_drive_id = driveFileId;
          await saveDatabase(env, db);
          
          if (action === "upload") {
            return new Response(JSON.stringify({ success: true, driveFileId, message: "อัปโหลดเข้า Google Drive สำเร็จ" }), {
              headers: { "Content-Type": "application/json" }
            });
          }
        } catch (uploadError) {
          console.error("Google Drive Upload error:", uploadError);
          if (action === "upload") {
            return new Response(JSON.stringify({ error: "ไม่สามารถอัปโหลดไปยัง Google Drive ได้: " + uploadError.message }), {
              status: 500,
              headers: { "Content-Type": "application/json" }
            });
          }
        }
      } else {
        if (action === "upload") {
          return new Response(JSON.stringify({ error: "กรุณาตั้งค่า Google Service Account Credentials ที่หน้าตั้งค่าระบบเพื่ออัปโหลดไฟล์จริง" }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
    }
    
    // Return pdf file for downloading/viewing
    return new Response(pdfBytes, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="Leave_${leave.id}.pdf"`,
        "Content-Length": pdfBytes.length
      }
    });
    
  } catch (error) {
    return new Response(JSON.stringify({ error: "เกิดข้อผิดพลาดในการสร้าง PDF: " + error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
