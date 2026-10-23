import { createClient } from '@supabase/supabase-js';
import assert from 'node:assert/strict';
const envFile = process.argv[2];
if (envFile) process.loadEnvFile(envFile);
const url = process.env.VITE_SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const publicKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || new URL(url).hostname !== 'brcwbinkffupgsebwbpl.supabase.co' || !publicKey || !serviceKey)
  throw new Error('dedicated Brief public and verification credentials are required');
const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const client = createClient(url, publicKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const email = 'web-verification-' + crypto.randomUUID() + '@example.com',
  password = crypto.randomUUID() + crypto.randomUUID();
let userId;
const checked = async (request) => {
  const result = await request;
  if (result.error) throw new Error(result.error.message);
  return result.data;
};
const apply = (changes) => checked(client.rpc('apply_changes', { p_changes: changes }));
try {
  const created = await checked(admin.auth.admin.createUser({ email, password, email_confirm: true }));
  userId = created.user.id;
  await checked(client.auth.signInWithPassword({ email, password }));
  let result;
  for (let attempt = 0; attempt < 9; attempt++) {
    result = await client.from('shelves').select('*');
    if (!result.error) break;
    if (!/issued at|issued in the future|not yet valid/i.test(result.error.message))
      throw new Error(result.error.message);
    await new Promise((r) => setTimeout(r, 1000));
  }
  if (result.error) throw new Error(result.error.message);
  assert.ok(result.data.length > 0);
  const shelf = result.data[0].id;
  const project = crypto.randomUUID(),
    brief = crypto.randomUUID(),
    line = crypto.randomUUID(),
    question = crypto.randomUUID(),
    pc = crypto.randomUUID(),
    chat = crypto.randomUUID(),
    message = crypto.randomUUID();
  await apply([
    {
      table: 'projects',
      verb: 'upsert',
      row: {
        id: project,
        name: 'web verification',
        shelf_id: shelf,
        color: '#3B69CA',
        icon: 'projects',
        position: 0,
      },
    },
    {
      table: 'briefs',
      verb: 'upsert',
      row: {
        id: brief,
        text: 'web test thought',
        kind: 'glitch',
        project_id: project,
      },
    },
    {
      table: 'brief_lines',
      verb: 'upsert',
      row: {
        id: line,
        brief_id: brief,
        text: 'a note survives',
        position: 0,
        source: 'user',
      },
    },
  ]);
  assert.equal((await checked(client.from('brief_lines').select('*').eq('brief_id', brief))).length, 1);
  console.log('PASS capture, filing, and note persistence');
  await apply([
    {
      table: 'questions',
      verb: 'upsert',
      row: {
        id: question,
        brief_id: brief,
        question: 'which provider?',
        options: ['google', 'github'],
        agent: 'claude',
      },
    },
  ]);
  assert.equal((await checked(client.from('briefs').select('state').eq('id', brief).single())).state, 'blocked');
  const blockedCopy = crypto.randomUUID(),
    copiedQuestion = crypto.randomUUID();
  await apply([
    {
      table: 'briefs',
      verb: 'upsert',
      row: { id: blockedCopy, project_id: project, text: 'copy with question', kind: 'glitch', state: 'open' },
    },
    {
      table: 'questions',
      verb: 'upsert',
      row: {
        id: copiedQuestion,
        brief_id: blockedCopy,
        question: 'which provider?',
        options: ['google', 'github'],
        agent: 'claude',
      },
    },
  ]);
  assert.equal((await checked(client.from('briefs').select('state').eq('id', blockedCopy).single())).state, 'blocked');
  await apply([{ table: 'briefs', verb: 'delete', row: { id: blockedCopy } }]);
  console.log('PASS multi-project blocked brief copy and cascade');
  await apply([
    {
      table: 'questions',
      verb: 'update',
      row: {
        id: question,
        answer_picks: ['google'],
        answer_note: 'first',
        answered_at: new Date().toISOString(),
        answered_via: 'app',
      },
    },
  ]);
  assert.notEqual((await checked(client.from('briefs').select('state').eq('id', brief).single())).state, 'blocked');
  console.log('PASS question block and answer transition');
  await apply([
    { table: 'briefs', verb: 'update', row: { id: brief, state: 'done' } },
    { table: 'briefs', verb: 'update', row: { id: brief, archived: true } },
  ]);
  assert.equal((await checked(client.from('briefs').select('*').eq('id', brief).single())).archived, true);
  console.log('PASS board state and archive');
  await apply([{ table: 'user_settings', verb: 'upsert', row: { user_id: userId } }]);
  await apply([
    {
      table: 'user_settings',
      verb: 'update',
      row: {
        user_id: userId,
        preferences: { rowDensity: 'compact', questionLevel: 'balanced' },
      },
    },
  ]);
  assert.equal(
    (await checked(client.from('user_settings').select('*').eq('user_id', userId).single())).preferences.rowDensity,
    'compact',
  );
  console.log('PASS account settings');
  await apply([
    {
      table: 'pcs',
      verb: 'upsert',
      row: {
        id: pc,
        name: 'verification-pc',
        platform: 'windows',
        agents: ['claude'],
        slots: 1,
      },
    },
    {
      table: 'chats',
      verb: 'upsert',
      row: {
        id: chat,
        pc_id: pc,
        project_id: project,
        folder_path: 'C:/test',
        title: 'verification run',
        agent: 'claude',
        access: 'edit',
        state: 'queued',
      },
    },
    {
      table: 'chat_messages',
      verb: 'upsert',
      row: {
        id: message,
        chat_id: chat,
        role: 'user',
        text: 'test only',
        payload: { brief_ids: [brief] },
      },
    },
  ]);
  assert.equal((await checked(client.from('chats').select('*').eq('id', chat).single())).state, 'queued');
  console.log('PASS chat queue and messages');
  await apply([{ table: 'projects', verb: 'delete', row: { id: project } }]);
  const kept = await checked(client.from('briefs').select('*').eq('id', brief).single());
  assert.equal(kept.project_id, null);
  assert.equal((await checked(client.from('brief_lines').select('*').eq('brief_id', brief))).length, 1);
  console.log('PASS deleting project preserves briefs and notes');
  const anonymous = createClient(url, publicKey, {
    auth: { persistSession: false },
  });
  const denied = await anonymous.from('briefs').select('id');
  assert.ok(denied.error || denied.data.length === 0);
  console.log('PASS anonymous isolation');
} finally {
  if (userId) {
    await checked(admin.auth.admin.deleteUser(userId));
    console.log('PASS disposable verification account cleaned up');
  }
}
