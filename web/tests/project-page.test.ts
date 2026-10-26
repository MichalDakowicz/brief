import test from 'node:test';
import assert from 'node:assert/strict';
import { emptySnapshot, type Brief } from '@brief/core';
import { projectMove, projectMoveChanges, projectReorder } from '../src/features/projects/projectMoves.ts';
import {
  projectGroups,
  filterProjectBriefs,
  emptyProjectFilters,
  projectFoldKey,
} from '../src/features/projects/projectGroups.ts';

const row = (id: string, position: number, extra: Partial<Brief> = {}): Brief => ({
  id,
  position,
  project_id: 'p',
  text: id,
  state: 'open',
  kind: 'idea',
  agent: null,
  importance: 'normal',
  archived: false,
  created_at: '2026-10-26T12:00:00Z',
  updated_at: '2026-10-26T12:00:00Z',
  ...extra,
});
test('equal capture positions retain visible recency order during reorder', () => {
  const all = [
    row('z-newest', 0, { created_at: '2026-10-26T14:00:00Z' }),
    row('m-middle', 0, { created_at: '2026-10-26T13:00:00Z' }),
    row('a-oldest', 0),
  ];
  const changes = projectReorder(all, all, ['m-middle'], 'z-newest');
  assert.deepEqual(
    all
      .map((b) => ({ ...b, ...changes.find((c) => c.id === b.id) }))
      .sort((a, b) => a.position - b.position)
      .map((b) => b.id),
    ['m-middle', 'z-newest', 'a-oldest'],
  );
});
test('board kinds exclude finished records even after list finished was opened', () => {
  const data = emptySnapshot();
  data.briefs = [row('open', 0), row('done', 1, { state: 'done' }), row('parked', 2, { state: 'parked' })];
  const result = projectGroups(data, data.briefs, 'board', 'kind', emptyProjectFilters, true);
  assert.deepEqual(
    result.flatMap((g) => g.briefs.map((b) => b.id)),
    ['open'],
  );
  assert.equal(
    projectGroups(data, data.briefs, 'board', 'state', emptyProjectFilters, false).flatMap((g) => g.briefs).length,
    3,
  );
});
test('list hides finished in all groupings until expanded; archive stays separate', () => {
  const data = emptySnapshot();
  data.briefs = [row('open', 0), row('done', 1, { state: 'done' }), row('archived', 2, { archived: true })];
  for (const view of ['state', 'kind', 'days']) {
    assert.equal(
      projectGroups(data, data.briefs, view, 'state', emptyProjectFilters, false).flatMap((g) => g.briefs).length,
      1,
    );
    assert.equal(
      projectGroups(data, data.briefs, view, 'state', emptyProjectFilters, true).flatMap((g) => g.briefs).length,
      2,
    );
  }
});
test('archive and finished counts can use same combined filters as active rows', () => {
  const data = emptySnapshot();
  const briefs = [row('idea', 0, { archived: true }), row('glitch', 1, { kind: 'glitch', archived: true })];
  assert.deepEqual(
    filterProjectBriefs(data, briefs, { ...emptyProjectFilters, kinds: ['glitch'] }).map((b) => b.id),
    ['glitch'],
  );
});
test('list and both board axes persist distinct fold keys', () => {
  assert.equal(
    new Set(
      ['state', 'kind']
        .map((axis) => projectFoldKey('board', axis, 'open'))
        .concat(projectFoldKey('state', 'state', 'open')),
    ).size,
    3,
  );
});
test('state moves ignore foreign and archived records and never enter agent-owned lanes', () => {
  const data = emptySnapshot();
  data.briefs = [row('local', 0), row('foreign', 1, { project_id: 'other' }), row('archived', 2, { archived: true })];
  assert.deepEqual(projectMove(data, 'p', ['local', 'foreign', 'archived'], 'doing', false), [
    { id: 'local', state: 'doing', agent: null },
  ]);
  for (const state of ['blocked', 'back', 'invalid'])
    assert.deepEqual(projectMove(data, 'p', ['local'], state, false), []);
});
test('moving an unread debrief out of back acknowledges latest chat in same transaction', () => {
  const data = emptySnapshot();
  data.briefs = [row('local', 0, { state: 'done' })];
  data.chat_briefs = [{ id: 'link', brief_id: 'local', chat_id: 'chat' } as (typeof data.chat_briefs)[number]];
  data.chats = [
    {
      id: 'chat',
      brief_ids: ['local'],
      state: 'done',
      debrief: 'finished',
      debrief_read_at: null,
      created_at: '2026-10-26T10:00:00Z',
      updated_at: '2026-10-26T10:00:00Z',
    } as (typeof data.chats)[number],
  ];
  const changes = projectMoveChanges(data, 'p', ['local'], 'done', false, 'now');
  assert.deepEqual(changes, [
    { table: 'briefs', verb: 'update', row: { id: 'local', state: 'done', agent: null } },
    { table: 'chats', verb: 'update', row: { id: 'chat', debrief_read_at: 'now' } },
  ]);
  assert.equal(
    projectMoveChanges(data, 'p', ['local'], 'glitch', true, 'now').some((c) => c.table === 'chats'),
    false,
  );
  assert.equal(data.chats[0].debrief_read_at, null);
});
test('pending questions block state moves but allow valid kind changes', () => {
  const data = emptySnapshot();
  data.briefs = [row('local', 0, { state: 'blocked' })];
  data.questions = [
    { id: 'q', brief_id: 'local', answered_at: null, dismissed_at: null } as (typeof data.questions)[number],
  ];
  assert.throws(() => projectMove(data, 'p', ['local'], 'done', false), /answer questions first/);
  assert.deepEqual(projectMove(data, 'p', ['local'], 'glitch', true), [{ id: 'local', kind: 'glitch' }]);
  assert.deepEqual(projectMove(data, 'p', ['local'], 'bogus', true), []);
});
test('filtered reorder preserves hidden records between visible slots and supports restore', () => {
  const all = [row('a', 0), row('hidden', 1), row('b', 2), row('c', 3)];
  const changes = projectReorder(all, [all[0], all[2], all[3]], ['c'], 'a');
  const reordered = all
    .map((b) => ({ ...b, ...changes.find((c) => c.id === b.id) }))
    .sort((a, b) => a.position - b.position);
  assert.deepEqual(
    reordered.map((b) => b.id),
    ['c', 'hidden', 'a', 'b'],
  );
  const undo = changes.map((c) => ({ id: c.id, position: all.find((b) => b.id === c.id)!.position }));
  assert.deepEqual(
    reordered.map((b) => ({ ...b, ...undo.find((c) => c.id === b.id) })).sort((a, b) => a.position - b.position),
    all,
  );
  assert.equal(all[0].position, 0);
});
test('reorder rejects foreign ids and self targets and can append selected records', () => {
  const all = [row('a', 0), row('b', 1), row('c', 2)];
  assert.deepEqual(projectReorder(all, all, ['foreign'], 'a'), []);
  assert.deepEqual(projectReorder(all, all, ['a'], 'a'), []);
  const changes = projectReorder(all, all, ['a', 'b'], null);
  assert.deepEqual(
    all
      .map((b) => ({ ...b, ...changes.find((c) => c.id === b.id) }))
      .sort((a, b) => a.position - b.position)
      .map((b) => b.id),
    ['c', 'a', 'b'],
  );
});
