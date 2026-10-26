import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanPath,
  validPanes,
  focusRoute,
  collapsePanes,
  layoutHash,
  panePaths,
  validRatio,
  validCuts,
} from '../src/navigation/paneState.ts';

test('restored panes reject stale structures and repair missing active tabs', () => {
  assert.deepEqual(validPanes({ panes: [] }), []);
  assert.deepEqual(validPanes([null, { id: 'broken', tabs: [] }]), []);
  assert.deepEqual(
    validPanes([{ id: 'p', tabs: [{ id: 't', path: '/chats?preview=design', label: 'chats' }], active: 'gone' }]),
    [{ id: 'p', tabs: [{ id: 't', path: '/chats', label: 'chats' }], active: 't' }],
  );
});

test('route normalization strips preview flags without losing search filters', () => {
  assert.equal(cleanPath('/?preview=design'), '/dump');
  assert.equal(cleanPath('/search?q=auth&preview=design&kind=glitch'), '/search?q=auth&kind=glitch');
  assert.equal(cleanPath('//outside.example'), '/dump');
  assert.equal(cleanPath('https://outside.example'), '/dump');
});

test('history fallback selects an existing tab without duplicating it or changing other panes', () => {
  const panes = validPanes([
    {
      id: 'left',
      active: 'a',
      tabs: [
        { id: 'a', path: '/dump', label: 'dump' },
        { id: 'b', path: '/inbox', label: 'inbox' },
      ],
    },
    { id: 'right', active: 'c', tabs: [{ id: 'c', path: '/chats', label: 'chats' }] },
  ]);
  const next = focusRoute(panes, 'left', '/inbox', { id: 'new', path: '/inbox', label: 'inbox' });
  assert.equal(next[0].active, 'b');
  assert.equal(next[0].tabs.length, 2);
  assert.equal(next[1], panes[1]);
});

test('collapsing desktop panes retains every open tab and active destination', () => {
  const panes = validPanes(
    ['brief', 'chats', 'preview'].map((name) => ({
      id: name,
      active: name,
      tabs: [{ id: name, path: '/' + name, label: name }],
    })),
  );
  const collapsed = collapsePanes(panes, 'chats');
  assert.equal(collapsed[0].active, 'chats');
  assert.deepEqual(
    collapsed[0].tabs.map((t) => t.id),
    ['chats', 'brief', 'preview'],
  );
  assert.deepEqual(panePaths(layoutHash(panes), 1920), ['/brief', '/chats', '/preview']);
  assert.deepEqual(panePaths(layoutHash(panes), 1280), ['/brief', '/chats']);
});

test('corrupt divider preferences cannot produce invalid CSS tracks', () => {
  assert.equal(validRatio('broken'), 0.5);
  assert.equal(validRatio(Number.NaN), 0.5);
  assert.equal(validRatio(10), 0.75);
  assert.deepEqual(validCuts([0.7, 0.2]), [1 / 3, 2 / 3]);
  assert.deepEqual(validCuts([0.25, 0.75]), [0.25, 0.75]);
});
