import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

async function load(path) {
  const source = fs.readFileSync(new URL(`../mobile/src/features/${path}.ts`, import.meta.url), 'utf8');
  return import(`data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source))}`);
}
const { parseEntryURL, bypassEntryURL, notificationTarget, entryRoute } = await load('navigation/entryTarget');
const { EntryInbox } = await load('navigation/entryInbox');
const { launchDuration } = await load('auth/launchTiming');
const id = '12345678-1234-4234-8234-123456789012';
const questionId = '22345678-1234-4234-8234-123456789012';
const entry = (key, type = 'chat', notification = true) => ({ key, target: { type, id }, notification });
function memory(raw = null) {
  return { value: raw, async getItem() { return this.value; }, async setItem(key, value) { this.value = value; } };
}

test('external routes accept only documented Brief destinations and record IDs', () => {
  assert.deepEqual(parseEntryURL('brief://capture?keyboard=1'), { type: 'capture' });
  assert.deepEqual(parseEntryURL('brief://inbox/'), { type: 'inbox' });
  for (const type of ['question', 'brief', 'chat', 'project']) assert.deepEqual(parseEntryURL(`brief://${type}/${id}`), { type, id });
  for (const value of ['', 'invalid', 'https://brief/chat/' + id, 'brief://chat/bad-id', 'brief://chat/' + id + '/extra', 'brief://user@chat/' + id, 'brief://capture/extra', 'brief://settings', 'brief://question/%2F']) assert.equal(parseEntryURL(value), undefined);
});

test('bypass recognizes precise destinations and auth callbacks, not incidental words', () => {
  for (const url of ['brief://capture', `brief://chat/${id}`, 'brief://auth/callback?code=secret', 'brief://reset?code=secret']) assert.equal(bypassEntryURL(url), true);
  for (const url of ['https://example.com/chat', 'brief://some-chat', 'brief://auth/other', 'brief://reset/other']) assert.equal(bypassEntryURL(url), false);
});

test('notification destinations prefer questions and preserve chat/legacy brief contracts', () => {
  assert.deepEqual(notificationTarget({ questionId, briefId: id }), { type: 'question', id: questionId });
  assert.deepEqual(notificationTarget({ chatId: id }), { type: 'chat', id });
  assert.deepEqual(notificationTarget({ briefId: id }), { type: 'brief', id });
  assert.deepEqual(notificationTarget({ url: 'brief://capture' }), { type: 'capture' });
  assert.equal(notificationTarget({ chatId: '../private', briefId: 123 }), undefined);
});

test('question destinations wait for account data and open shared answer model', () => {
  assert.equal(entryRoute({ type: 'question', id: questionId }, []), undefined);
  assert.deepEqual(entryRoute({ type: 'question', id: questionId }, [{ id: questionId, brief_id: id }]), { screen: 'brief', id, answer: true });
  assert.deepEqual(entryRoute({ type: 'chat', id }, []), { screen: 'chat', id });
});

test('pending destination survives restart/sign-in and notification receipt prevents replay', async () => {
  const disk = memory(); const inbox = new EntryInbox(disk); await inbox.load();
  await inbox.enqueue({ ...entry('notification-1'), userId: id });
  const restarted = new EntryInbox(disk);
  assert.deepEqual(await restarted.load(), { ...entry('notification-1'), userId: id });
  await restarted.consume('notification-1');
  const next = new EntryInbox(disk); assert.equal(await next.load(), undefined);
  assert.equal(await next.enqueue(entry('notification-1')), undefined);
  assert.deepEqual(await next.enqueue(entry('notification-2')), entry('notification-2'));
});

test('newer tap survives late completion of an older destination', async () => {
  const disk = memory(); const inbox = new EntryInbox(disk); await inbox.load();
  await Promise.all([inbox.enqueue(entry('old')), inbox.enqueue(entry('new')), inbox.consume('old')]);
  const restart = new EntryInbox(disk); assert.deepEqual(await restart.load(), entry('new'));
});

test('failed destination persistence retries without consuming work or notification', async () => {
  const disk = memory(); const inbox = new EntryInbox(disk); await inbox.load();
  await inbox.enqueue(entry('keep'));
  const write = disk.setItem; disk.setItem = async () => { throw new Error('disk full'); };
  await assert.rejects(inbox.consume('keep'), /disk full/);
  disk.setItem = write;
  assert.deepEqual(await new EntryInbox(disk).load(), entry('keep'));
  await inbox.consume('keep'); assert.equal(await new EntryInbox(disk).load(), undefined);
});

test('corrupt or invalid saved routes do not become navigation', async () => {
  for (const raw of ['{bad', 'null', '[]', JSON.stringify({ pending: { ...entry('bad'), target: { type: 'settings' } } }), JSON.stringify({ pending: { ...entry('bad'), target: { type: 'brief', id: '..' } } })]) assert.equal(await new EntryInbox(memory(raw)).load(), undefined);
});

test('ordinary repeated URL entries can reopen after prior consumption', async () => {
  const inbox = new EntryInbox(memory()); await inbox.load();
  await inbox.enqueue(entry('url-1', 'brief', false)); await inbox.consume('url-1');
  assert.deepEqual(await inbox.enqueue(entry('url-2', 'brief', false)), entry('url-2', 'brief', false));
});

test('launch durations preserve reviewed full, restored, reduced and no-animation paths', () => {
  const base = { bypass: false, reduced: false, short: false, signedIn: false, resolvedAt: 0 };
  assert.equal(launchDuration(base), 7180);
  assert.equal(launchDuration({ ...base, signedIn: true }), 6500);
  assert.equal(launchDuration({ ...base, signedIn: true, short: true }), 800);
  assert.equal(launchDuration({ ...base, reduced: true }), 200);
  assert.equal(launchDuration({ ...base, bypass: true }), 0);
  assert.equal(launchDuration({ ...base, resolvedAt: 8000 }), 8680);
});
