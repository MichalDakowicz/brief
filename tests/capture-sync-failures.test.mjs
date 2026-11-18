import test from 'node:test';
import assert from 'node:assert/strict';
import { RejectedChangesError, closeCaptureUndo, change, capture, fixture } from './capture-sync-fixture.mjs';

test('a rejected capture and its dependents stay queued while unrelated captures sync', async () => {
  const rejected = capture('bad-parent');
  const dependent = capture('dependent').map(item => item.table === 'briefs' ? { ...item, row: { ...item.row, project_id: 'bad-parent' } } : item);
  const f = fixture([...rejected, ...dependent, ...capture('healthy')]);
  const apply = f.operations.apply;
  f.operations.apply = items => items[0].batch === 'bad-parent'
    ? Promise.reject(new RejectedChangesError('foreign key rejected'))
    : apply(items);
  await assert.rejects(f.flush(), /foreign key rejected/);
  assert.deepEqual(f.state.remote.briefs.map(row => row.id), ['healthy']);
  assert.ok(f.box.items.filter(item => item.batch === 'bad-parent').every(item => item.rejected));
  await f.box.change(items => closeCaptureUndo(items, 'bad-parent'));
  const restarted = fixture(JSON.parse(f.state.saved));
  await restarted.flush();
  assert.deepEqual(restarted.state.remote.briefs.map(row => row.id), ['bad-parent', 'dependent']);
});

test('deleting one rejected local brief after its capture toast expires preserves sibling drafts', async () => {
  const f = fixture(['bad', 'sibling'].flatMap(id => capture(id, true).map(item => ({ ...item, batch: 'pair' }))));
  const apply = f.operations.apply;
  f.operations.apply = items => items.some(item => item.verb === 'upsert' && item.row.id === 'bad')
    ? Promise.reject(new RejectedChangesError('invalid brief'))
    : apply(items);
  await assert.rejects(f.flush(), /invalid brief/);
  await f.box.change(items => closeCaptureUndo(items, 'pair'));
  const deletion = change('delete', 'briefs', { id: 'bad' }, { verb: 'delete', held: true });
  await f.box.change(items => [...items, deletion]);
  await assert.rejects(f.flush(), /invalid brief/);
  assert.ok(f.box.items.some(item => item.capture && item.row.id === 'bad'));
  await f.box.change(items => items.map(item => item.id === deletion.id ? { ...item, held: false } : item));
  await f.flush();
  assert.deepEqual(f.state.remote.briefs.map(row => row.id), ['sibling']);
  assert.deepEqual([...f.state.files], ['owner/sibling-picture']);
  assert.equal(f.box.items.length, 0);
});

test('failed compensation cleanup keeps its receipt and lets a later capture sync', async () => {
  const f = fixture(capture('cleanup-head', true));
  await f.flush();
  await f.undo('cleanup-head');
  const ordinary = change('ordinary', 'briefs', { id: 'ordinary' });
  await f.box.change(items => [...items, ordinary, ...capture('independent')]);
  const clean = f.operations.cleanup;
  f.operations.cleanup = async () => { throw new Error('storage unavailable'); };
  await assert.rejects(f.flush(), /storage unavailable/);
  assert.deepEqual(f.state.remote.briefs.map(row => row.id), ['ordinary', 'independent']);
  assert.ok(f.box.items.some(item => item.compensating && item.sent && item.cleanup.length));
  f.operations.cleanup = clean;
  await f.flush();
  assert.equal(f.state.files.size, 0);
  assert.ok(f.box.items.every(item => !item.compensating));
});

test('a shared picture keeps its upload payload when the original rejected parent is deleted', async () => {
  const rows = ['bad', 'sibling'].flatMap(id => capture(id, true).map(item => ({
    ...item, batch: 'shared-picture',
    ...(item.table === 'attachments' && id === 'sibling' ? { upload: undefined, row: { ...item.row, storage_path: 'owner/bad-picture' } } : {}),
  })));
  const f = fixture(rows);
  const apply = f.operations.apply;
  f.operations.apply = items => items.some(item => item.verb === 'upsert' && item.row.id === 'bad')
    ? Promise.reject(new RejectedChangesError('invalid brief'))
    : apply(items);
  await assert.rejects(f.flush(), /invalid brief/);
  f.state.files.clear();
  await f.box.change(items => [...items, change('delete', 'briefs', { id: 'bad' }, { verb: 'delete' })]);
  await f.flush();
  assert.equal(f.state.remote.attachments[0].brief_id, 'sibling');
  assert.ok(f.state.files.has('owner/bad-picture'));
});
