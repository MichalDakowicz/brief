import test from 'node:test';
import assert from 'node:assert/strict';
import { OutboxWakeup, RejectedChangesError, undoCapture, closeCaptureUndo, visibleMutations, pendingMutations, nextOutboxBatch, overlay, gate, uuid, change, capture, fixture } from './capture-sync-fixture.mjs';

test('capture is uploaded while its undo remains open; sent receipts never mask remote edits', async () => {
  const f = fixture(); await f.box.change(() => capture()); await f.flush();
  assert.equal(f.state.remote.briefs[0].text, 'thought'); assert.equal(f.state.remote.brief_lines[0].text, 'note');
  assert.equal(pendingMutations(f.box.items).length, 0); assert.equal(visibleMutations(f.box.items).length, 0);
  assert.ok(f.box.items.every(item => item.sent && !item.undoClosed));
  f.state.remote.briefs[0].text = 'later remote edit';
  assert.equal(overlay(f.state.remote, visibleMutations(f.box.items)).briefs[0].text, 'later remote edit');
  await f.box.change(items => closeCaptureUndo(items, 'capture')); assert.equal(f.box.items.length, 0);
});

test('a hung snapshot refresh leaves the writer available for the next capture', async () => {
  const f = fixture(capture('before-refresh'));
  const wakeup = new OutboxWakeup();
  const pendingRefresh = gate();
  let refreshes = 0;
  const wake = () => wakeup.run(async () => { await f.flush(); return true; }, () => { refreshes++; return pendingRefresh.promise; });
  await wake();
  assert.equal(refreshes, 1);
  await f.box.change(items => [...items, ...capture('during-refresh')]);
  await wake();
  assert.equal(refreshes, 2);
  assert.deepEqual(f.state.remote.briefs.map(row => row.id), ['before-refresh', 'during-refresh']);
  assert.equal(pendingMutations(f.box.items).length, 0);
});

test('undo before any upload cancels only the capture and its local dependents', async () => {
  const kept = change('independent', 'briefs', { id: 'existing', text: 'keep edit' }, { verb: 'update' });
  const f = fixture([...capture(), change('later', 'brief_lines', { id: 'later', brief_id: 'capture', text: 'later note' }), kept]);
  await f.undo('capture'); assert.deepEqual(f.box.items, [kept]); await f.flush();
  assert.equal(f.state.events.includes('upsert'), false); assert.equal(f.state.remote.briefs.length, 0);
});

test('undo during delayed upload is durable and removes parent, notes and uploaded object', async () => {
  const f = fixture(capture('capture', true)); const started = gate(); const upload = gate();
  const original = f.operations.upload; f.operations.upload = async item => { await original(item); started.resolve(); await upload.promise; };
  const flushing = f.flush(); await started.promise; await f.undo('capture');
  assert.equal(overlay(f.state.cache, visibleMutations(f.box.items)).briefs.length, 0);
  assert.ok(JSON.parse(f.state.saved).some(item => item.compensating));
  upload.resolve(); await flushing;
  assert.equal(f.state.remote.briefs.length, 0); assert.equal(f.state.remote.brief_lines.length, 0); assert.equal(f.state.remote.attachments.length, 0);
  assert.equal(f.state.files.size, 0); assert.equal(f.box.items.length, 0);
  assert.ok(f.state.events.indexOf('delete') < f.state.events.indexOf('cleanup'));
});

test('undo while apply acknowledgement is delayed cannot race into resurrection', async () => {
  const f = fixture(capture()); const applied = gate(); const reply = gate(); const apply = f.operations.apply;
  f.operations.apply = async items => { await apply(items); if (items[0].verb === 'upsert') { applied.resolve(); await reply.promise; } };
  const flushing = f.flush(); await applied.promise; await f.undo('capture'); reply.resolve(); await flushing;
  assert.equal(f.state.remote.briefs.length, 0); assert.equal(f.box.items.length, 0);
});

