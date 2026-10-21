import test from 'node:test';
import assert from 'node:assert/strict';
import { editDraft, hydrateDraft } from '../mobile/src/features/data/draftState.ts';

const fresh = key => ({ key, value: { text: '' }, ready: false, edited: false });
test('typing while disk read is pending preserves new text instead of replacing it with older saved text', () => {
  const typed = editDraft(fresh('project-one'), 'project-one', { text: 'new thought' });
  const loaded = hydrateDraft(typed, 'project-one', JSON.stringify({ text: 'older thought' }));
  assert.equal(loaded.value.text, 'new thought');
  assert.equal(loaded.ready, true);
});
test('late load or send completion from previous project cannot overwrite next project draft', () => {
  const current = hydrateDraft(fresh('project-two'), 'project-two', JSON.stringify({ text: 'second project' }));
  assert.equal(hydrateDraft(current, 'project-one', JSON.stringify({ text: 'first project' })).value.text, 'second project');
  assert.equal(editDraft(current, 'project-one', { text: '' }).value.text, 'second project');
});
