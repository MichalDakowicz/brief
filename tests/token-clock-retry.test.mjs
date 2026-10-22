import test from 'node:test';
import assert from 'node:assert/strict';
import { tokenClockRetry } from '../mobile/src/lib/tokenClockRetry.ts';

test('new token clock disagreement retries until the API accepts the same session', async () => {
  let calls = 0; const delays = [];
  const result = await tokenClockRetry(async () => ++calls < 3 ? { error: { message: 'JWT issued at future' } } : { error: null, data: 'account shelf' }, async ms => { delays.push(ms); });
  assert.equal(result.data, 'account shelf'); assert.equal(calls, 3); assert.deepEqual(delays, [500, 1000]);
});
test('clock retries are bounded; other authorization errors never retry', async () => {
  let calls = 0;
  await tokenClockRetry(async () => { calls++; return { error: { message: 'JWT issued at future' } }; }, async () => {});
  assert.equal(calls, 5);
  calls = 0;
  await tokenClockRetry(async () => { calls++; return { error: { message: 'permission denied' } }; }, async () => { assert.fail('must not retry'); });
  assert.equal(calls, 1);
});
