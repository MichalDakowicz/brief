import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

async function load(path) {
  const source = fs.readFileSync(new URL(`../mobile/src/features/${path}.ts`, import.meta.url), 'utf8');
  return import(`data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source))}`);
}
const { DraftStorage } = await load('data/draftStorage');
const { CaptureAttempt } = await load('capture/captureAttempt');
const { captureDefaults, completeCapture } = await load('capture/captureDraft');
const { captureChanges } = await load('capture/captureChanges');
const { parseDraft } = await load('data/draftState');
const fresh = () => ({ text: '', projectIds: [], kind: 'idea', explicitKind: false, picture: null });
const deferred = () => { let resolve; let reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };

test('slow picture writes stay ordered and reopening waits for the newest completed draft', async () => {
  const first = deferred(); const writes = []; let saved = null;
  const disk = new DraftStorage({ getItem: async () => saved, setItem: async (key, value) => { writes.push(value); if (value === 'picture-1') await first.promise; saved = value; } });
  const one = disk.write('account:dump', 'picture-1'); const two = disk.write('account:dump', 'picture-2');
  let loaded = false; const read = disk.read('account:dump').then(value => { loaded = true; return value; });
  await Promise.resolve(); await Promise.resolve();
  assert.deepEqual(writes, ['picture-1']); assert.equal(loaded, false);
  first.resolve(); await Promise.all([one, two]);
  assert.equal(await read, 'picture-2'); assert.deepEqual(writes, ['picture-1', 'picture-2']);
});

test('draft write failure can retry without blocking other accounts or overwriting newer edits', async () => {
  const saved = new Map(); let fail = true;
  const disk = new DraftStorage({ getItem: async key => saved.get(key) ?? null, setItem: async (key, value) => { if (key === 'first' && fail) throw new Error('disk full'); saved.set(key, value); } });
  await assert.rejects(disk.write('first', 'old'), /disk full/);
  await disk.write('second', 'independent');
  fail = false; await disk.write('first', 'new'); await disk.retry('first', 'old');
  assert.equal(await disk.read('first'), 'new'); assert.equal(await disk.read('second'), 'independent');
  fail = true; await assert.rejects(disk.write('first', 'retry-me'), /disk full/);
  fail = false; await disk.retry('first', 'retry-me'); assert.equal(await disk.read('first'), 'retry-me');
});

test('quick completion persists before reopening and its retry cannot replace a later draft', async () => {
  const key = 'account:quick';
  const sent = { ...fresh(), text: 'submitted' };
  let saved = JSON.stringify(sent); let fail = false;
  const disk = new DraftStorage({ getItem: async () => saved, setItem: async (_, value) => { if (fail) throw new Error('disk full'); saved = value; } });
  const complete = value => JSON.stringify(completeCapture(JSON.parse(value), sent, { defaultKind: 'idea', keepProject: false }));
  await disk.update(key, complete);
  assert.equal(JSON.parse(await disk.read(key)).text, '');
  await disk.write(key, JSON.stringify(sent));
  fail = true;
  await assert.rejects(disk.update(key, complete), /disk full/);
  fail = false;
  const newer = { ...sent, projectIds: ['new selection'] };
  await disk.write(key, JSON.stringify(newer));
  await disk.update(key, complete, true);
  assert.deepEqual(JSON.parse(await disk.read(key)), newer);
});

test('old drafts gain new fields; corrupt or wrong-shaped saved values cannot replace them', () => {
  assert.deepEqual(parseDraft(fresh(), '{"text":"kept"}'), { ...fresh(), text: 'kept' });
  for (const value of ['{broken', 'null', '4', '"text"', '[]']) assert.throws(() => parseDraft(fresh(), value));
});

test('default kind changes only an empty, unpicked draft', () => {
  assert.equal(captureDefaults(fresh(), 'research').kind, 'research');
  for (const draft of [{ ...fresh(), text: 'active words' }, { ...fresh(), picture: { base64: 'image' } }, { ...fresh(), explicitKind: true }]) assert.equal(captureDefaults(draft, 'research'), draft);
});

