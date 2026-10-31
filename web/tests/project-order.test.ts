import test from 'node:test';
import assert from 'node:assert/strict';
import { projectInsertion } from '../src/features/projects/projectOrder.ts';
import type { Project } from '@brief/core';
const row = (id: string, position: number, pinned = false) => ({ id, position, pinned }) as Project;
test('new project is placed after pinned projects and before existing unpinned projects', () => {
  const siblings = [row('later', 50), row('pin', 9, true), row('earlier', 20)];
  const result = projectInsertion(siblings);
  assert.equal(result.position, 1);
  assert.deepEqual(result.updates, [
    { id: 'pin', position: 0 },
    { id: 'earlier', position: 2 },
    { id: 'later', position: 3 },
  ]);
  assert.equal(siblings[0].position, 50);
});
test('empty folder starts at zero and existing pinned order remains stable', () => {
  assert.deepEqual(projectInsertion([]), { position: 0, updates: [] });
  assert.deepEqual(projectInsertion([row('a', 0, true), row('b', 1, true)]), { position: 2, updates: [] });
});
