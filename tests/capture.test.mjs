import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDump } from '../mobile/src/lib/dump.ts';

test('normal capture keeps one thought and appends its notes, preserving markdown', () => {
  assert.deepEqual(parseDump('\r\nfix **redirect**\r\n  android only  \r\n\r\nkeep *fallback*\n', false), [{ text: 'fix **redirect**', notes: ['android only','keep *fallback*'] }]);
});
test('raw capture ignores blank lines and creates independent briefs', () => {
  assert.deepEqual(parseDump('one\n\n two \nthree\n', true), [{ text: 'one', notes: [] },{ text: 'two', notes: [] },{ text: 'three', notes: [] }]);
});
test('empty drafts never create empty briefs', () => {
  assert.deepEqual(parseDump(' \n\r\n ', false), []);
  assert.deepEqual(parseDump('', true), []);
});
