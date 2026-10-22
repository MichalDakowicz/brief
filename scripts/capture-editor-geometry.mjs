import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

// The caller owns an empty test draft and supplies its accessibility bounds.
// Repeated I glyphs expose paragraph indentation independently of glyph width.
const [bounds, directory, mode = 'notes', savedImage] = process.argv.slice(2);
const [left, top, right, bottom] = bounds.match(/\d+/g).map(Number);
if (!savedImage) execFileSync('adb', ['shell', 'input', 'keyevent', '21', '22']);
const png = savedImage ? fs.readFileSync(savedImage) : execFileSync('adb', ['exec-out', 'screencap', '-p']);
fs.writeFileSync(path.join(directory, `geometry-${mode}.png`), png);
const { data, info } = await sharp(png).extract({ left, top, width: right - left, height: bottom - top }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const rows = []; const cursor = [];
for (let y = 0; y < info.height; y++) {
  let ink = Infinity;
  for (let x = 0; x < info.width; x++) {
    const offset = (y * info.width + x) * info.channels;
    const [r, g, b] = data.subarray(offset, offset + 3);
    if (r > 170 && g > 170 && b > 170 && Math.max(r, g, b) - Math.min(r, g, b) <= 12) ink = Math.min(ink, x);
    if (g > 190 && r > 120 && r < 195 && b < 100) cursor.push({ x, y });
  }
  if (Number.isFinite(ink)) rows.push({ y, x: ink });
}
const glyphs = [];
for (const row of rows) {
  const last = glyphs.at(-1);
  if (!last || row.y > last.bottom + 10) glyphs.push({ top: row.y, bottom: row.y, left: row.x });
  else { last.bottom = row.y; last.left = Math.min(last.left, row.x); }
}
const notes = mode.startsWith('notes') || mode === 'cursor';
assert.equal(glyphs.length, notes ? Number(mode.slice(5)) || 3 : 1, 'Expected isolated title/note glyphs');
assert.ok(glyphs[0].left < 10, `Title inherited indentation: ${glyphs[0].left}px`);
if (notes) {
  assert.ok(glyphs[1].left > glyphs[0].left + 10, 'Note lost indentation');
  if (mode !== 'cursor') assert.ok(glyphs.slice(2).every(glyph => Math.abs(glyphs[1].left - glyph.left) <= 1), 'Later note accumulated indentation');
  assert.ok(cursor.length, 'Cursor was not visible in the captured editor');
  assert.ok(Math.abs(Math.min(...cursor.map(point => point.x)) - glyphs[1].left) <= 8, 'Blank-note cursor is outside the note column');
  assert.ok(Math.min(...cursor.map(point => point.y)) > glyphs.at(-1).bottom, 'Cursor did not reach the empty final note');
}
console.log(`PASS: ${mode} geometry ${JSON.stringify(glyphs)}`);
