import { getDatabase, saveDatabase } from './_db.js';

export async function onRequestGet(context) {
  const { env } = context;
  const db = await getDatabase(env);
  
  // Sort leaves by submitted_at descending
  const sortedLeaves = [...db.leaves].sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at));
  
  return new Response(JSON.stringify(sortedLeaves), {
    headers: { "Content-Type": "application/json" }
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  
  try {
    const data = await request.json();
    const db = await getDatabase(env);
    
    const {
      employee_id,
      leave_type,
      start_date,
      start_time,
      end_date,
      end_time,
      is_half_day,
      half_day_type,
      reason
    } = data;
    
    // Find employee
    const employee = db.employees.find(emp => emp.id === employee_id);
    if (!employee) {
      return new Response(JSON.stringify({ error: "ไม่พบรหัสพนักงานนี้" }), {
        status: 404,
        headers: { "Content-Type": "application/json" }
      });
    }
    
    // Calculate leave duration
    let duration_days = 0;
    if (is_half_day) {
      duration_days = 0.5;
    } else {
      const start = new Date(start_date);
      const end = new Date(end_date);
      const diffTime = Math.abs(end - start);
      duration_days = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    }
    
    // Check remaining balance
    const currentBalance = employee.leave_balances[leave_type];
    if (currentBalance === undefined) {
      return new Response(JSON.stringify({ error: "ประเภทการลาไม่ถูกต้อง" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }
    
    if (currentBalance < duration_days) {
      return new Response(JSON.stringify({ error: `สิทธิ์วันลาคงเหลือไม่พอ (คงเหลือ ${currentBalance} วัน, ต้องการลา ${duration_days} วัน)` }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }
    
    // Create new leave record
    const leaveId = `LV-${new Date().toISOString().slice(0,10).replace(/-/g, "")}-${String(db.leaves.length + 1).padStart(3, '0')}`;
    const newLeave = {
      id: leaveId,
      employee_id: employee.id,
      employee_name: employee.name,
      position: employee.position,
      department: employee.department,
      leave_type,
      start_date,
      start_time: start_time || "08:00",
      end_date: is_half_day ? start_date : end_date,
      end_time: end_time || "17:00",
      duration_days,
      is_half_day: !!is_half_day,
      half_day_type: is_half_day ? half_day_type : "",
      reason: reason || "",
      status: "pending",
      submitted_at: new Date().toISOString(),
      approved_at: null,
      approver: null,
      pdf_drive_id: ""
    };
    
    db.leaves.push(newLeave);
    await saveDatabase(env, db);
    
    // Simulating sending notification to manager for LINE approval
    // In real systems, you would call LINE Messaging API here to send a Flex Message.
    
    return new Response(JSON.stringify({ success: true, leave: newLeave }), {
      headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: "Invalid request payload: " + error.message }), {
      status: 400,
      headers: { "Content-Type": "application/json" }
    });
  }
}
