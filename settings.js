import { getDatabase, saveDatabase } from './_db.js';

export async function onRequestGet(context) {
  const { env } = context;
  const db = await getDatabase(env);
  return new Response(JSON.stringify(db.settings), {
    headers: { "Content-Type": "application/json" }
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  
  try {
    const newSettings = await request.json();
    const db = await getDatabase(env);
    
    db.settings = {
      ...db.settings,
      ...newSettings
    };
    
    await saveDatabase(env, db);
    
    return new Response(JSON.stringify({ success: true, settings: db.settings }), {
      headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: "Invalid payload: " + error.message }), {
      status: 400,
      headers: { "Content-Type": "application/json" }
    });
  }
}
