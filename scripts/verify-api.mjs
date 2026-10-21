import fs from 'node:fs';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const env = Object.fromEntries(fs.readFileSync('.env', 'utf8').split(/\r?\n/).filter(line => line.includes('=')).map(line => { const at = line.indexOf('='); return [line.slice(0, at), line.slice(at + 1).trim().replace(/^['"]|['"]$/g, '')]; }));
const url = env.EXPO_PUBLIC_SUPABASE_URL;
assert.equal(new URL(url).hostname, 'brcwbinkffupgsebwbpl.supabase.co');
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, env.SUPABASE_SERVICE_ROLE_KEY, options);
const clients = []; const ids = []; const objects = [];
function ok(result) { if (result.error) throw new Error(result.error.message); return result.data; }
async function createFixture(email, password) {
  const data = ok(await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name: 'verification fixture' } }));
  ids.push(data.user.id);
  const client = createClient(url, env.EXPO_PUBLIC_SUPABASE_ANON_KEY, options);
  ok(await client.auth.signInWithPassword({ email, password })); clients.push(client); return client;
}
try {
  const one = await createFixture(`brief-one-${randomUUID()}@example.com`, `Brief-${randomUUID()}!`);
  const two = await createFixture(`brief-two-${randomUUID()}@example.com`, `Brief-${randomUUID()}!`);
  const shelf = ok(await one.from('shelves').select('*'))[0]; assert.equal(shelf.name, 'apps');
  const destination = randomUUID(), folder = randomUUID(), child = randomUUID();
  ok(await one.from('shelves').insert({ id: destination, name: 'move target' }));
  ok(await one.from('folders').insert({ id: folder, shelf_id: shelf.id, name: 'move fixture' }));
  ok(await one.from('projects').insert({ id: child, shelf_id: shelf.id, folder_id: folder, name: 'folder child' }));
  assert.ok((await two.from('folders').update({ shelf_id: destination }).eq('id', folder).select()).data?.length === 0);
  ok(await one.rpc('apply_changes', { p_changes: [{ table: 'folders', verb: 'update', row: { id: folder, shelf_id: destination } }] }));
  assert.equal(ok(await one.from('projects').select('shelf_id').eq('id', child).single()).shelf_id, destination);
  ok(await one.from('folders').delete().eq('id', folder));
  assert.equal(ok(await one.from('projects').select('folder_id').eq('id', child).single()).folder_id, null);
  const keptBrief = randomUUID();
  ok(await one.from('briefs').insert({ id: keptBrief, project_id: child, text: 'shelf removal preserves this brief', kind: 'idea' }));
  ok(await one.from('shelves').delete().eq('id', destination));
  assert.equal(ok(await one.from('briefs').select('project_id').eq('id', keptBrief).single()).project_id, null);
  const project = randomUUID(), brief = randomUUID();
  ok(await one.rpc('apply_changes', { p_changes: [
    { table: 'projects', verb: 'upsert', row: { id: project, shelf_id: shelf.id, name: 'API fixture' } },
    { table: 'briefs', verb: 'upsert', row: { id: brief, project_id: project, text: 'verify **capture**', kind: 'glitch' } },
    { table: 'brief_lines', verb: 'upsert', row: { id: randomUUID(), brief_id: brief, text: 'a note survives project removal' } },
  ] }));
  assert.equal(ok(await two.from('briefs').select('id').eq('id', brief)).length, 0);
  assert.ok((await two.from('brief_lines').insert({ brief_id: brief, text: 'wrong owner' })).error);
  assert.ok((await one.rpc('apply_changes', { p_changes: [
    { table: 'briefs', verb: 'update', row: { id: brief, text: 'must roll back' } },
    { table: 'brief_lines', verb: 'upsert', row: { id: randomUUID(), brief_id: randomUUID(), text: 'invalid parent' } },
  ] })).error);
  assert.equal(ok(await one.from('briefs').select('text').eq('id', brief).single()).text, 'verify **capture**');
  const question = randomUUID();
  ok(await one.from('questions').insert({ id: question, brief_id: brief, question: 'choose', options: ['first','second'] }));
  assert.equal(ok(await one.from('briefs').select('state').eq('id', brief).single()).state, 'blocked');
  ok(await one.from('questions').update({ answer_picks: ['second'], answer_note: 'test note', answered_at: new Date().toISOString(), answered_via: 'app' }).eq('id', question));
  assert.equal(ok(await one.from('briefs').select('state').eq('id', brief).single()).state, 'open');
  ok(await one.from('projects').delete().eq('id', project));
  assert.equal(ok(await one.from('briefs').select('project_id').eq('id', brief).single()).project_id, null);
  assert.equal(ok(await one.from('brief_lines').select('id').eq('brief_id', brief)).length, 1);
  assert.ok(ok(await one.from('brief_history').select('id').eq('brief_id', brief)).length >= 3);
  const pc = randomUUID();
  ok(await one.from('pcs').insert({ id: pc, name: 'fixture pc', platform: 'fixture' }));
  const pairing = ok(await one.rpc('create_pc_pairing', { p_pc_id: pc }));
  assert.ok((await two.rpc('pair_pc', { p_code: pairing.code })).error);
  assert.equal(ok(await one.rpc('pair_pc', { p_code: pairing.code })), pc);
  assert.ok((await one.rpc('pair_pc', { p_code: pairing.code })).error);
  const path = `${ids[0]}/${randomUUID()}.txt`; objects.push(path);
  ok(await one.storage.from('brief-files').upload(path, new TextEncoder().encode('private fixture'), { contentType: 'text/plain' }));
  assert.ok((await two.storage.from('brief-files').download(path)).error);
  assert.equal(await ok(await one.storage.from('brief-files').download(path)).text(), 'private fixture');
  const anonymous = createClient(url, env.EXPO_PUBLIC_SUPABASE_ANON_KEY, options);
  const anonymousResult = await anonymous.from('briefs').select('id');
  assert.ok(anonymousResult.error || anonymousResult.data.length === 0);
  const device = async (body, client) => {
    const token = client ? (await client.auth.getSession()).data.session?.access_token : null;
    const response = await fetch(`${url}/functions/v1/device-login`, { method: 'POST', headers: { apikey: env.EXPO_PUBLIC_SUPABASE_ANON_KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
    return { status: response.status, body: await response.json() };
  };
  assert.equal((await device({ action: 'create' })).status, 401);
  const challenge = await device({ action: 'create' }, one); assert.equal(challenge.status, 200, JSON.stringify(challenge.body));
  const qr = new URL(challenge.body.qr); const loginId = qr.searchParams.get('id'); const secret = qr.searchParams.get('secret'); const proof = randomUUID().replaceAll('-','') + randomUUID().replaceAll('-','');
  assert.equal((await device({ action: 'request', id: loginId, secret: '0'.repeat(64), proof })).status, 400);
  assert.equal((await device({ action: 'request', id: loginId, secret, proof, device_name: 'API fixture recipient' })).status, 200);
  assert.equal((await device({ action: 'approve', id: loginId }, two)).status, 400);
  assert.equal((await device({ action: 'poll', id: loginId, proof: '0'.repeat(64) })).status, 400);
  assert.equal((await device({ action: 'poll', id: loginId, proof })).body.verification_hash, null);
  const approval = await device({ action: 'approve', id: loginId }, one); assert.equal(approval.status, 200, JSON.stringify(approval.body));
  const granted = await device({ action: 'poll', id: loginId, proof }); assert.equal(granted.status, 200);
  const recipient = createClient(url, env.EXPO_PUBLIC_SUPABASE_ANON_KEY, options); clients.push(recipient);
  assert.equal(ok(await recipient.auth.verifyOtp({ token_hash: granted.body.verification_hash, type: 'magiclink' })).user.id, ids[0]);
  assert.ok((await anonymous.auth.verifyOtp({ token_hash: granted.body.verification_hash, type: 'magiclink' })).error);
  assert.equal((await device({ action: 'ack', id: loginId, proof })).body.state, 'done');
  assert.equal((await device({ action: 'poll', id: loginId, proof })).body.verification_hash, null);
  console.log('PASS: real email login, bootstrap, atomic capture/rollback, two-account RLS, answers, history, project removal, single-use pairing and private storage');
  console.log('PASS: folder moves preserve contents and ownership; ungroup preserves projects; shelf removal preserves briefs');
  console.log('PASS: device sign-in requires owner approval and recipient proof; wrong owner/secret/proof rejected; one-time OTP creates correct account session');
} finally {
  if (objects.length) ok(await admin.storage.from('brief-files').remove(objects));
  await Promise.all(clients.map(client => client.auth.signOut()));
  for (const id of ids) ok(await admin.auth.admin.deleteUser(id));
  console.log('verification fixtures removed');
}
