import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const source = fs.readFileSync(new URL('../mobile/src/features/projects/shelfLayout.ts', import.meta.url), 'utf8');
const { shelfLayout, foldedFrame } = await import(`data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source))}`);
const entries = [{ id: 'ping' }, ...Array.from({ length: 4 }, (_, order) => ({ id: `ping-${order}`, folderId: 'ping', order })), { id: 'home' }, { id: 'home-0', folderId: 'home' }, { id: 'brief' }, { id: 'solar' }];

test('opening mid-row flows children immediately after their folder, without empty cells', () => {
  const { frames } = shelfLayout(entries, ['home'], 100, 3, {});
  assert.deepEqual(Object.keys(frames), ['ping', 'home', 'home-0', 'brief', 'solar']);
  assert.deepEqual([frames.home.x, frames['home-0'].x, frames.brief.x, frames.brief.y], [112, 224, 0, 176]);
  const closed = shelfLayout(entries, [], 100, 3, {});
  assert.equal(closed.frames.brief.x, 224); assert.equal(closed.frames.solar.y, 176);
});

test('multiple folders stay independent and large text rows use their tallest measured tile', () => {
  const { frames, height } = shelfLayout(entries, ['ping', 'home'], 160, 2, { 'ping-0': 270 });
  assert.equal(frames['ping-1'].y, 288);
  assert.equal(frames.home.x, 172);
  assert.equal(frames['home-0'].y, 760);
  assert.equal(height, 1214);
  assert.deepEqual(foldedFrame(frames.home, 0), { x: 184.8, y: 546.4 });
  assert.deepEqual(foldedFrame(frames.home, 9), foldedFrame(frames.home, 2));
});
