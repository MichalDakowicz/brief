import test from 'node:test';
import assert from 'node:assert/strict';
import { readPictureCrop, type PictureCrop } from '../src/data/pictureCrop.ts';
import { readCaptureFiles, cropCaptureFile, type CaptureFile } from '../src/features/capture/captureFileState.ts';
import { createDraftFiles } from '../src/features/capture/draftFiles.ts';
import type { DraftFileRecord } from '../src/features/capture/draftFileChanges.ts';

const coordinates: PictureCrop = {
  box: { x: 0.1, y: 0.2, width: 0.6, height: 0.5 },
  rotation: 90,
  ratio: 'free',
};
const picture = (name: string) => new File([name], name, { type: 'image/png' });

test('legacy file drafts remain readable without invented crop metadata', () => {
  const file = picture('original.png');
  assert.deepEqual(readCaptureFiles([file]), [{ file }]);
});

test('repeated draft crops retain first original instead of shrinking source repeatedly', async () => {
  const original = picture('original.png');
  const first = cropCaptureFile({ file: original }, picture('first.png'), coordinates);
  const second = cropCaptureFile(first, picture('second.png'), { ...coordinates, rotation: 270 });
  assert.equal(second.original, original);
  assert.equal(await second.original!.text(), 'original.png');
  assert.equal(second.file.name, 'second.png');
  assert.equal(second.crop!.rotation, 270);
});

test('saved draft reload retains cropped bytes, original bytes and exact crop coordinates', async () => {
  let stored: DraftFileRecord<CaptureFile> | undefined;
  const entry = cropCaptureFile({ file: picture('original.png') }, picture('crop.png'), coordinates);
  const draft = createDraftFiles<CaptureFile>([], {
    read: async () => undefined,
    update: async (apply) => (stored = apply(stored)),
  });
  await draft.restore();
  draft.set([entry]);
  await draft.settled();
  const reloaded = createDraftFiles<CaptureFile>([], {
    read: async () => stored,
    update: async (apply) => (stored = apply(stored)),
    decode: readCaptureFiles,
  });
  await reloaded.restore();
  const restored = reloaded.snapshot().files[0];
  assert.equal(await restored.file.text(), 'crop.png');
  assert.equal(await restored.original!.text(), 'original.png');
  assert.deepEqual(restored.crop, coordinates);
});

test('crop coordinates are discarded when original is unavailable', () => {
  const file = picture('crop.png');
  assert.deepEqual(readCaptureFiles([{ file, crop: coordinates }]), [{ file, original: undefined, crop: undefined }]);
});

test('invalid stored crop coordinates fall back without losing attached picture', () => {
  for (const invalid of [
    null,
    { ...coordinates, rotation: 45 },
    { ...coordinates, ratio: 'unknown' },
    ...[{ x: -0.1 }, { y: Number.NaN }, { width: 0 }, { height: Infinity }, { width: 1.1 }, { y: 0.9 }].map((box) => ({
      ...coordinates,
      box: { ...coordinates.box, ...box },
    })),
  ])
    assert.equal(readPictureCrop(invalid), undefined);
  const file = picture('crop.png'),
    original = picture('original.png');
  const restored = readCaptureFiles([{ file, original, crop: { invalid: true } }])[0];
  assert.equal(restored.file, file);
  assert.equal(restored.original, original);
  assert.equal(restored.crop, undefined);
  assert.throws(() => readCaptureFiles([{ name: 'broken' }]), /could not be restored/);
});