test('undo after acknowledgement preserves unrelated edits and cleans all capture children', async () => {
  const f = fixture(capture('capture', true)); await f.flush();
  f.state.remote.briefs.push({ id: 'other', text: 'newer unrelated words' });
  await f.box.change(items => [...items, change('other-edit', 'briefs', { id: 'other', text: 'keep this edit' }, { verb: 'update' })]);
  await f.undo('capture'); await f.flush();
  assert.deepEqual(f.state.remote.briefs, [{ id: 'other', text: 'keep this edit' }]);
  assert.equal(f.state.files.size, 0); assert.equal(f.box.items.length, 0);
});

test('offline capture survives restart and syncs without a toast dismissal', async () => {
  const first = fixture(); await first.box.change(() => capture('offline', true));
  assert.equal(first.state.events.includes('upload'), false);
  const restarted = fixture(JSON.parse(first.state.saved)); await restarted.flush();
  assert.equal(restarted.state.remote.briefs[0].id, 'offline'); assert.equal(restarted.state.remote.attachments.length, 1);
  await restarted.undo('offline'); await restarted.flush(); assert.equal(restarted.state.remote.briefs.length, 0);
});

test('lost server reply and restart undo using only the parent ID', async () => {
  const f = fixture(capture('lost', true)); const apply = f.operations.apply; let lost = true;
  f.operations.apply = async items => { await apply(items); if (lost) { lost = false; throw new Error('reply lost'); } };
  await assert.rejects(f.flush(), /reply lost/); assert.equal(f.state.remote.briefs.length, 1);
  await f.undo('lost'); const saved = JSON.parse(f.state.saved);
  const restarted = fixture(saved); restarted.state.remote = f.state.remote; restarted.state.files = f.state.files;
  const undo = restarted.operations.apply;
  restarted.operations.apply = async items => {
    assert.deepEqual(items.map(item => [item.table, item.verb, item.row.id]), [['briefs', 'upsert', 'lost'], ['briefs', 'delete', 'lost']]);
    await undo(items);
  };
  await restarted.flush(); assert.equal(restarted.state.remote.briefs.length, 0); assert.equal(restarted.state.files.size, 0); assert.equal(restarted.box.items.length, 0);
});

test('failed capture persistence never publishes or uploads an accepted-looking draft', async () => {
  const f = fixture(); f.state.failWrite = true;
  await assert.rejects(f.box.change(() => capture()), /disk full/); assert.equal(f.box.items.length, 0);
  await f.flush(); assert.equal(f.state.remote.briefs.length, 0); assert.equal(f.state.events.includes('upsert'), false);
  f.state.failWrite = false; await f.box.change(() => capture()); await f.flush(); assert.equal(f.state.remote.briefs.length, 1);
});

test('cache failure retains replayable create and does not publish a sent receipt', async () => {
  const f = fixture(capture()); f.state.failCache = true;
  await assert.rejects(f.flush(), /cache full/); assert.ok(f.box.items.every(item => !item.sent));
  f.state.failCache = false; await f.flush(); assert.equal(f.state.remote.briefs.length, 1); assert.ok(f.box.items.every(item => item.sent));
});

test('failed inverse persistence leaves the durable receipt available for retry', async () => {
  const f = fixture(capture()); await f.flush(); const before = f.state.saved; f.state.failWrite = true;
  await assert.rejects(f.undo('capture'), /disk full/); assert.equal(f.state.saved, before); assert.equal(f.state.remote.briefs.length, 1);
  f.state.failWrite = false; await f.undo('capture'); await f.flush(); assert.equal(f.state.remote.briefs.length, 0);
});

test('cleanup failure persists the delete acknowledgement for restart without re-creating rows', async () => {
  const f = fixture(capture('cleanup', true)); await f.flush(); await f.undo('cleanup');
  f.operations.cleanup = async () => { throw new Error('storage unavailable'); };
  await assert.rejects(f.flush(), /storage unavailable/); assert.equal(f.state.remote.briefs.length, 0);
  assert.ok(f.box.items.every(item => item.sent && item.compensating));
  const restarted = fixture(JSON.parse(f.state.saved)); restarted.state.files = f.state.files; await restarted.flush();
  assert.equal(restarted.state.events.includes('upsert'), false); assert.equal(restarted.state.events.includes('delete'), false);
  assert.equal(restarted.state.files.size, 0); assert.equal(restarted.box.items.length, 0);
});

