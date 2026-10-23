import test from 'node:test';
import assert from 'node:assert/strict';
import { emptySnapshot, type Brief, type Change } from '../../packages/core/src/model.ts';
import { queueChanges, removeBatch } from '../src/data/queue.ts';
import { planFiling } from '../src/features/briefs/filing.ts';
test('large offline mutations respect the database 100-operation limit', () => {
  const changes: Change[] = Array.from({ length: 251 }, (_, index) => ({
    table: 'briefs',
    verb: 'upsert',
    row: { id: String(index), text: 'thought' },
  }));
  let id = 0;
  const queue = queueChanges(changes, 'owner', 'batch', () => String(++id));
  assert.deepEqual([...new Set(queue.map((c) => c.batch))], ['batch:0', 'batch:1', 'batch:2']);
  for (const batch of new Set(queue.map((c) => c.batch)))
    assert.ok(queue.filter((c) => c.batch === batch).length <= 100);
  assert.equal(removeBatch(queue, 'batch').length, 0);
});
test('outbox cannot override authenticated owner through row contents', () => {
  const result = queueChanges(
    [{ table: 'briefs', verb: 'upsert', row: { id: 'brief', user_id: 'wrong' } }],
    'owner',
    'batch',
    () => 'change',
  );
  assert.equal(result[0].row.user_id, 'owner');
});
test('deferred groups retain a shared undo deadline across chunks', () => {
  const changes: Change[] = Array.from({ length: 101 }, (_, id) => ({
    table: 'briefs',
    verb: 'delete',
    row: { id: String(id) },
  }));
  const queue = queueChanges(changes, 'owner', 'batch', () => 'change', 5000);
  assert.ok(queue.every((c) => c.held && c.releaseAt === 5000));
  assert.equal(
    removeBatch([...queue, ...queueChanges(changes.slice(0, 1), 'owner', 'other', () => 'other')], 'batch').length,
    1,
  );
});
test('filing to multiple projects preserves notes, questions, docs, and attachment references', () => {
  const data = emptySnapshot();
  const brief = { id: 'original', project_id: 'old', text: 'thought', state: 'open', kind: 'idea' } as Brief;
  data.briefs = [brief];
  data.brief_lines = [{ id: 'line', brief_id: brief.id, text: 'keep this note' } as (typeof data.brief_lines)[number]];
  data.brief_docs = [{ id: 'doc', brief_id: brief.id, ref: 'https://example.com' }];
  data.questions = [
    {
      id: 'question',
      brief_id: brief.id,
      question: 'why?',
      answered_at: '2026-10-22',
      answer_picks: ['because'],
    } as (typeof data.questions)[number],
  ];
  data.attachments = [
    { id: 'picture', brief_id: brief.id, storage_path: 'owner/picture.png' } as (typeof data.attachments)[number],
  ];
  let next = 0;
  const plan = planFiling(data, [brief], ['first', 'second'], () => 'new-' + ++next);
  assert.deepEqual(plan.changes[0].row, { id: 'original', project_id: 'first' });
  const copy = plan.changes.find((c) => c.table === 'briefs' && c.verb === 'upsert')!;
  for (const table of ['brief_lines', 'brief_docs', 'questions', 'attachments'])
    assert.equal(plan.changes.find((c) => c.table === table)?.row.brief_id, copy.row.id);
  assert.equal(plan.changes.find((c) => c.table === 'attachments')?.row.storage_path, 'owner/picture.png');
  assert.deepEqual(plan.undo, [
    { table: 'briefs', verb: 'update', row: { id: 'original', project_id: 'old' } },
    { table: 'briefs', verb: 'delete', row: { id: copy.row.id } },
  ]);
});
test('filing to inbox changes original only', () => {
  const data = emptySnapshot(),
    brief = { id: 'brief', project_id: 'old' } as Brief;
  assert.deepEqual(planFiling(data, [brief], [], () => 'unused').changes, [
    { table: 'briefs', verb: 'update', row: { id: 'brief', project_id: null } },
  ]);
});

test('copying a blocked brief creates parent before unresolved questions', () => {
  const data = emptySnapshot(),
    brief = { id: 'brief', project_id: 'old', state: 'blocked', agent: null } as Brief;
  data.questions = [
    { id: 'question', brief_id: 'brief', answered_at: null, dismissed_at: null } as (typeof data.questions)[number],
  ];
  let next = 0;
  const plan = planFiling(data, [brief], ['first', 'second'], () => String(++next));
  assert.equal(plan.changes[1].table, 'briefs');
  assert.equal(plan.changes[1].row.state, 'open');
  assert.equal(plan.changes[2].table, 'questions');
});
