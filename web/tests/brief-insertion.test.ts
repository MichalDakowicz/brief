import test from 'node:test';
import assert from 'node:assert/strict';
import { emptySnapshot, type Brief } from '@brief/core';
import { briefInsertion } from '../src/features/capture/briefInsertion.ts';
import { emptyProjectFilters, projectGroups } from '../src/features/projects/projectGroups.ts';

const row = (id: string, position: number, created_at = '2026-11-12T10:00:00Z') =>
  ({ id, position, created_at, project_id: 'p', kind: 'idea', state: 'open', archived: false }) as Brief;

test('a drop goes first in every project grouping while retaining manual order', () => {
  const existing = [row('manual-first', -2), row('recent', 0, '2026-11-12T11:00:00Z'), row('older', 0)];
  const updates = briefInsertion(existing, 1);
  const data = emptySnapshot();
  data.briefs = [
    ...existing.map((brief) => ({ ...brief, ...updates.find((update) => update.id === brief.id) })),
    row('new', 0, '2026-11-12T12:00:00Z'),
  ];
  for (const [view, axis] of [
    ['state', 'state'],
    ['kind', 'state'],
    ['days', 'state'],
    ['board', 'state'],
    ['board', 'kind'],
  ])
    assert.deepEqual(
      projectGroups(data, data.briefs, view, axis, emptyProjectFilters, false).flatMap((group) =>
        group.briefs.map((brief) => brief.id),
      ),
      ['new', 'manual-first', 'recent', 'older'],
    );
  assert.equal(existing[0].position, -2);
});

test('successive drops and raw batches reserve distinct slots before existing briefs', () => {
  let briefs = [row('older', 0)];
  for (const ids of [['first'], ['batch-one', 'batch-two'], ['latest']]) {
    const updates = briefInsertion(briefs, ids.length);
    briefs = [
      ...briefs.map((brief) => ({ ...brief, ...updates.find((update) => update.id === brief.id) })),
      ...ids.map((id, position) => row(id, position)),
    ];
  }
  assert.deepEqual(
    briefs.sort((a, b) => a.position - b.position).map((brief) => brief.id),
    ['latest', 'batch-one', 'batch-two', 'first', 'older'],
  );
  assert.deepEqual(briefInsertion([], 2), []);
});
