import test from 'node:test';
import assert from 'node:assert/strict';
import { emptySnapshot, type Brief, type Change, type Project } from '../../packages/core/src/model.ts';
import { fileDraggedBriefs } from '../src/features/capture/fileDraggedBriefs.ts';

function setup() {
  const data = emptySnapshot(),
    batches: Change[][] = [];
  data.projects = [{ id: 'target' } as Project];
  data.briefs = [
    { id: 'one', project_id: 'source' },
    { id: 'two', project_id: null },
  ] as Brief[];
  return {
    data,
    batches,
    transact: async (changes: Change[]) => {
      batches.push(changes);
    },
  };
}

test('filing picked rows onto pin writes each existing brief once and undo restores distinct origins', async () => {
  const store = setup();
  const undo = await fileDraggedBriefs(store, JSON.stringify(['one', 'two', 'one', 'stale']), 'target');
  assert.deepEqual(
    store.batches[0].map((change) => change.row),
    [
      { id: 'one', project_id: 'target' },
      { id: 'two', project_id: 'target' },
    ],
  );
  await undo();
  assert.deepEqual(
    store.batches[1].map((change) => change.row),
    [
      { id: 'one', project_id: 'source' },
      { id: 'two', project_id: null },
    ],
  );
});

test('foreign or missing drag targets cannot create brief rows or lose records', async () => {
  const store = setup();
  for (const payload of ['invalid', '{}', '[]', '[1]', '["stale"]'])
    await assert.rejects(fileDraggedBriefs(store, payload, 'target'));
  await assert.rejects(fileDraggedBriefs(store, '["one"]', 'removed-project'));
  assert.equal(store.batches.length, 0);
});

test('failed filing does not return an undo receipt', async () => {
  const store = setup();
  await assert.rejects(
    fileDraggedBriefs(
      {
        ...store,
        transact: async () => {
          throw new Error('quota');
        },
      },
      '["one"]',
      'target',
    ),
    /quota/,
  );
});
