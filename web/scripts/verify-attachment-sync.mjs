import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { syncAttachments } from '../src/data/attachments.ts';

if (process.argv[2]) process.loadEnvFile(process.argv[2]);
const url = process.env.VITE_SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const publicKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || new URL(url).hostname !== 'brcwbinkffupgsebwbpl.supabase.co' || !publicKey || !serviceKey)
  throw new Error('dedicated Brief public and verification credentials are required');
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, serviceKey, options);
const web = createClient(url, publicKey, options);
const mobile = createClient(url, publicKey, options);
const checked = async (operation) => {
  const reply = await operation;
  if (reply.error) throw new Error(reply.error.message);
  return reply.data;
};
const email = `attachment-verification-${crypto.randomUUID()}@example.com`;
const password = crypto.randomUUID() + crypto.randomUUID();
let userId;
const objects = [];
try {
  userId = (await checked(admin.auth.admin.createUser({ email, password, email_confirm: true }))).user.id;
  await checked(web.auth.signInWithPassword({ email, password }));
  await checked(mobile.auth.signInWithPassword({ email, password }));
  for (let attempt = 0; ; attempt++) {
    const result = await web.from('briefs').select('id').limit(1);
    if (!result.error) break;
    if (attempt >= 8 || !/issued at|issued in the future|not yet valid/i.test(result.error.message))
      throw new Error(result.error.message);
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  const brief = crypto.randomUUID(),
    attachment = crypto.randomUUID(),
    following = crypto.randomUUID();
  const filename = '{ED165018-81D9-47E4-BBAF-2C22BD43724E}.png';
  const badPath = `${userId}/${attachment}/${filename}`;
  const png = new Blob(
    [
      Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==',
        'base64',
      ),
    ],
    { type: 'image/png' },
  );
  const rejected = await web.storage.from('brief-files').upload(badPath, png, { upsert: true });
  assert.ok(rejected.error);
  assert.match(rejected.error.message, /invalid key/i);
  console.log('PASS reproduced clipboard filename rejection on dedicated Brief Storage');
  let queued = [
    {
      id: crypto.randomUUID(),
      batch: 'attachment:0',
      key: 'id',
      table: 'attachments',
      verb: 'upsert',
      row: {
        id: attachment,
        user_id: userId,
        brief_id: brief,
        storage_path: badPath,
        name: filename,
        mime_type: 'image/png',
        size_bytes: png.size,
      },
    },
  ];
  await checked(
    web.rpc('apply_changes', {
      p_changes: [
        { table: 'briefs', verb: 'upsert', row: { id: brief, text: 'attachment recovery fixture', kind: 'idea' } },
      ],
    }),
  );
  const repaired = await syncAttachments(queued, {
    readBlob: async () => png,
    savePath: async (id, _old, path) => {
      queued = queued.map((m) => (m.id === id ? { ...m, row: { ...m.row, storage_path: path } } : m));
    },
    upload: async (path, blob, mime) => {
      assert.equal(queued[0].row.storage_path, path);
      await checked(web.storage.from('brief-files').upload(path, blob, { upsert: true, contentType: mime }));
      objects.push(path);
    },
  });
  await checked(
    web.rpc('apply_changes', { p_changes: repaired.map(({ table, verb, row, key }) => ({ table, verb, row, key })) }),
  );
  await checked(
    web.rpc('apply_changes', {
      p_changes: [
        {
          table: 'briefs',
          verb: 'upsert',
          row: { id: following, text: 'brief queued after image fixture', kind: 'idea' },
        },
      ],
    }),
  );
  const rows = await checked(mobile.from('briefs').select('id').in('id', [brief, following]));
  assert.equal(rows.length, 2);
  const image = await checked(mobile.from('attachments').select('*').eq('id', attachment).single());
  assert.equal(image.name, filename);
  assert.equal(image.storage_path, queued[0].row.storage_path);
  const downloaded = await checked(mobile.storage.from('brief-files').download(image.storage_path));
  assert.deepEqual(Buffer.from(await downloaded.arrayBuffer()), Buffer.from(await png.arrayBuffer()));
  console.log('PASS second signed-in client sees recovered image, original name and following brief');
  const reverse = crypto.randomUUID();
  await checked(
    mobile.rpc('apply_changes', {
      p_changes: [
        { table: 'briefs', verb: 'upsert', row: { id: reverse, text: 'mobile-to-web fixture', kind: 'idea' } },
      ],
    }),
  );
  assert.equal((await checked(web.from('briefs').select('id').eq('id', reverse).single())).id, reverse);
  console.log('PASS reverse client-to-web readback');
} finally {
  try {
    if (objects.length) await checked(web.storage.from('brief-files').remove(objects));
  } finally {
    if (userId) await checked(admin.auth.admin.deleteUser(userId));
  }
  console.log('PASS disposable fixture and uploaded objects cleaned up');
}
