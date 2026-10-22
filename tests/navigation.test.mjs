import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const source = fs.readFileSync(new URL('../mobile/src/features/navigation/navigationState.ts', import.meta.url), 'utf8');
const { navigationState } = await import(`data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source))}`);

test('a repeat tab tap requests scroll without replacing the route or history', () => {
  for (const screen of ['dump', 'projects', 'inbox', 'chats', 'desk']) {
    const state = { stack: [{ screen }], scrollRequest: 0 };
    const next = navigationState(state, { type: 'tab', screen });
    assert.equal(next.stack, state.stack);
    assert.equal(next.scrollRequest, 1);
    assert.equal(navigationState(next, { type: 'tab', screen }).scrollRequest, 2);
  }
});

test('the selected projects tab returns from a project detail before requesting scroll', () => {
  const state = { stack: [{ screen: 'projects' }, { screen: 'project', id: 'p' }], scrollRequest: 3 };
  assert.deepEqual(navigationState(state, { type: 'tab', screen: 'projects' }), { stack: [{ screen: 'projects' }], scrollRequest: 3 });
  assert.equal(state.stack.length, 2);
});

test('desk tab exits pairing instead of treating the pairing screen as a repeat tap', () => {
  const state = { stack: [{ screen: 'desk', pair: true }], scrollRequest: 0 };
  assert.deepEqual(navigationState(state, { type: 'tab', screen: 'desk' }), { stack: [{ screen: 'desk' }], scrollRequest: 0 });
});

test('push, back and explicit root keep their existing navigation semantics', () => {
  const initial = { stack: [{ screen: 'dump' }], scrollRequest: 2 };
  assert.equal(navigationState(initial, { type: 'back' }), initial);
  const detail = navigationState(initial, { type: 'go', route: { screen: 'brief', id: 'b' } });
  assert.deepEqual(navigationState(detail, { type: 'back' }), initial);
  assert.deepEqual(navigationState(detail, { type: 'root', route: { screen: 'desk', pair: true } }), { stack: [{ screen: 'desk', pair: true }], scrollRequest: 2 });
});
