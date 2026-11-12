import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const source = fs.readFileSync(new URL('../mobile/src/features/projects/projectView.ts', import.meta.url), 'utf8').replaceAll("'../../lib/model'", JSON.stringify(new URL('../mobile/src/lib/model.ts', import.meta.url).href));
const { projectGroups, projectBriefChat, filterProjectBriefs, newProjectPosition, projectOpeningView } = await import(`data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source))}`);
const brief = (id, state, extra = {}) => ({ id, state, kind: 'glitch', agent: null, archived: false, position: 0, created_at: '2026-10-22T12:00:00Z', ...extra });
const chats = [{ id: 'old', state: 'running', agent: 'claude', updated_at: '2026-10-21' }, { id: 'new', state: 'done', agent: 'codex', updated_at: '2026-10-22', debrief: 'finished', debrief_read_at: null }];
const links = [{ brief_id: 'back', chat_id: 'old' }, { brief_id: 'back', chat_id: 'new' }];
const chatFor = b => projectBriefChat(b, chats, links);
test('latest linked unread debrief appears once in back, reading it restores finished', () => {
  const briefs = [brief('back', 'done'), brief('open', 'open'), brief('blocked', 'blocked'), brief('doing', 'doing'), brief('archive', 'done', { archived: true })];
  const groups = projectGroups(briefs, 'state', chatFor);
  assert.deepEqual(groups.find(g => g.label === 'back').items.map(b => b.id), ['back']);
  assert.equal(groups.flatMap(g => g.items).length, briefs.length);
  const read = b => { const c = chatFor(b); return c && { ...c, debrief_read_at: '2026-10-22' }; };
  assert.equal(projectGroups(briefs, 'state', read).find(g => g.label === 'back').items.length, 0);
});
test('filters intersect categories and accept multiple selections within a category', () => {
  const briefs = [brief('back', 'done'), brief('open', 'open'), brief('idea', 'open', { kind: 'idea', agent: 'codex' })];
  assert.deepEqual(filterProjectBriefs(briefs, { kinds: ['glitch'], states: ['back', 'open'], agents: ['codex'] }, chatFor).map(b => b.id), ['back']);
  assert.equal(filterProjectBriefs(briefs, { kinds: [], states: [], agents: [] }, chatFor).length, 3);
});
test('newly dropped briefs sort first without modifying the input list', () => {
  const briefs = [brief('old', 'open'), brief('new', 'open', { position: -1 })];
  assert.deepEqual(projectGroups(briefs, 'state', chatFor).find(g => g.label === 'up next').items.map(b => b.id), ['new', 'old']);
  assert.deepEqual(briefs.map(b => b.id), ['old', 'new']);
});

test('archive filtering never leaks archived done rows into the done filter', () => {
  const briefs = [brief('done', 'done'), brief('archive', 'done', { archived: true })];
  const filter = states => filterProjectBriefs(briefs, { kinds: [], states, agents: [] }, chatFor).map(item => item.id);
  assert.deepEqual(filter(['done']), ['done']);
  assert.deepEqual(filter(['archive']), ['archive']);
  assert.deepEqual(filter(['done', 'archive']), ['done', 'archive']);
});

test('active and blocked briefs retain their actual state when an older debrief is unread', () => {
  const unread = () => chats[1];
  const briefs = [brief('active', 'doing'), brief('waiting', 'blocked')];
  assert.deepEqual(filterProjectBriefs(briefs, { kinds: [], states: ['doing'], agents: [] }, unread).map(item => item.id), ['active']);
  assert.deepEqual(filterProjectBriefs(briefs, { kinds: [], states: ['back'], agents: [] }, unread), []);
  assert.deepEqual(projectGroups(briefs, 'state', unread).filter(group => group.items.length).map(group => group.label), ['needs you', 'on it']);
});

test('new projects land after pinned tiles and before existing unpinned shelf projects', () => {
  const projects = [{ shelf_id: 'apps', folder_id: null, pinned: true, position: -20 }, { shelf_id: 'apps', folder_id: 'folder', pinned: false, position: -30 }, { shelf_id: 'other', folder_id: null, pinned: false, position: -40 }, { shelf_id: 'apps', folder_id: null, pinned: false, position: -3 }];
  assert.equal(newProjectPosition(projects, 'apps'), -4);
  assert.equal(newProjectPosition([], 'apps'), -1);
});

test('kind and day groups separate finished and archived rows while keeping unread debriefs active', () => {
  const briefs = [brief('open', 'open'), brief('doing', 'doing'), brief('blocked', 'blocked'), brief('done', 'done'), brief('parked', 'parked'), brief('archived-open', 'open', { archived: true }), brief('back', 'done')];
  for (const view of ['kind', 'days']) {
    const groups = projectGroups(briefs, view, chatFor);
    assert.deepEqual(groups.at(-1).items.map(b => b.id), ['done', 'parked', 'archived-open']);
    assert.deepEqual(groups.slice(0, -1).flatMap(g => g.items).map(b => b.id), ['open', 'doing', 'blocked', 'back']);
    assert.equal(new Set(groups.flatMap(g => g.items.map(b => b.id))).size, briefs.length);
    assert.equal(groups.flatMap(g => g.items).length, briefs.length);
  }
});

test('finished-only filters remain reachable in kind and day views without entering active groups', () => {
  const rows = [brief('open', 'open'), brief('done', 'done'), brief('archived', 'done', { archived: true })];
  for (const state of ['done', 'archive']) {
    const filtered = filterProjectBriefs(rows, { kinds: [], states: [state], agents: [] }, () => undefined);
    for (const view of ['kind', 'days']) {
      const groups = projectGroups(filtered, view, () => undefined);
      assert.equal(groups.slice(0, -1).flatMap(g => g.items).length, 0);
      assert.deepEqual(groups.at(-1).items.map(b => b.id), [state === 'archive' ? 'archived' : 'done']);
    }
  }
});

test('opening preference takes precedence and native views reject unsupported or malformed defaults', () => {
  assert.equal(projectOpeningView('kind', 'days'), 'kind');
  assert.equal(projectOpeningView('days', 'state'), 'days');
  assert.equal(projectOpeningView(undefined, 'kind'), 'kind');
  assert.equal(projectOpeningView('board', 'days'), 'days');
  assert.equal(projectOpeningView({ view: 'kind' }, 'board'), 'state');
  assert.equal(projectOpeningView(null), 'state');
});
