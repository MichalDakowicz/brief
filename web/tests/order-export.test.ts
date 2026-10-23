import test from 'node:test';
import assert from 'node:assert/strict';
import { orderBefore, orderStep } from '../src/lib/order.ts';
import { exportMarkdown } from '../src/features/settings/exportMarkdown.ts';
import { emptySnapshot, type Snapshot } from '../../packages/core/src/model.ts';
function apply(rows: { id: string; position: number }[], changes: { id: string; position: number }[]) {
  return rows
    .map((row) => ({ ...row, ...changes.find((change) => change.id === row.id) }))
    .sort((a, b) => a.position - b.position)
    .map((r) => r.id);
}
test('multi-selection order survives tied legacy positions and reload', () => {
  const rows = [
    { id: 'a', position: 0 },
    { id: 'b', position: 0 },
    { id: 'c', position: 0 },
    { id: 'd', position: 0 },
  ];
  assert.deepEqual(apply(rows, orderBefore(rows, ['d', 'b'], 'a')), ['b', 'd', 'a', 'c']);
});
test('keyboard reorder moves one position and respects both boundaries', () => {
  const rows = [
    { id: 'a', position: 0 },
    { id: 'b', position: 1 },
    { id: 'c', position: 2 },
  ];
  assert.deepEqual(apply(rows, orderStep(rows, 'b', 1)), ['a', 'c', 'b']);
  assert.deepEqual(apply(rows, orderStep(rows, 'b', -1)), ['b', 'a', 'c']);
  assert.deepEqual(orderStep(rows, 'a', -1), []);
  assert.deepEqual(orderStep(rows, 'c', 1), []);
});
test('markdown export includes unfiled and archived content with answers and debriefs', () => {
  const d = emptySnapshot();
  d.briefs = [
    {
      id: 'brief',
      project_id: null,
      text: 'keep this',
      kind: 'idea',
      state: 'done',
      archived: true,
    } as Snapshot['briefs'][number],
  ];
  d.brief_lines = [
    { id: 'line', brief_id: 'brief', text: 'keep note', position: 0 } as Snapshot['brief_lines'][number],
  ];
  d.questions = [
    {
      id: 'q',
      brief_id: 'brief',
      question: 'why?',
      answered_at: 'now',
      answer_picks: ['because'],
      answer_note: 'detail',
    } as Snapshot['questions'][number],
  ];
  d.brief_docs = [{ id: 'doc', brief_id: 'brief', ref: 'src/index.ts', label: 'entry' }];
  d.chats = [{ id: 'chat', agent: 'claude', debrief: 'kept debrief' } as Snapshot['chats'][number]];
  d.chat_briefs = [{ chat_id: 'chat', brief_id: 'brief' }];
  const result = exportMarkdown(d);
  for (const text of [
    '# to brief',
    'keep this',
    'archived',
    'keep note',
    'why?',
    'because',
    'detail',
    'src/index.ts',
    'kept debrief',
  ])
    assert.ok(result.includes(text), text);
});
