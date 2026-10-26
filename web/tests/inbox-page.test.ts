import test from 'node:test';
import assert from 'node:assert/strict';
import {
  emptySnapshot,
  overlay,
  type Brief,
  type Question,
  type Project,
  type Snapshot,
  type Change,
} from '@brief/core';
import { inboxGroups, inboxFileTargets } from '../src/features/briefs/inboxGroups.ts';
import { planCurrentFiling } from '../src/features/briefs/filingPlan.ts';
import { answerPlan } from '../src/features/briefs/answerPlan.ts';
import { queueChanges } from '../src/data/queue.ts';

const now = new Date(2026, 9, 26, 12);
const brief = (id: string, extra: Partial<Brief> = {}): Brief => ({
  id,
  project_id: null,
  text: id,
  kind: 'idea',
  state: 'open',
  archived: false,
  agent: null,
  importance: 'normal',
  position: 0,
  created_at: now.toISOString(),
  updated_at: now.toISOString(),
  ...extra,
});
const question = (id: string, brief_id: string, extra: Partial<Question> = {}): Question => ({
  id,
  brief_id,
  question: 'which?',
  options: ['first', 'second'],
  answer_picks: null,
  answer_note: null,
  answered_at: null,
  answered_via: null,
  dismissed_at: null,
  agent: 'claude',
  created_at: now.toISOString(),
  ...extra,
});
const project = (id: string, position = 0, pinned = false): Project => ({
  id,
  name: id,
  position,
  pinned,
  shelf_id: 's',
  folder_id: null,
  icon: 'p-spark',
  color: '#22D3EE',
  repo_path: null,
  repo_url: null,
  view: 'state',
  folded_sections: [],
});
const fixture = () => {
  const data = emptySnapshot();
  data.shelves = [{ id: 's', name: 'apps', position: 0 }];
  data.projects = [project('p', 0, true), project('q', 1)];
  data.briefs = [brief('b')];
  return data;
};
let sequence = 0;
const apply = (data: Snapshot, changes: Change[]) =>
  overlay(
    data,
    queueChanges(changes, 'owner', 'test', () => String(++sequence)),
  );

