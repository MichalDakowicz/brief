import test from 'node:test';
import assert from 'node:assert/strict';
import { briefTabLabels } from '../src/navigation/briefTabLabels.ts';
import type { Pane } from '../src/navigation/paneState.ts';

test('wording updates every matching tab across panes without changing routes or focus', () => {
  const panes: Pane[] = [
    { id: 'left', active: 'a', tabs: [
      { id: 'a', path: '/brief/b', label: 'old' },
      { id: 'inactive', path: '/brief/b?highlight=note', label: 'old' },
      { id: 'missing', path: '/brief/missing', label: 'kept' },
    ] },
    { id: 'right', active: 'project', tabs: [
      { id: 'duplicate', path: '/brief/b', label: 'old' },
      { id: 'project', path: '/projects/b', label: 'project' },
    ] },
  ];
  const next = briefTabLabels(panes, [{ id: 'b', text: 'new wording' }]);
  assert.deepEqual(next.map((pane) => pane.tabs.map((tab) => tab.label)), [
    ['new wording', 'new wording', 'kept'], ['new wording', 'project'],
  ]);
  assert.deepEqual(next.map((pane) => pane.active), ['a', 'project']);
  assert.equal(next[0].tabs[1].path, '/brief/b?highlight=note');
  assert.equal(next[1].tabs[1], panes[1].tabs[1]);
  assert.equal(panes[0].tabs[0].label, 'old');
});

test('restoring or reopening an old tab uses current wording and unchanged labels retain identity', () => {
  const panes: Pane[] = [{ id: 'p', active: 't', tabs: [{ id: 't', path: '/brief/b', label: 'old' }] }];
  const current = [{ id: 'b', text: 'synced from mobile' }];
  const next = briefTabLabels(panes, current);
  assert.equal(next[0].tabs[0].label, 'synced from mobile');
  assert.equal(briefTabLabels(next, current), next);
  assert.equal(briefTabLabels(panes, []), panes);
});
