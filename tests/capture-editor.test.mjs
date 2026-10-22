import test from 'node:test';
import assert from 'node:assert/strict';
import { replaceCaptureTitle, joinCaptureTitle, capturePasteCount } from '../mobile/src/lib/captureEditor.ts';

test('return or multiline paste in the title preserves all existing notes', () => {
  assert.equal(replaceCaptureTitle('rebuild apk\ncolour\nshare sheet', 'rebuild\napk'), 'rebuild\napk\ncolour\nshare sheet');
  assert.equal(replaceCaptureTitle('rebuild apk', 'rebuild apk\n'), 'rebuild apk\n');
});

test('editing a title does not change blank lines or markdown in the notes', () => {
  assert.equal(replaceCaptureTitle('old\n**colour**\n\n*share*', 'new'), 'new\n**colour**\n\n*share*');
});

test('backspace at the start of notes joins only the first note to the title', () => {
  assert.equal(joinCaptureTitle('rebuild\napk\ncolour\nshare'), 'rebuildapk\ncolour\nshare');
  assert.equal(joinCaptureTitle('rebuild\n'), 'rebuild');
});

test('only multiline clipboard insertion offers splitting, never typed Return or ordinary typing', () => {
  assert.equal(capturePasteCount('one', 'one\n', 'one\ntwo'), 0);
  assert.equal(capturePasteCount('one\ntw', 'one\ntwo', 'one\ntwo'), 0);
  assert.equal(capturePasteCount('one', 'one\nx', 'different\nclipboard'), 0);
  assert.equal(capturePasteCount('', 'one\ntwo', 'one\ntwo'), 2);
  assert.equal(capturePasteCount('old', 'one\ntwo', 'one\ntwo'), 2);
  assert.equal(capturePasteCount('prefix  suffix', 'prefix one\ntwo suffix', 'one\ntwo'), 2);
});

test('paste suggestion counts every brief in the resulting draft, including the existing title', () => {
  const pasted = 'new splash colour\ncheck the share sheet\ntest the launch screen\nverify the final layout';
  assert.equal(capturePasteCount('rebuild apk\ntemporary', `rebuild apk\n${pasted}`, pasted), 5);
});
