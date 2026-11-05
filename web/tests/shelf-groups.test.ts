import test from 'node:test';
import assert from 'node:assert/strict';
import type { Folder, Project, Shelf } from '@brief/core';
import { shelfGroups } from '../src/features/projects/shelfGroups.ts';

const project = (id: string, shelf_id: string, position: number, pinned = false, folder_id: string | null = null) =>
  ({ id, shelf_id, position, pinned, folder_id }) as Project;
const folder = (id: string, shelf_id: string, position: number) => ({ id, shelf_id, position }) as Folder;
const shelves: Shelf[] = [
  { id: 'second', name: 'second', position: 5 },
  { id: 'first', name: 'first', position: 1 },
];

test('every shelf shows pinned projects first across shelves, then groups remaining tiles by shelf', () => {
  const projects = [
    project('second-pin', 'second', 0, true),
    project('first-later', 'first', 10),
    project('second-root', 'second', -10),
    project('first-earlier', 'first', 0),
    project('first-pin', 'first', 20, true),
    project('first-child', 'first', 0, false, 'first-folder'),
  ];
  const folders = [folder('second-folder', 'second', 0), folder('first-folder', 'first', 10)];
  const groups = shelfGroups(projects, folders, shelves, true);
  const visible = groups.flatMap((group) => [
    ...group.folders.flatMap((f) => [f.id, ...group.projects.filter((p) => p.folder_id === f.id).map((p) => p.id)]),
    ...group.projects.filter((p) => !p.folder_id).map((p) => p.id),
  ]);
  assert.deepEqual(visible, [
    'second-pin',
    'first-pin',
    'first-folder',
    'first-child',
    'first-earlier',
    'first-later',
    'second-folder',
    'second-root',
  ]);
  assert.equal(projects[0].id, 'second-pin');
  assert.equal(folders[0].id, 'second-folder');
  assert.equal(shelves[0].id, 'second');
});

test('selected shelf and folder views retain local ordering', () => {
  const groups = shelfGroups(
    [project('later', 'first', 5), project('pin', 'first', 9, true), project('early', 'first', 0)],
    [folder('later-folder', 'first', 2), folder('early-folder', 'first', 0)],
    shelves,
    false,
  );
  assert.equal(groups.length, 1);
  assert.deepEqual(
    groups[0].projects.map((p) => p.id),
    ['pin', 'early', 'later'],
  );
  assert.deepEqual(
    groups[0].folders.map((f) => f.id),
    ['early-folder', 'later-folder'],
  );
});

test('records whose shelf is unavailable remain visible after known shelves', () => {
  const groups = shelfGroups([project('orphan', 'missing', 0)], [], shelves, true);
  assert.deepEqual(
    groups.map((g) => g.id),
    ['first', 'second', 'missing'],
  );
  assert.equal(groups[2].projects[0].id, 'orphan');
});
