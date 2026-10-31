import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
async function load(path) { return import(`data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(fs.readFileSync(new URL(path, import.meta.url), 'utf8')))}`); }
const { logoFrame } = await load('../mobile/src/ui/logoTimeline.ts');
const { authReturn } = await load('../mobile/src/features/auth/authReturn.ts');

test('full launch draws once, types exact letters, and rests at the tucked prompt', () => {
  assert.equal(logoFrame(0).draw < .001, true);
  assert.equal(logoFrame(1495).whole, true); assert.equal(logoFrame(1496).whole, false);
  for (const [time, count] of [[3449, 0], [3450, 1], [3500, 2], [3730, 3], [3780, 4], [3890, 5]]) assert.equal(logoFrame(time).letters, count);
  const rest = logoFrame(7000); assert.equal(rest.x, -56); assert.equal(rest.y, 50); assert.equal(rest.angle, 45);
  assert.equal(rest.cornerLime, false); assert.equal(rest.cursorLime, false);
  assert.deepEqual(logoFrame(90000), rest);
});

test('restored 800ms flight has no drawing, wordmark, or full-sequence delay', () => {
  const start = logoFrame(0, true); assert.equal(start.whole, false); assert.equal(start.draw, 1); assert.ok(start.x === 0); assert.equal(start.angle < .001, true);
  assert.equal(logoFrame(240, true).y, -16);
  assert.equal(logoFrame(527, true).cursorVisible, false); assert.equal(logoFrame(528, true).cursorVisible, true);
  assert.equal(logoFrame(648, true).cursorVisible, false); assert.equal(logoFrame(728, true).cursorVisible, true);
  const rest = logoFrame(800, true); assert.equal(Math.abs(rest.x + 56) < .001, true); assert.equal(rest.y, 50); assert.equal(rest.letters, 0); assert.equal(rest.cornerLime, false);
});

test('auth handoff is shown only for own exact callback/recovery routes', () => {
  assert.equal(authReturn('brief://auth/callback?code=fixture'), 'callback');
  assert.equal(authReturn('brief://reset?code=fixture'), 'recovery');
  for (const value of ['https://example.com/auth/callback', 'brief://auth/callback/extra', 'brief://reset/extra', 'brief://user@auth/callback', 'brief://:fixture@auth/callback', 'brief://auth:123/callback', 'bad']) assert.equal(authReturn(value), undefined);
  assert.equal(authReturn('https://brief.test/auth/callback?code=fixture', 'https://brief.test'), 'callback');
  assert.equal(authReturn('https://other.test/auth/callback', 'https://brief.test'), undefined);
});