test('unrelated held deletion and ordinary edits cannot delay a fresh capture or its inverse', async () => {
  const held = change('held', 'briefs', { id: 'old' }, { verb: 'delete', held: true });
  const edit = change('edit', 'briefs', { id: 'other', text: 'waiting edit' }, { verb: 'update' });
  const f = fixture([held, edit, ...capture()]); await f.flush();
  assert.equal(f.state.remote.briefs[0].id, 'capture'); assert.deepEqual(f.box.items.slice(0, 2), [held, edit]);
  await f.undo('capture'); await f.flush(); assert.equal(f.state.remote.briefs.length, 0); assert.deepEqual(f.box.items, [held, edit]);
});

test('capture cannot pass a held parent creation or deletion on the same project', () => {
  const held = change('project', 'projects', { id: 'project' }, { held: true });
  assert.deepEqual(nextOutboxBatch([held, ...capture()]), []);
  assert.equal(nextOutboxBatch([held, ...capture().map(item => item.table === 'briefs' ? { ...item, row: { ...item.row, project_id: 'other' } } : item)]).length, 2);
});

test('rapid distinct captures stay ordered and toast closure does not lose a later undo', async () => {
  const f = fixture(); await Promise.all([f.box.change(items => [...items, ...capture('one')]), f.box.change(items => [...items, ...capture('two')])]);
  await f.box.change(items => closeCaptureUndo(items, 'one')); await f.flush();
  assert.deepEqual(f.state.remote.briefs.map(row => row.id), ['one', 'two']);
  assert.ok(f.box.items.every(item => item.batch === 'two')); await f.undo('two'); await f.flush();
  assert.deepEqual(f.state.remote.briefs.map(row => row.id), ['one']); assert.equal(f.box.items.length, 0);
});

test('account disposal during upload prevents later apply and leaves only that account replayable', async () => {
  const f = fixture(capture('account', true)); const started = gate(); const upload = gate();
  f.operations.upload = async () => { started.resolve(); await upload.promise; };
  const flushing = f.flush(); await started.promise; f.state.active = false; upload.resolve(); await flushing;
  assert.equal(f.state.events.includes('upsert'), false); assert.ok(f.box.items.every(item => item.attempted && !item.sent));
  const other = fixture(); await other.flush(); assert.equal(other.box.items.length, 0);
});

test('serialized undo before the attempted marker prevents a stale selected group uploading', async () => {
  const f = fixture(capture()); const original = f.box.change.bind(f.box); let raced = false;
  f.box.change = update => {
    if (!raced) { raced = true; void original(items => undoCapture(items, 'capture', f.state.cache, uuid)); }
    return original(update);
  };
  await f.flush(); assert.equal(f.state.events.includes('upsert'), false); assert.equal(f.box.items.length, 0);
});

test('shared picture path is retained for an attachment outside the undone capture', async () => {
  const f = fixture(capture('shared', true)); await f.flush();
  f.state.remote.attachments.push({ id: 'copy', brief_id: 'unrelated', storage_path: 'owner/shared-picture' });
  await f.undo('shared'); await f.flush(); assert.equal(f.state.files.has('owner/shared-picture'), true);
  assert.equal(f.state.remote.attachments[0].id, 'copy');
});

test('slow cache write keeps the create replayable until cache durability, including toast closure', async () => {
  const f = fixture(capture('slow-cache', true)); const writing = gate(); const finish = gate(); const acknowledge = f.operations.acknowledge;
  f.operations.acknowledge = async items => { writing.resolve(); await finish.promise; await acknowledge(items); };
  const flushing = f.flush(); await writing.promise;
  assert.ok(JSON.parse(f.state.saved).every(item => !item.sent)); assert.ok(f.box.items.some(item => item.upload));
  await f.box.change(items => closeCaptureUndo(items, 'slow-cache')); finish.resolve(); await flushing;
  assert.equal(f.box.items.length, 0); assert.equal(f.state.remote.briefs.length, 1);
  assert.deepEqual(f.state.events.slice(-3), ['cache', 'durable', 'published']);
});

