import { createClient } from 'npm:@supabase/supabase-js@2.118.0';
const url = Deno.env.get('SUPABASE_URL')!;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, options);
const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization,apikey,x-client-info,content-type', 'Access-Control-Allow-Methods': 'POST,OPTIONS', 'Cache-Control': 'no-store' };
const digest = async (value: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))), b => b.toString(16).padStart(2,'0')).join('');
const randomSecret = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2,'0')).join('');
async function command(action: string, id: string, values: Record<string, unknown>) {
  const { data, error } = await admin.rpc('device_login_command', { p_action: action, p_id: id, p_values: values });
  if (error) throw new Error('this code has expired or is not valid');
  return data;
}
async function owner(request: Request) {
  const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i,'');
  if (!token) throw new Error('sign in required');
  const client = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, options);
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user?.email) throw new Error('sign in required');
  return data.user;
}
Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { headers });
  if (request.method !== 'POST') return new Response(JSON.stringify({ error: 'POST required' }), { status: 405, headers });
  try {
    const raw = await request.text(); if (raw.length > 4096) throw new Error('request too large');
    const body = JSON.parse(raw); const action = body.action;
    if (action === 'create') {
      const user = await owner(request); const id = crypto.randomUUID(); const secret = randomSecret();
      const result = await command('create', id, { owner: user.id, secret_hash: await digest(secret) });
      return new Response(JSON.stringify({ ...result, qr: `brief://signin?id=${id}&secret=${secret}` }), { headers });
    }
    const id = body.id;
    if (typeof id !== 'string' || !/^[a-f0-9-]{36}$/i.test(id)) throw new Error('this code has expired or is not valid');
    if (['status','approve','cancel'].includes(action)) {
      const user = await owner(request);
      if (action === 'approve') {
        await command('reserve', id, { owner: user.id });
        const { data, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email: user.email! });
        if (error || !data.properties?.hashed_token) { await command('cancel', id, { owner: user.id }); throw new Error('could not approve this device'); }
        return new Response(JSON.stringify(await command('deliver', id, { owner: user.id, verification_hash: data.properties.hashed_token })), { headers });
      }
      return new Response(JSON.stringify(await command(action, id, { owner: user.id })), { headers });
    }
    if (typeof body.proof !== 'string' || !/^[a-f0-9]{64}$/i.test(body.proof)) throw new Error('this code has expired or is not valid');
    const values: Record<string, unknown> = { proof_hash: await digest(body.proof) };
    if (action === 'request') {
      if (typeof body.secret !== 'string' || !/^[a-f0-9]{64}$/i.test(body.secret)) throw new Error('this code has expired or is not valid');
      values.secret_hash = await digest(body.secret); values.device_name = typeof body.device_name === 'string' ? body.device_name.slice(0,80) : 'another device';
    } else if (!['poll','ack'].includes(action)) throw new Error('unknown action');
    return new Response(JSON.stringify(await command(action, id, values)), { headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'request failed';
    return new Response(JSON.stringify({ error: message }), { status: message === 'sign in required' ? 401 : 400, headers });
  }
});
