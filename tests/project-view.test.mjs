import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const source = fs.readFileSync(new URL('../mobile/src/features/projects/projectView.ts', import.meta.url), 'utf8').replaceAll("'../../lib/model'", JSON.stringify(new URL('../mobile/src/lib/model.ts', import.meta.url).href));
const { projectGroups, projectBriefChat, filterProjectBriefs } = await import(`data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source))}`);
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
