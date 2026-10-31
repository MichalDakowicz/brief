import { overlay } from '../../packages/core/src/rules.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { emptySnapshot, type Project, type Change } from '../../packages/core/src/model.ts';
import { shelfMove, shelfStepTarget, applyShelfMove } from '../src/features/projects/shelfMove.ts';
import { projectIconGallery } from '../src/features/projects/projectIconGallery.ts';

function data() {
  const result = emptySnapshot();
  result.shelves = [
    { id: 's', name: 'apps', position: 0 },
    { id: 'other', name: 'other', position: 1 },
  ];
  result.folders = [{ id: 'f', name: 'folder', shelf_id: 'other', position: 0, pinned: false }];
  const project = (id: string, position: number, pinned = false, folder_id: string | null = null) =>
    ({ id, position, pinned, folder_id, shelf_id: 's', name: id }) as Project;
  result.projects = [
    project('pin', 0, true),
    project('a', 0),
    project('b', 1),
    project('c', 2),
    project('child', 0, false, 'existing'),
  ];
  return result;
}

test('pointer reorder cannot cross pinned or folder bands', () => {
  const snapshot = data();
  assert.deepEqual(shelfMove(snapshot, 'pin', { type: 'tile', id: 'a' }), []);
  assert.deepEqual(shelfMove(snapshot, 'a', { type: 'tile', id: 'child' }), []);
  assert.deepEqual(shelfMove(snapshot, 'a', { type: 'tile', id: 'removed' }), []);
});

test('project-to-folder move updates shelf, unpins and appends without moving other records', () => {
  assert.deepEqual(shelfMove(data(), 'pin', { type: 'folder', id: 'f' }), [
    {
      table: 'projects',
      verb: 'update',
      row: { id: 'pin', shelf_id: 'other', folder_id: 'f', pinned: false, position: 0 },
    },
  ]);
});

test('breadcrumb move preserves project while returning it to shelf', () => {
  const changes = shelfMove(data(), 'child', { type: 'shelf', id: 's' });
  assert.equal(changes[0].row.folder_id, null);
  assert.equal(changes[0].row.position, 3);
  assert.deepEqual(shelfMove(data(), 'a', { type: 'folder', id: 'missing' }), []);
});

test('keyboard reorder uses same band and stops at group boundaries', () => {
  const snapshot = data();
  assert.equal(shelfStepTarget(snapshot, 'pin', 1), undefined);
  assert.equal(shelfStepTarget(snapshot, 'a', -1), undefined);
  assert.deepEqual(shelfStepTarget(snapshot, 'a', 1), { id: 'b', type: 'tile', after: true });
  assert.deepEqual(
    shelfMove(snapshot, 'a', shelfStepTarget(snapshot, 'a', 1)!).map((change) => change.row),
    [
      { id: 'b', position: 0 },
      { id: 'a', position: 1 },
    ],
  );
});

test('move undo restores exact original destination/pin/order fields', async () => {
  const snapshot = data(),
    batches: Change[][] = [];
  const undo = await applyShelfMove(
    {
      data: snapshot,
      getSnapshot: () => snapshot,
      transact: async (changes) => {
        batches.push(changes);
        Object.assign(
          snapshot,
          overlay(
            snapshot,
            changes.map((c) => ({ ...c, key: c.key ?? 'id' })),
          ),
        );
      },
    },
    'pin',
    { type: 'folder', id: 'f' },
  );
  await undo!();
  assert.deepEqual(batches[1][0].row, { id: 'pin', shelf_id: 's', folder_id: null, pinned: true, position: 0 });
  assert.equal(snapshot.projects[0].shelf_id, 's');
});

test('failed move never returns accepted undo', async () => {
  await assert.rejects(
    applyShelfMove(
      {
        data: data(),
        transact: async () => {
          throw new Error('quota');
        },
      },
      'a',
      { type: 'tile', id: 'b', after: true },
    ),
    /quota/,
  );
});

test('uploaded SVG gallery merges existing project artwork and deduplicates sources', () => {
  const art = { kind: 'svg', source: 'data:image/svg+xml;base64,QQ==', name: 'first.svg', original: 'original' },
    renamed = { ...art, name: 'latest.svg' };
  assert.deepEqual(projectIconGallery([art], renamed), [renamed]);
  assert.deepEqual(
    projectIconGallery(
      [{ ...art, kind: 'picture' }, { ...art, source: 'https://example.com/icon.svg' }] as never,
      null,
    ),
    [],
  );
});

test('uploaded gallery keeps twelve recent unique SVGs', () => {
  const items = Array.from({ length: 15 }, (_, i) => ({
    kind: 'svg',
    source: 'data:image/svg+xml;base64,' + i,
    name: i + '.svg',
  }));
  const gallery = projectIconGallery(items as never);
  assert.equal(gallery.length, 12);
  assert.equal(gallery[0].name, '3.svg');
});
