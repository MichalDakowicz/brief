import test from 'node:test';
import assert from 'node:assert/strict';
import { emptySnapshot, type Brief, type Mutation, type Snapshot } from '../../packages/core/src/model.ts';
import { overlay, parseDump, guessKind, briefLane, canMoveTo, safeExternal } from '../../packages/core/src/rules.ts';
import { search, emptyFilters } from '../src/features/search/searchRules.ts';
function snapshot(): Snapshot {
  const d = emptySnapshot();
  d.shelves = [{ id: 'shelf', name: 'apps', position: 0 }];
  d.projects = [
    {
      id: 'project',
      shelf_id: 'shelf',
      folder_id: 'folder',
      name: 'brief',
      color: '#3B69CA',
      icon: 'layers',
      pinned: true,
      position: 0,
      repo_path: null,
      repo_url: null,
      view: 'state',
      folded_sections: [],
    },
  ];
  d.folders = [
    {
      id: 'folder',
      shelf_id: 'shelf',
      name: 'apps',
      position: 0,
      pinned: false,
    },
  ];
  d.briefs = [
    {
      id: 'brief',
      project_id: 'project',
      text: 'redirect loop',
      kind: 'glitch',
      state: 'open',
      importance: 'normal',
      archived: false,
      position: 0,
      agent: null,
      created_at: '2026-10-22T08:00:00Z',
      updated_at: '2026-10-22T08:00:00Z',
    },
  ];
  d.brief_lines = [
    {
      id: 'line',
      brief_id: 'brief',
      text: 'happens after google sign-in',
      source: 'user',
      agent: null,
      position: 0,
      created_at: '2026-10-22T08:00:00Z',
    },
  ];
  return d;
}
const mutation = (table: Mutation['table'], verb: Mutation['verb'], row: Record<string, unknown>): Mutation => ({
  table,
  verb,
  row,
  key: 'id',
  batch: 'batch',
  id: 'change',
});
test('one thought keeps every nonempty follow-up as a note', () =>
  assert.deepEqual(parseDump('fix auth\n\nonly on web\n  after sign-in  ', false), [
    { text: 'fix auth', notes: ['only on web', 'after sign-in'] },
  ]));
test('raw list creates separate briefs and ignores blank lines', () =>
  assert.deepEqual(parseDump('one\n\ntwo\r\nthree', true), [
    { text: 'one', notes: [] },
    { text: 'two', notes: [] },
    { text: 'three', notes: [] },
  ]));
test('kind guess respects explicit question and removal vocabulary', () => {
  assert.equal(guessKind('which provider?'), 'question');
  assert.equal(guessKind('fix login'), 'glitch');
  assert.equal(guessKind('remove tab'), 'removal');
  assert.equal(guessKind('compare engines'), 'research');
});
test('deleting a project returns briefs to inbox without losing notes', () => {
  const base = snapshot(),
    next = overlay(base, [mutation('projects', 'delete', { id: 'project' })]);
  assert.equal(next.briefs[0].project_id, null);
  assert.equal(next.brief_lines.length, 1);
  assert.equal(base.briefs[0].project_id, 'project');
});
test('ungrouping a folder preserves its project and briefs', () => {
  const next = overlay(snapshot(), [mutation('folders', 'delete', { id: 'folder' })]);
  assert.equal(next.projects[0].folder_id, null);
  assert.equal(next.briefs.length, 1);
});
test('dropping a shelf returns its briefs to inbox', () => {
  const next = overlay(snapshot(), [mutation('shelves', 'delete', { id: 'shelf' })]);
  assert.equal(next.projects.length, 0);
  assert.equal(next.folders.length, 0);
  assert.equal(next.briefs[0].project_id, null);
});
test('dropping a brief removes all dependent local rows', () => {
  const next = overlay(snapshot(), [mutation('briefs', 'delete', { id: 'brief' })]);
  assert.equal(next.briefs.length, 0);
  assert.equal(next.brief_lines.length, 0);
});
test('outbox applies ordered updates without changing server snapshot', () => {
  const base = snapshot(),
    next = overlay(base, [
      mutation('briefs', 'update', { id: 'brief', state: 'doing' }),
      mutation('briefs', 'update', { id: 'brief', importance: 'high' }),
    ]);
  assert.equal(next.briefs[0].state, 'doing');
  assert.equal(next.briefs[0].importance, 'high');
  assert.equal(base.briefs[0].state, 'open');
});
test('folder move mirrors database cascade to all its projects', () => {
  const next = overlay(snapshot(), [mutation('folders', 'update', { id: 'folder', shelf_id: 'other' })]);
  assert.equal(next.projects[0].shelf_id, 'other');
});
test('search finds notes, archived briefs, and typed filters together', () => {
  const d = snapshot();
  d.briefs[0].archived = true;
  const results = search(d, 'google kind:glitch project:brief', emptyFilters);
  assert.equal(results.length, 1);
  assert.equal(results[0].archived, true);
  assert.match(results[0].detail, /google/);
  assert.equal(search(d, 'google kind:idea', emptyFilters).length, 0);
});
test('search project and state chips narrow the same result set', () => {
  const d = snapshot();
  assert.equal(search(d, '', { ...emptyFilters, project: ['project'], state: ['open'] }).length, 1);
  assert.equal(search(d, '', { ...emptyFilters, project: ['other'] }).length, 0);
});
test('agent-owned lanes reject pointer state moves', () => {
  assert.equal(canMoveTo('blocked'), false);
  assert.equal(canMoveTo('back'), false);
  assert.equal(canMoveTo('done'), true);
});
test('a completed chat debrief becomes back until it is read', () => {
  const d = snapshot();
  d.chat_briefs = [{ chat_id: 'chat', brief_id: 'brief' }];
  d.chats = [
    {
      id: 'chat',
      state: 'done',
      debrief: 'fixed',
    } as Snapshot['chats'][number],
  ];
  assert.equal(briefLane(d.briefs[0], d), 'back');
  assert.equal(briefLane({ ...d.briefs[0], state: 'done' } as Brief, d), 'back');
});
test('external links reject script, data, and app protocols', () => {
  assert.equal(safeExternal('javascript:alert(1)'), null);
  assert.equal(safeExternal('data:text/html,hi'), null);
  assert.equal(safeExternal('file:///etc/passwd'), null);
  assert.equal(safeExternal('https://example.com/docs'), 'https://example.com/docs');
});

