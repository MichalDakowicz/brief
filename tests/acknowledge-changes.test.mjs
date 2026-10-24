import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const source = fs.readFileSync(new URL('../mobile/src/features/data/acknowledgeChanges.ts', import.meta.url), 'utf8');
const { acknowledgeChanges } = await import(`data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source))}`);

test('acknowledged artwork stays replayable until its cache write completes', async () => {
  let finish; const gate = new Promise(resolve => { finish = resolve; }); const order = [];
  const next = { icon: 'svg:<svg><path d="M0 0L1 1"/></svg>' };
  const operation = acknowledgeChanges(next, async value => { assert.equal(value, next); order.push('writing'); await gate; order.push('durable'); }, () => order.push('published'), async () => order.push('removed'));
  assert.deepEqual(order, ['writing']); finish(); await operation;
  assert.deepEqual(order, ['writing', 'durable', 'published', 'removed']);
});
test('cache failure retains replayable mutation and does not publish unpersisted acknowledgement', async () => {
  const actions = [];
  await assert.rejects(acknowledgeChanges({}, async () => { throw new Error('disk full'); }, () => actions.push('published'), async () => actions.push('removed')), /disk full/);
  assert.deepEqual(actions, []);
});
