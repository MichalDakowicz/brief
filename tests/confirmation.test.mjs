import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const source = fs.readFileSync(new URL('../mobile/src/ui/confirmationState.ts', import.meta.url), 'utf8');
const { ConfirmationState } = await import(`data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source))}`);
const options = { title: 'drop this brief?', body: 'fixture' };
const copySource = fs.readFileSync(new URL('../mobile/src/ui/confirmationCopy.ts', import.meta.url), 'utf8');
const { projectDropConfirmation, stopConfirmation } = await import(`data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(copySource))}`);

test('consequences use actual project count and distinguish one brief', () => {
  assert.match(projectDropConfirmation('solar', 12).body, /12 briefs stay/);
  assert.match(projectDropConfirmation('solar', 1).body, /1 brief stays/);
  assert.match(projectDropConfirmation('solar', 0).body, /0 briefs stay/);
  assert.equal(projectDropConfirmation('solar', 12).action, 'drop project');
});

test('stop confirmation identifies host/run and keeps batch count', () => {
  const one = stopConfirmation([{ pc: 'michu-pc', run: 'run 3' }]);
  assert.match(one.body, /michu-pc · run 3 stops after the step/);
  assert.equal(one.keep, 'keep running'); assert.equal(one.action, 'stop');
  const many = stopConfirmation([{ pc: 'first', run: 'one' }, { pc: 'second', run: 'two' }]);
  assert.match(many.body, /2 runs stop/); assert.equal(many.action, 'stop all');
});

test('confirmation waits for exit, defaults to keep and ignores duplicate decisions', async () => {
  const state = new ConfirmationState(); let settled = false;
  const result = state.request(options).then(answer => { settled = true; return answer; });
  const { id } = state.current;
  state.answer(id, true); state.answer(id, false);
  await Promise.resolve(); assert.equal(settled, false);
  state.finish(id); state.finish(id);
  assert.equal(await result, true); assert.equal(state.current, null);
  const dismissed = state.request(options); state.finish(state.current.id);
  assert.equal(await dismissed, false);
});

test('replacement cancels old request and stale exit cannot close the new one', async () => {
  const state = new ConfirmationState(); const old = state.request(options); const id = state.current.id;
  state.answer(id, true);
  const next = state.request({ ...options, title: 'new prompt' }); const nextId = state.current.id;
  assert.equal(await old, false);
  state.finish(id); state.answer(id, true);
  assert.equal(state.current.id, nextId); assert.equal(state.current.answer, undefined);
  state.answer(nextId, false); state.finish(nextId); assert.equal(await next, false);
});

test('provider disposal cancels pending work, including a closing confirmation', async () => {
  const state = new ConfirmationState(); const result = state.request(options);
  state.answer(state.current.id, true); state.cancel(); state.cancel();
  assert.equal(await result, false); assert.equal(state.current, null);
});
