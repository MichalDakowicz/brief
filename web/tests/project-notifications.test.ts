import test from 'node:test';
import assert from 'node:assert/strict';
import { emptySnapshot, type Snapshot } from '../../packages/core/src/model.ts';
import { projectGroups, emptyProjectFilters } from '../src/features/projects/projectGroups.ts';
import { pings, quietNow, holdPing, type Ping } from '../src/data/notificationRules.ts';
const brief = (id: string, created_at: string, kind = 'idea') =>
  ({
    id,
    text: id,
    created_at,
    updated_at: created_at,
    kind,
    state: 'open',
    archived: false,
    agent: null,
    position: 0,
    project_id: 'project',
  }) as Snapshot['briefs'][number];
test('project day groups keep years distinct and newest day first', () => {
  const data = emptySnapshot(),
    rows = [brief('old', '2025-10-22T08:00:00Z'), brief('new', '2026-10-22T09:00:00Z')];
  const groups = projectGroups(data, rows, 'days', 'state', emptyProjectFilters, false);
  assert.deepEqual(
    groups.map((group) => group.briefs.map((row) => row.id)),
    [['new'], ['old']],
  );
});
test('project filters intersect categories and union values within a category', () => {
  const data = emptySnapshot(),
    rows = [brief('a', '2026-10-22', 'idea'), brief('b', '2026-10-22', 'glitch')];
  rows[1].state = 'doing';
  let groups = projectGroups(
    data,
    rows,
    'state',
    'state',
    { kinds: ['idea', 'glitch'], states: ['doing'], agents: [] },
    true,
  );
  assert.deepEqual(
    groups.flatMap((group) => group.briefs.map((row) => row.id)),
    ['b'],
  );
  groups = projectGroups(data, rows, 'state', 'state', { kinds: ['idea'], states: ['doing'], agents: [] }, true);
  assert.equal(groups.flatMap((group) => group.briefs).length, 0);
});
test('unread finished debrief appears in back exactly once until read', () => {
  const data = emptySnapshot(),
    row = brief('brief', '2026-10-22');
  row.state = 'done';
  data.chats = [
    {
      id: 'chat',
      state: 'done',
      debrief: 'fixed',
      debrief_read_at: null,
      updated_at: '2026-10-22',
    } as Snapshot['chats'][number],
  ];
  data.chat_briefs = [{ chat_id: 'chat', brief_id: 'brief' }];
  const groups = projectGroups(data, [row], 'state', 'state', emptyProjectFilters, true);
  assert.equal(groups.find((group) => group.id === 'back')?.briefs.length, 1);
  assert.equal(groups.find((group) => group.id === 'done')?.briefs.length, 0);
  data.chats[0].debrief_read_at = '2026-10-22';
  assert.equal(
    projectGroups(data, [row], 'state', 'state', emptyProjectFilters, true).find((group) => group.id === 'done')?.briefs
      .length,
    1,
  );
});
test('quiet hours cross midnight and equal endpoints turn them off', () => {
  assert.equal(quietNow({ quietStart: '23:00', quietEnd: '07:00' }, new Date(2026, 9, 22, 1)), true);
  assert.equal(quietNow({ quietStart: '23:00', quietEnd: '07:00' }, new Date(2026, 9, 22, 12)), false);
  assert.equal(quietNow({ quietStart: '07:00', quietEnd: '07:00' }, new Date(2026, 9, 22, 7)), false);
});
test('approval bypasses chat hold but other pings wait', () => {
  const ping = { id: 'id', kind: 'approvals' } as Ping,
    settings = { quietStart: '00:00', quietEnd: '00:00' };
  assert.equal(holdPing(ping, settings, true), false);
  assert.equal(holdPing({ ...ping, kind: 'run finished' }, settings, true), true);
  assert.equal(holdPing({ ...ping, kind: 'run finished' }, settings, false), false);
});
test('renaming or reading a finished chat does not create a fresh finish notification', () => {
  const data = emptySnapshot();
  data.chats = [{ id: 'chat', title: 'first', state: 'done', updated_at: '2026-10-21' } as Snapshot['chats'][number]];
  const id = pings(data)[0].id;
  data.chats[0] = { ...data.chats[0], title: 'renamed', debrief_read_at: '2026-10-22', updated_at: '2026-10-22' };
  assert.equal(pings(data)[0].id, id);
  data.chats[0].state = 'running';
  assert.equal(pings(data).length, 0);
});