test('question overlay stays blocked until every question is answered or waved off', () => {
  const d = snapshot();
  let next = overlay(d, [
    mutation('questions', 'upsert', { id: 'first', brief_id: 'brief', answered_at: null, dismissed_at: null }),
    mutation('questions', 'upsert', { id: 'second', brief_id: 'brief', answered_at: null, dismissed_at: null }),
    mutation('questions', 'update', { id: 'first', answered_at: '2026-10-22' }),
  ]);
  assert.equal(next.briefs[0].state, 'blocked');
  next = overlay(next, [mutation('questions', 'update', { id: 'second', dismissed_at: '2026-10-22' })]);
  assert.equal(next.briefs[0].state, 'open');
  assert.equal(d.questions.length, 0);
});
test('latest linked chat wins over an older unread debrief', () => {
  const d = snapshot();
  d.chat_briefs = [
    { chat_id: 'old', brief_id: 'brief' },
    { chat_id: 'new', brief_id: 'brief' },
  ];
  d.chats = [
    { id: 'old', state: 'done', debrief: 'old fix', updated_at: '2026-10-21' } as Snapshot['chats'][number],
    { id: 'new', state: 'running', updated_at: '2026-10-22' } as Snapshot['chats'][number],
  ];
  assert.equal(briefLane(d.briefs[0], d), 'open');
  d.chats[1] = { ...d.chats[1], state: 'done', debrief: 'new fix', debrief_read_at: null };
  assert.equal(briefLane(d.briefs[0], d), 'back');
  d.chats[1].debrief_read_at = '2026-10-22';
  assert.equal(briefLane(d.briefs[0], d), 'open');
});
test('queued chat payload links its brief before the desktop host writes a relation', () => {
  const d = snapshot();
  d.chats = [{ id: 'chat', state: 'done', debrief: 'fix', updated_at: '2026-10-22' } as Snapshot['chats'][number]];
  d.chat_messages = [
    { id: 'message', chat_id: 'chat', payload: { brief_ids: ['brief'] } } as Snapshot['chat_messages'][number],
  ];
  assert.equal(briefLane(d.briefs[0], d), 'back');
});
test('search accepts canvas filter aliases and excludes unwanted words', () => {
  const d = snapshot();
  assert.equal(search(d, 'in:brief kind:glitch is:open google -android', emptyFilters).length, 1);
  assert.equal(search(d, 'google -redirect', emptyFilters).length, 0);
  assert.equal(search(d, '"google sign-in"', emptyFilters).length, 1);
  assert.equal(search(d, '"google after"', emptyFilters).length, 0);
});
test('close search tolerates one typo while quoted search stays exact', () => {
  const d = snapshot();
  d.brief_lines[0].text = 'session refresh';
  const hits = search(d, 'sesion', emptyFilters);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].fuzzy, true);
  assert.equal(search(d, '"sesion"', emptyFilters).length, 0);
  assert.equal(search(d, 'sessions', emptyFilters).length, 1);
});

test('project search uses real project records and respects kind/source filters', () => {
  const d = snapshot();
  const hits = search(d, 'brief', emptyFilters);
  assert.ok(hits.some((r) => r.type === 'project' && r.path === '/projects/project'));
  assert.ok(!search(d, 'brief kind:glitch', emptyFilters).some((r) => r.type === 'project'));
  assert.ok(search(d, 'brief', { ...emptyFilters, from: 'projects' }).every((r) => r.type === 'project'));
});

test('chat search includes code blocks instead of discarding their evidence', () => {
  const d = snapshot();
  d.chats = [
    {
      id: 'code-chat',
      title: 'code review',
      state: 'done',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      project_id: 'project',
    } as Snapshot['chats'][number],
  ];
  d.chat_messages = [
    {
      id: 'code',
      chat_id: 'code-chat',
      role: 'agent',
      text: '```ts\nconst recoveryMarker = true;\n```',
      payload: {},
    } as Snapshot['chat_messages'][number],
  ];
  assert.equal(search(d, 'recoveryMarker', emptyFilters)[0]?.path, '/chats/code-chat');
});
test('chat time filters and debrief source apply independently', () => {
  const d = snapshot();
  d.chats = [
    {
      id: 'old',
      title: 'old',
      project_id: 'project',
      state: 'done',
      agent: 'claude',
      created_at: '2025-01-01',
      updated_at: '2025-01-01',
      debrief: 'session fix',
    } as Snapshot['chats'][number],
    {
      id: 'new',
      title: 'new',
      project_id: 'project',
      state: 'done',
      agent: 'claude',
      created_at: '2026-10-22',
      updated_at: '2026-10-22',
      debrief: 'session fix',
    } as Snapshot['chats'][number],
  ];
  assert.deepEqual(
    search(d, 'session from:debriefs after:2026-01-01', emptyFilters).map((r) => r.id),
    ['new:debrief'],
  );
});