test('save completion preserves text typed while an earlier drop is being saved', () => {
  const sent = { ...fresh(), text: 'first thought', projectIds: ['p'] }; const current = { ...sent, text: 'next thought' };
  assert.equal(completeCapture(current, sent, { defaultKind: 'question', keepProject: false }), current);
});

test('save clears only the sent photo and preserves newer project/kind selections', () => {
  const photo = { base64: 'old', mime: 'image/jpeg', name: 'old.jpg' };
  const sent = { ...fresh(), text: 'thought', picture: photo, projectIds: ['old'] };
  const current = { ...sent, projectIds: ['new'], kind: 'design', explicitKind: true, picture: { ...photo, base64: 'new' } };
  const result = completeCapture(current, sent, { defaultKind: 'research', keepProject: false });
  assert.equal(result.text, ''); assert.equal(result.picture, current.picture);
  assert.deepEqual(result.projectIds, ['new']); assert.equal(result.kind, 'design'); assert.equal(result.explicitKind, true);
});

test('fresh captures honor last-project preference and reset manual kind for the next draft', () => {
  const sent = { ...fresh(), text: 'saved', projectIds: ['p', 'q'], kind: 'glitch', explicitKind: true };
  const cleared = completeCapture(sent, sent, { defaultKind: 'research', keepProject: false });
  assert.deepEqual(cleared, { ...fresh(), kind: 'research' });
  assert.deepEqual(completeCapture(sent, sent, { defaultKind: 'research', keepProject: true }).projectIds, ['p', 'q']);
  assert.deepEqual(completeCapture(sent, sent, { defaultKind: 'research', keepProject: false, projectId: 'fixed' }).projectIds, ['fixed']);
});

test('rapid repeated drop starts one save; uncertain retry retains every generated row ID', async () => {
  const attempt = new CaptureAttempt(); const saving = deferred(); let builds = 0; let saves = 0;
  const build = () => ({ ids: [`brief-${++builds}`, `note-${builds}`] });
  const first = attempt.run('same draft', build, async () => { saves++; await saving.promise; });
  assert.equal(await attempt.run('same draft', build, async () => { saves++; }), undefined);
  saving.reject(new Error('write interrupted')); await assert.rejects(first, /write interrupted/);
  const result = await attempt.run('same draft', build, async () => { saves++; });
  assert.deepEqual(result.ids, ['brief-1', 'note-1']); assert.equal(builds, 1); assert.equal(saves, 2);
  const next = await attempt.run('same draft', build, async () => {}); assert.equal(next.ids[0], 'brief-2');
});

test('one multi-project capture preserves every thought, note, photo and filing order', () => {
  const draft = { ...fresh(), projectIds: ['second', 'first'], kind: 'glitch', picture: { base64: 'AAAA', name: 'crop.jpg', mime: 'image/jpeg', crop: { rotation: 90 } } };
  let id = 0; const changes = captureChanges([{ text: 'Title', notes: ['one', 'two'] }], draft, 'owner', () => `id-${++id}`, 'now');
  const briefs = changes.filter(item => item.table === 'briefs');
  assert.deepEqual(briefs.map(item => item.row.project_id), ['second', 'first']);
  assert.equal(changes.filter(item => item.table === 'brief_lines').length, 4);
  assert.deepEqual(changes.filter(item => item.table === 'attachments').map(item => item.upload.base64), ['AAAA', 'AAAA']);
  assert.equal(draft.picture.base64, 'AAAA');
  for (const brief of briefs) assert.deepEqual(changes.filter(item => item.table === 'brief_lines' && item.row.brief_id === brief.row.id).map(item => item.row.text), ['one', 'two']);
});

test('oversized raw/project drops fail before allocating IDs or starting partial work', () => {
  let ids = 0;
  assert.throws(() => captureChanges(Array.from({ length: 51 }, () => ({ text: 'line', notes: [] })), { ...fresh(), projectIds: ['p', 'q'] }, 'owner', () => String(++ids), 'now'), /drop fewer lines at once/);
  assert.equal(ids, 0);
});