test('one multi-project capture uploads atomically and undo removes each parent and picture', async () => {
  const rows = ['first', 'second'].flatMap(id => capture(id, true).map(item => ({ ...item, batch: 'multiple', row: item.table === 'briefs' ? { ...item.row, project_id: id } : item.row })));
  const f = fixture(rows); await f.flush();
  assert.deepEqual(f.state.remote.briefs.map(row => row.project_id), ['first', 'second']);
  assert.equal(f.state.remote.brief_lines.length, 2); assert.equal(f.state.files.size, 2);
  assert.equal(f.state.events.filter(event => event === 'upsert').length, 1);
  await f.undo('multiple'); await f.flush();
  assert.equal(f.state.remote.briefs.length, 0); assert.equal(f.state.remote.brief_lines.length, 0); assert.equal(f.state.files.size, 0);
});

test('undo cancels a deterministically rejected create without endlessly replaying its children', async () => {
  const f = fixture(capture('rejected', true)); let requests = 0;
  f.operations.apply = async () => { requests++; throw new RejectedChangesError('foreign key rejected'); };
  await assert.rejects(f.flush(), /foreign key rejected/); await f.undo('rejected');
  const apply = f.operations.apply;
  f.operations.apply = async items => { if (items.some(item => item.verb === 'upsert')) return apply(items); f.state.events.push('delete'); };
  await f.flush(); assert.equal(requests, 1); assert.equal(f.box.items.length, 0); assert.equal(f.state.files.size, 0);
});

test('undo after a rejected upload never requires that upload to succeed', async () => {
  const f = fixture(capture('upload-rejected', true)); let uploads = 0;
  f.operations.upload = async () => { uploads++; throw new Error('file rejected'); };
  await assert.rejects(f.flush(), /file rejected/); await f.undo('upload-rejected'); await f.flush();
  assert.equal(uploads, 1); assert.equal(f.state.events.includes('upsert'), false); assert.equal(f.box.items.length, 0);
});

test('undo during a rejected upload settles cancellation and cleans prior partial uploads', async () => {
  const f = fixture(capture('upload-race', true)); const start = gate(); const finish = gate();
  f.operations.upload = async item => { f.state.files.add(item.upload.path); start.resolve(); await finish.promise; throw new Error('upload interrupted'); };
  const flushing = f.flush(); await start.promise; await f.undo('upload-race'); finish.resolve(); await flushing;
  assert.equal(f.state.events.includes('upsert'), false); assert.equal(f.state.files.size, 0); assert.equal(f.box.items.length, 0);
});

test('a later rejection does not clear the uncertainty of an earlier lost reply', async () => {
  const f = fixture(capture('uncertain'));
  const apply = f.operations.apply;
  f.operations.apply = async items => { await apply(items); throw new Error('reply lost'); };
  await assert.rejects(f.flush(), /reply lost/);
  const started = gate(); const finish = gate();
  f.operations.apply = async items => {
    if (items[0].compensating) {
      assert.deepEqual(items.map(item => item.verb), ['upsert', 'delete']);
      return apply(items);
    }
    started.resolve(); await finish.promise; throw new RejectedChangesError('project unavailable');
  };
  const flushing = f.flush(); await started.promise; await f.undo('uncertain'); finish.resolve(); await flushing;
  assert.equal(f.state.remote.briefs.length, 0); assert.equal(f.box.items.length, 0);
});

test('an uncertain undo keeps every parent insert and delete in a single RPC', async () => {
  const rows = Array.from({ length: 100 }, (_, idx) => change('maximum', 'briefs', { id: String(idx) }, { capture: true, attempted: true }));
  const f = fixture(rows);
  const apply = f.operations.apply;
  const requests = [];
  f.operations.apply = async items => { requests.push(items); await apply(items); };
  await f.undo('maximum');
  await f.flush();
  assert.deepEqual(requests.map(items => items.length), [100, 100]);
  for (const items of requests) for (let i = 0; i < items.length; i += 2) {
    assert.equal(items[i].verb, 'upsert');
    assert.equal(items[i + 1].verb, 'delete');
    assert.equal(items[i].row.id, items[i + 1].row.id);
  }
  assert.equal(f.state.remote.briefs.length, 0);
});
