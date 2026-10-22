import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const source = fs.readFileSync(new URL('../mobile/src/features/data/undoBatch.ts', import.meta.url), 'utf8');
const { undoBatch } = await import(`data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source))}`);
const mutation = (id, batch, table, verb, row) => ({ id, batch, table, verb, row, key: 'id' });

test('undo after restart removes a held capture, its notes and later dependent edits', () => {
  const stored = JSON.stringify([
    { ...mutation('capture', 'held', 'briefs', 'upsert', { id: 'new-brief' }), held: true, undoText: 'dropped' },
    { ...mutation('note', 'held', 'brief_lines', 'upsert', { id: 'note', brief_id: 'new-brief' }), held: true },
    mutation('edit', 'later', 'briefs', 'update', { id: 'new-brief', text: 'edited' }),
    mutation('new-note', 'later', 'brief_lines', 'upsert', { id: 'later-note', brief_id: 'new-brief' }),
    mutation('edit-note', 'later2', 'brief_lines', 'update', { id: 'later-note', text: 'edited note' }),
    mutation('independent', 'later', 'briefs', 'update', { id: 'existing', text: 'keep this' }),
  ]);
  assert.deepEqual(undoBatch(JSON.parse(stored), 'held').map(item => item.id), ['independent']);
});

test('undo filing, archive or deletion preserves later independent changes to existing rows', () => {
  for (const verb of ['update', 'delete']) {
    const queued = [
      mutation('undoable', 'held', 'briefs', verb, { id: 'existing', project_id: 'destination', archived: true }),
      mutation('later', 'next', 'briefs', 'update', { id: 'existing', text: 'keep edit' }),
    ];
    assert.deepEqual(undoBatch(queued, 'held'), [queued[1]]);
    assert.equal(queued.length, 2);
  }
});

test('a vanished undo batch leaves queued work intact', () => {
  const queued = [mutation('keep', 'other', 'briefs', 'update', { id: 'existing' })];
  assert.deepEqual(undoBatch(queued, 'absent'), queued);
});
