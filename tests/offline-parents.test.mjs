import test from 'node:test';
import assert from 'node:assert/strict';
import { overlay } from '../mobile/src/features/data/overlay.ts';

function snapshot() {
  return {
    shelves: [{ id: 's' }, { id: 'other' }], folders: [{ id: 'f', shelf_id: 's' }],
    projects: [{ id: 'p', folder_id: 'f', shelf_id: 's' }, { id: 'kept', folder_id: null, shelf_id: 'other' }],
    briefs: [{ id: 'b', project_id: 'p' }], chats: [{ id: 'c', project_id: 'p' }],
    brief_lines: [{ id: 'line', brief_id: 'b', text: 'keep this note' }],
  };
}
const mutation = (table, verb, row) => ({ table, verb, row, key: 'id' });

test('offline shelf deletion sends briefs to inbox without losing notes or changing cached base', () => {
  const base = snapshot();
  const next = overlay(base, [mutation('shelves', 'delete', { id: 's' })]);
  assert.deepEqual(next.projects.map(p => p.id), ['kept']);
  assert.deepEqual(next.folders, []);
  assert.equal(next.briefs[0].project_id, null);
  assert.equal(next.chats[0].project_id, null);
  assert.equal(next.brief_lines[0].text, 'keep this note');
  assert.equal(base.briefs[0].project_id, 'p');
  assert.equal(base.projects.length, 2);
});
test('offline folder move keeps contents together, then ungroup keeps projects on destination shelf', () => {
  const moved = overlay(snapshot(), [mutation('folders', 'update', { id: 'f', shelf_id: 'other' })]);
  assert.equal(moved.projects[0].shelf_id, 'other');
  const ungrouped = overlay(moved, [mutation('folders', 'delete', { id: 'f' })]);
  assert.equal(ungrouped.projects[0].folder_id, null);
  assert.equal(ungrouped.projects[0].shelf_id, 'other');
  assert.equal(ungrouped.briefs[0].project_id, 'p');
});
