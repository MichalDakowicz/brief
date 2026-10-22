import test from 'node:test';
import assert from 'node:assert/strict';
import { fitPicture, centeredCrop, moveCrop, resizeCrop, cropPixels, cropRatios, rotatedPicture, cropCornerAt, cropFrame } from '../mobile/src/lib/pictureCrop.ts';

test('reopening restores the saved crop pixels at any screen size after rotation', () => {
  const image = rotatedPicture({ width: 1200, height: 900 }, 90);
  const region = { originX: 100, originY: 250, width: 650, height: 700 };
  for (const size of [270, 330, 370]) {
    const bounds = fitPicture(image.width, image.height, size);
    assert.deepEqual(cropPixels(cropFrame(region, bounds, image), bounds, image), region);
  }
});

test('corner grab areas extend inside and outside the frame and take priority over moving', () => {
  const rect = { x: 20, y: 30, width: 240, height: 180 };
  assert.equal(cropCornerAt(rect, { x: -10, y: 0 }), 'nw');
  assert.equal(cropCornerAt(rect, { x: 62, y: 72 }), 'nw');
  assert.equal(cropCornerAt(rect, { x: 300, y: 250 }), 'se');
  assert.equal(cropCornerAt(rect, { x: 140, y: 120 }), undefined);
});

test('free selects the full source and quarter turns swap export dimensions', () => {
  for (const rotation of [0, 90, 180, 270]) {
    const image = rotatedPicture({ width: 1200, height: 900 }, rotation);
    assert.deepEqual(image, rotation % 180 ? { width: 900, height: 1200 } : { width: 1200, height: 900 });
    const bounds = fitPicture(image.width, image.height, 330);
    assert.deepEqual(cropPixels(centeredCrop(bounds, null), bounds, image), { originX: 0, originY: 0, ...image });
  }
});

test('all four handles shrink a free crop while anchoring the opposite corner', () => {
  const bounds = { x: 0, y: 30, width: 300, height: 240 };
  for (const corner of ['nw', 'ne', 'sw', 'se']) {
    const west = corner.includes('w'); const north = corner.includes('n');
    const crop = resizeCrop(bounds, bounds, corner, west ? 60 : -60, north ? 50 : -50, null);
    assert.deepEqual(crop, { x: west ? 60 : 0, y: north ? 80 : 30, width: 240, height: 190 });
  }
});

test('landscape and portrait crops stay inside the displayed photo for every ratio', () => {
  for (const [width, height] of [[4000, 3000], [1000, 4000], [4000, 500]]) {
    const bounds = fitPicture(width, height, 300);
    for (const ratio of Object.values(cropRatios).flatMap(r => r ? [r, 1 / r] : [r])) {
      const rect = centeredCrop(bounds, ratio);
      assert.ok(rect.x >= bounds.x && rect.y >= bounds.y);
      assert.ok(rect.x + rect.width <= bounds.x + bounds.width + .001);
      assert.ok(rect.y + rect.height <= bounds.y + bounds.height + .001);
      if (ratio) assert.ok(Math.abs(rect.width / rect.height - ratio) < .001);
      for (const corner of ['nw', 'ne', 'sw', 'se']) {
        const resized = resizeCrop(rect, bounds, corner, 10000, -10000, ratio);
        assert.ok(resized.x >= bounds.x - .001 && resized.y >= bounds.y - .001);
        assert.ok(resized.x + resized.width <= bounds.x + bounds.width + .001);
        assert.ok(resized.y + resized.height <= bounds.y + bounds.height + .001);
        if (ratio) assert.ok(Math.abs(resized.width / resized.height - ratio) < .001);
      }
    }
  }
});

test('dragging clamps to photo edges and exports actual source pixels', () => {
  const bounds = fitPicture(4000, 2000, 300);
  const moved = moveCrop({ x: 50, y: 100, width: 200, height: 100 }, bounds, 999, -999);
  assert.deepEqual(moved, { x: 100, y: 75, width: 200, height: 100 });
  assert.deepEqual(cropPixels(moved, bounds, { width: 4000, height: 2000 }), { originX: 1333, originY: 0, width: 2667, height: 1333 });
});
