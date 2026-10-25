import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const source = fs.readFileSync(new URL('../mobile/src/features/capture/crashReport.ts', import.meta.url), 'utf8');
const { parseCrash, parseCrashReceipts, pendingCrash, crashReceipt } = await import(`data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source))}`);
const report = { signature: 'a'.repeat(64), stack: 'Error: actual captured stack', count: 1, at: 1500, buildId: 'release-1' };
const context = { buildId: 'release-1', installedAt: 1000, sessionStartedAt: 2000, version: '1.0' };
const event = (changes = {}, source = 'native') => ({ source, report: { ...report, ...changes } });

test('ordinary launches and malformed evidence never claim a crash', () => {
  for (const raw of [null, '', '{broken', 'null', '[]', '{}', JSON.stringify({ ...report, count: -1 }), JSON.stringify({ ...report, at: '1500' }), JSON.stringify({ ...report, stack: '' }), JSON.stringify({ ...report, signature: 'invalid' })]) assert.equal(parseCrash(raw), undefined);
  assert.equal(pendingCrash([], {}, context), undefined);
  assert.deepEqual(parseCrashReceipts('{broken'), {});
  assert.deepEqual(parseCrashReceipts('{"native":{"count":1}}'), {});
});

test('a real previous-session crash is offered, but old installation evidence stays quiet', () => {
  assert.deepEqual(pendingCrash([event()], {}, context), event());
  assert.equal(pendingCrash([event({ at: 999, buildId: undefined })], {}, context), undefined);
  assert.equal(pendingCrash([event({ buildId: 'old-debug-install' })], {}, context), undefined);
  assert.equal(pendingCrash([event({ at: 2001 })], {}, context), undefined);
  assert.deepEqual(pendingCrash([event({ at: 2001 })], {}, { ...context, sessionStartedAt: 3000 }), event({ at: 2001 }));
});

test('dismissing survives restart serialization and never consumes a newer occurrence', () => {
  const receipts = parseCrashReceipts(JSON.stringify({ native: crashReceipt(report, 'dismissed') }));
  assert.equal(pendingCrash([event()], receipts, context), undefined);
  assert.deepEqual(pendingCrash([event({ count: 2, at: 1600 })], receipts, context), event({ count: 2, at: 1600 }));
  assert.deepEqual(pendingCrash([event({ at: 1600 })], receipts, context), event({ at: 1600 }));
  assert.deepEqual(pendingCrash([event({ signature: 'b'.repeat(64) })], receipts, context), event({ signature: 'b'.repeat(64) }));
});

test('filed reports stay filed while newer counts and other sources remain independent', () => {
  assert.equal(pendingCrash([event({ filedCount: 1 })], {}, context), undefined);
  assert.equal(pendingCrash([event()], { native: crashReceipt(report, 'filed') }, context), undefined);
  assert.deepEqual(pendingCrash([event({ count: 2, filedCount: 1 })], {}, context), event({ count: 2, filedCount: 1 }));
  assert.deepEqual(pendingCrash([event({}, 'js')], { native: crashReceipt(report, 'dismissed') }, context), event({}, 'js'));
});

test('newest eligible evidence wins across JS and native without modifying the records', () => {
  const records = [event(), event({ at: 1800 }, 'js')];
  assert.equal(pendingCrash(records, {}, context), records[1]);
  assert.equal(records[0].source, 'native');
  assert.equal(pendingCrash(records, { js: crashReceipt(records[1].report, 'dismissed') }, context), records[0]);
});

test('legacy same-install records retain bounded evidence and filed counts', () => {
  const parsed = parseCrash(JSON.stringify({ ...report, buildId: undefined, stack: 'x'.repeat(40000), filedCount: 1 }));
  assert.equal(parsed.stack.length, 30000); assert.equal(parsed.filedCount, 1);
  assert.equal(pendingCrash([{ source: 'js', report: parsed }], {}, context), undefined);
});
