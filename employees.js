import { getDatabase } from './_db.js';

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const id = url.searchParams.get("id");

  const db = await getDatabase(env);

  if (id) {
    const employee = db.employees.find(emp => emp.id === id);
    if (!employee) {
      return new Response(JSON.stringify({ error: "Employee not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" }
      });
    }
    return new Response(JSON.stringify(employee), {
      headers: { "Content-Type": "application/json" }
    });
  }

  return new Response(JSON.stringify(db.employees), {
    headers: { "Content-Type": "application/json" }
  });
}
