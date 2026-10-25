import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

async function load(file) {
  const source = fs.readFileSync(new URL(`../mobile/src/ui/${file}.ts`, import.meta.url), 'utf8');
  return import(`data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source))}`);
}
const { ToastQueue } = await load('toastQueue');
const { ToastClock } = await load('toastClock');

test('version later survives queue restoration, and new versions still show', () => {
  const queue = new ToastQueue(); let later = 0; let notes = 0;
  queue.add({ text: 'update', tone: 'update', version: '1.17', notes: () => notes++, later: () => later++ });
  const id = queue.items[0].id;
  queue.finish(id, 'notes'); assert.equal(notes, 1); assert.equal(queue.items.length, 1);
  queue.finish(id, 'later'); queue.finish(id, 'later'); assert.equal(later, 1);
  const restored = new ToastQueue(); restored.restoreDeferredVersions(queue.deferred);
  restored.add({ text: 'same', tone: 'update', version: '1.17' }); assert.equal(restored.items.length, 0);
  restored.add({ text: 'next', tone: 'update', version: '1.18' }); assert.equal(restored.items.length, 1);
  restored.restoreDeferredVersions(['1.18']); assert.equal(restored.items.length, 0);
});

test('question action consumes callback once without committing', () => {
  const queue = new ToastQueue(); let answered = 0; let committed = 0;
  queue.add({ text: 'question', tone: 'waiting', answer: () => answered++, commit: () => committed++ });
  const id = queue.items[0].id; queue.finish(id, 'answer'); queue.finish(id, 'answer');
  assert.equal(answered, 1); assert.equal(committed, 0);
});

test('covered undo retains identity and consumes only its remaining visible time', () => {
  const queue = new ToastQueue(); const clock = new ToastClock(5000);
  queue.add({ text: 'removed', tone: 'undo' }); const undo = queue.items[0];
  clock.resume(100); clock.pause(2100);
  queue.add({ text: 'sync failed', tone: 'error' });
  assert.equal(queue.items[0], undo);
  queue.finish(queue.items[1].id, 'commit');
  assert.equal(queue.items[0], undo);
  clock.resume(90000); clock.pause(91000);
  assert.equal(clock.remaining, 2000);
});

test('replacement and queue overflow settle evicted work exactly once', () => {
  const queue = new ToastQueue(); let commits = 0; let undos = 0;
  queue.add({ text: 'first', tone: 'undo', commit: () => commits++, undo: () => undos++ });
  const first = queue.items[0].id;
  queue.add({ text: 'second', tone: 'undo', commit: () => commits++ });
  queue.finish(first, 'commit'); queue.finish(first, 'undo');
  assert.equal(commits, 1); assert.equal(undos, 0);
  queue.add({ text: 'third' }); queue.add({ text: 'fourth' });
  assert.deepEqual(queue.items.map(item => item.text), ['third', 'fourth']);
  assert.equal(commits, 2);
});

test('rapid undo, expiry, retry and dismiss callbacks cannot consume an entry twice', () => {
  for (const action of ['undo', 'retry', 'commit']) {
    const queue = new ToastQueue(); const called = [];
    queue.add({ text: action, undo: () => called.push('undo'), retry: () => called.push('retry'), commit: () => called.push('commit') });
    const id = queue.items[0].id;
    queue.finish(id, action); queue.finish(id, action); queue.finish(id, 'commit');
    assert.deepEqual(called, [action]); assert.deepEqual(queue.items.map(item => item.text), action === 'undo' ? ['restored'] : []);
  }
});

test('undo gives one-second feedback unless its callback provides a follow-up', () => {
  const queue = new ToastQueue();
  queue.add({ text: 'change', tone: 'undo', scope: 'account', undo: () => {} });
  queue.finish(queue.items[0].id, 'undo');
  assert.deepEqual(queue.items.map(({ text, duration, scope }) => ({ text, duration, scope })), [{ text: 'restored', duration: 1000, scope: 'account' }]);
  queue.add({ text: 'change', tone: 'undo', undo: () => queue.add({ text: 'back in dump', duration: 1000 }) });
  queue.finish(queue.items.at(-1).id, 'undo');
  assert.equal(queue.items.at(-1).text, 'back in dump');
});

test('sign-out cancels account UI callbacks without committing held durable work', () => {
  const queue = new ToastQueue(); let commits = 0;
  queue.add({ text: 'private removal', scope: 'first', tone: 'undo', commit: () => commits++ });
  const id = queue.items[0].id;
  queue.add({ text: 'unrelated', scope: 'second' });
  queue.clearScope('first'); queue.finish(id, 'commit');
  assert.equal(commits, 0); assert.deepEqual(queue.items.map(item => item.scope), ['second']);
});

test('pause/resume is idempotent across repeated foreground and overlay events', () => {
  const clock = new ToastClock(5000);
  clock.resume(100); clock.resume(400); clock.pause(1100); clock.pause(90000);
  assert.equal(clock.remaining, 4000);
  clock.resume(100000); clock.pause(102000);
  assert.equal(clock.remaining, 2000);
  clock.resume(200000); clock.pause(210000);
  assert.equal(clock.remaining, 0);
});

test('finishing a toast before invoking its callback allows synchronous follow-up toasts', () => {
  const queue = new ToastQueue();
  queue.add({ text: 'removed', undo: () => queue.add({ text: 'restored' }) });
  queue.finish(queue.items[0].id, 'undo');
  assert.deepEqual(queue.items.map(item => item.text), ['restored']);
});