test('Inbox counts waiting briefs once and excludes them from unfiled, including multiple questions', () => {
  const data = fixture();
  data.briefs.push(brief('waiting'), brief('filed', { project_id: 'p' }), brief('archived', { archived: true }));
  data.questions = [
    question('one', 'waiting'),
    question('two', 'waiting'),
    question('three', 'filed'),
    question('four', 'archived'),
  ];
  const result = inboxGroups(data, 'newest first', now);
  assert.deepEqual(
    result.unfiled.map((b) => b.id),
    ['b'],
  );
  assert.deepEqual(new Set(result.waiting.map((b) => b.id)), new Set(['waiting', 'filed']));
});
test('type sort groups by configured kind order while date sorts remain chronological', () => {
  const data = fixture();
  data.briefs = [
    brief('old', { kind: 'glitch', created_at: new Date(2026, 9, 24, 12).toISOString() }),
    brief('new', { kind: 'copy' }),
    brief('middle', { created_at: new Date(2026, 9, 25, 12).toISOString() }),
  ];
  assert.deepEqual(
    inboxGroups(data, 'newest first', now).groups.map((g) => g.label),
    ['today', 'yesterday', 'sat 24 oct'],
  );
  assert.deepEqual(
    inboxGroups(data, 'oldest first', now).groups.map((g) => g.briefs[0].id),
    ['old', 'middle', 'new'],
  );
  assert.deepEqual(
    inboxGroups(data, 'by type', now).groups.map((g) => g.id),
    ['glitch', 'idea', 'copy'],
  );
});
test('calendar groups distinguish years and use calendar yesterday across clock changes', () => {
  const data = fixture();
  data.briefs = [
    brief('last-year', { created_at: new Date(2025, 9, 26, 12).toISOString() }),
    brief('yesterday', { created_at: new Date(2026, 9, 25, 23).toISOString() }),
  ];
  const labels = inboxGroups(data, 'newest first', new Date(2026, 9, 26, 0, 15)).groups.map((g) => g.label);
  assert.equal(labels[0], 'yesterday');
  assert.match(labels[1], /2025/);
});
test('filing selection excludes awaiting, archived and removed briefs without excluding eligible peers', () => {
  const data = fixture();
  data.briefs.push(brief('waiting'), brief('archived', { archived: true }));
  data.questions = [question('q', 'waiting')];
  assert.deepEqual(
    inboxFileTargets(data, [...data.briefs, brief('removed')]).map((b) => b.id),
    ['b'],
  );
});
test('Inbox approval count ignores settled and orphaned approval records', () => {
  const data = fixture();
  data.chats = [{ id: 'chat' } as Snapshot['chats'][number]];
  data.approvals = [
    { id: 'pending', chat_id: 'chat', command: 'test', state: 'waiting', answered_at: null },
    { id: 'orphan', chat_id: 'missing', command: 'test', state: 'waiting', answered_at: null },
    { id: 'done', chat_id: 'chat', command: 'test', state: 'allowed', answered_at: 'now' },
  ];
  assert.deepEqual(
    inboxGroups(data, 'newest first', now).approvals.map((a) => a.id),
    ['pending'],
  );
});
test('current filing rejects removed targets and stale/archived briefs before generating IDs', () => {
  const data = fixture(),
    id = () => {
      throw new Error('must not generate ids');
    };
  assert.throws(() => planCurrentFiling(data, ['missing'], ['p'], id), /briefs changed/);
  assert.throws(() => planCurrentFiling(data, ['b'], ['missing'], id), /project not here/);
  data.briefs[0].archived = true;
  assert.throws(() => planCurrentFiling(data, ['b'], ['p'], id), /briefs changed/);
});
test('filing deduplicates destinations and uses latest original destination for undo', () => {
  const data = fixture();
  data.briefs[0].project_id = 'q';
  const plan = planCurrentFiling(data, ['b', 'b'], ['p', 'p'], () => {
    throw new Error('no copies');
  });
  assert.equal(plan.changes.length, 1);
  assert.equal(plan.undo[0].row.project_id, 'q');
});
test('make-and-file preserves pinned order and undo restores project positions and original brief', () => {
  const data = fixture();
  let n = 0;
  const plan = planCurrentFiling(data, ['b'], [], () => 'new-' + ++n, { name: ' fresh ', shelfId: 's' });
  const filed = apply(data, plan.changes),
    made = filed.projects.find((p) => p.name === 'fresh')!;
  assert.equal(made.position, 1);
  assert.equal(filed.briefs[0].project_id, made.id);
  assert.equal(filed.projects.find((p) => p.id === 'p')!.position, 0);
  const restored = apply(filed, plan.undo);
  assert.deepEqual(
    restored.projects.map((p) => [p.id, p.position]),
    data.projects.map((p) => [p.id, p.position]),
  );
  assert.equal(restored.briefs[0].project_id, null);
});
test('first project can create default shelf atomically and undo removes only new records', () => {
  const data = emptySnapshot();
  data.briefs = [brief('b')];
  let n = 0;
  const plan = planCurrentFiling(data, ['b'], [], () => String(++n), { name: 'first', shelfId: '' });
  const filed = apply(data, plan.changes);
  assert.equal(filed.shelves[0].name, 'apps');
  assert.equal(filed.projects.length, 1);
  const restored = apply(filed, plan.undo);
  assert.equal(restored.shelves.length, 0);
  assert.equal(restored.projects.length, 0);
  assert.equal(restored.briefs.length, 1);
});
test('make-and-file rejects duplicate names and stale shelf', () => {
  const data = fixture();
  assert.throws(() => planCurrentFiling(data, ['b'], [], () => '', { name: ' P ', shelfId: 's' }), /already exists/);
  assert.throws(
    () => planCurrentFiling(data, ['b'], [], () => '', { name: 'new', shelfId: 'removed' }),
    /shelf not here/,
  );
});
test('answer writes stable question ID, ordered unique picks, and trimmed note', () => {
  const data = fixture();
  data.questions = [question('q', 'b')];
  assert.deepEqual(answerPlan(data, 'q', { picks: ['second', 'first', 'first'], note: ' note ' }, false, 'now'), [
    {
      table: 'questions',
      verb: 'update',
      row: { id: 'q', answer_picks: ['first', 'second'], answer_note: 'note', answered_at: 'now', answered_via: 'app' },
    },
  ]);
  assert.equal(data.questions[0].answered_at, null);
});
test('answers and wave-off keep brief blocked until final pending question resolves', () => {
  const data = fixture();
  data.briefs[0].state = 'blocked';
  data.questions = [question('q1', 'b'), question('q2', 'b', { options: [] })];
  const answered = apply(data, answerPlan(data, 'q1', { picks: ['first'], note: '' }, false, 'now'));
  assert.equal(answered.briefs[0].state, 'blocked');
  const settled = apply(answered, answerPlan(answered, 'q2', { picks: [], note: '' }, true, 'now'));
  assert.equal(settled.briefs[0].state, 'open');
  assert.equal(settled.questions[1].answer_note, null);
  assert.equal(settled.questions[1].dismissed_at, 'now');
});
test('free text answers work; empty answers, changed choices and stale questions reject', () => {
  const data = fixture();
  data.questions = [question('q', 'b', { options: [] })];
  assert.equal(answerPlan(data, 'q', { picks: [], note: ' text only ' }, false, 'now')[0].row.answer_note, 'text only');
  assert.throws(() => answerPlan(data, 'q', { picks: [], note: ' ' }, false, 'now'), /pick an answer/);
  assert.throws(() => answerPlan(data, 'q', { picks: ['removed'], note: 'note' }, false, 'now'), /choices changed/);
  data.questions[0].answered_at = 'peer';
  assert.throws(() => answerPlan(data, 'q', { picks: [], note: 'note' }, false, 'now'), /already settled/);
});
