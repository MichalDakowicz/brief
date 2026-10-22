import test from 'node:test';
import assert from 'node:assert/strict';
import { draftPhoto, originalPictureSource } from '../mobile/src/lib/draftPicture.ts';

test('saving and restoring repeated crops preserves the original bytes and dimensions', () => {
  const original = { base64: 'original-full-picture', width: 1200, height: 900, mime: 'image/png', name: 'original.png' };
  const crop = { rotation: 90, ratio: 'square', region: { originX: 100, originY: 200, width: 400, height: 400 } };
  const first = draftPhoto({ uri: 'cache://crop1', base64: 'first-crop', width: 400, height: 400, mimeType: 'image/jpeg', fileName: 'original.jpg', original, crop });
  const restored = JSON.parse(JSON.stringify(first));
  assert.equal(restored.base64, 'first-crop');
  assert.deepEqual(restored.original, original);
  assert.deepEqual(originalPictureSource(restored).crop, crop);
  assert.equal(originalPictureSource(restored).uri, 'data:image/png;base64,original-full-picture');
  const second = draftPhoto({ uri: 'cache://crop2', base64: 'second-crop', width: 600, height: 300, original: originalPictureSource(restored).original });
  assert.equal(second.base64, 'second-crop');
  assert.deepEqual(second.original, original);
  assert.equal(originalPictureSource(second).uri, originalPictureSource(first).uri);
});

test('legacy picture drafts reopen their available image', () => {
  const source = originalPictureSource({ base64: 'old-crop', mime: 'image/jpeg', name: 'old.jpg' });
  assert.equal(source.uri, 'data:image/jpeg;base64,old-crop');
  assert.equal(source.base64, 'old-crop');
});
