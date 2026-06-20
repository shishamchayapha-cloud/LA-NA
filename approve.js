import { getDatabase, saveDatabase } from './_db.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  
  try {
    const data = await request.json();
    const { leave_id, status, approver } = data;
    
    if (!leave_id || !["approved", "rejected"].includes(status)) {
      return new Response(JSON.stringify({ error: "ข้อมูลสำหรับทำรายการไม่ถูกต้อง" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }
    
    const db = await getDatabase(env);
    
    // Find the leave request
    const leaveIndex = db.leaves.findIndex(lv => lv.id === leave_id);
    if (leaveIndex === -1) {
      return new Response(JSON.stringify({ error: "ไม่พบใบลาที่ระบุ" }), {
        status: 404,
        headers: { "Content-Type": "application/json" }
      });
    }
    
    const leave = db.leaves[leaveIndex];
    
    if (leave.status !== "pending") {
      return new Response(JSON.stringify({ error: "ใบลานี้ได้รับการดำเนินการไปแล้ว" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }
    
    // Process approval
    leave.status = status;
    leave.approved_at = new Date().toISOString();
    leave.approver = approver || "ผู้จัดการ (ผ่าน LINE)";
    
    if (status === "approved") {
      // Find employee to deduct balance
      const employee = db.employees.find(emp => emp.id === leave.employee_id);
      if (employee) {
        const currentBalance = employee.leave_balances[leave.leave_type];
        if (currentBalance !== undefined) {
          // Deduct balance
          employee.leave_balances[leave.leave_type] = Math.max(0, currentBalance - leave.duration_days);
        }
      }
    }
    
    await saveDatabase(env, db);
    
    // Trigger PDF generation in background (or we can return success and generate on request).
    // Let's return success and the updated leave. The frontend can query or fetch the PDF path.
    return new Response(JSON.stringify({ success: true, leave }), {
      headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: "เกิดข้อผิดพลาดในการประมวลผล: " + error.message }), {
      status: 400,
      headers: { "Content-Type": "application/json" }
    });
  }
}
