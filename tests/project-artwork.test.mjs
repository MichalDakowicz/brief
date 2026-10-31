import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
async function load(name) { const source = fs.readFileSync(new URL(`../mobile/src/lib/${name}.ts`, import.meta.url), 'utf8'); return import(`data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source))}`); }
const { normalizeHex, hexToHSV, hsvToHex } = await load('projectColour');
const { normalizeProjectSVG } = await load('projectSVG');

test('custom hex input accepts short colours, preserves exact chosen colours and rejects invalid saves', () => {
  assert.equal(normalizeHex(' abc '), '#AABBCC');
  for (const hex of ['#000000', '#FFFFFF', '#A3E635', '#A63DA6', '#F97316', '#64748B', '#000001']) assert.equal(hsvToHex(hexToHSV(hex)), hex);
  for (const hex of ['', '#12345', '#FFGG00', 'red', '#12345678']) assert.equal(normalizeHex(hex), undefined);
  assert.equal(hsvToHex({ h: 360, s: 1, v: 1 }), '#FF0000');
});
test('SVG import preserves outline geometry and transparent fills while making all paint monochrome', () => {
  const source = '<svg width="32" height="16" fill="none"><path d="M1 1L9 9" stroke="#ff0000" stroke-width="2"/><circle cx="5" cy="5" r="2" fill="blue"/></svg>';
  const icon = normalizeProjectSVG(source);
  assert.match(icon, /viewBox="0 0 32 16"/); assert.match(icon, /fill="none"/); assert.match(icon, /stroke="currentColor"/); assert.match(icon, /stroke-width="2"/); assert.doesNotMatch(icon, /blue|ff0000/);
  assert.equal(normalizeProjectSVG(icon.slice(4)), icon);
});
test('common editor style exports retain strokes without forwarding CSS or executable content', () => {
  const icon = normalizeProjectSVG('<svg><style>.outline{fill:none;stroke:red;stroke-width:2.5}</style><path class="outline" d="M0 0L24 24" onclick="alert(1)"/><script>alert(2)</script><image href="https://example.com/private.png"/></svg>');
  assert.match(icon, /fill="none"/); assert.match(icon, /stroke="currentColor"/); assert.match(icon, /stroke-width="2.5"/); assert.doesNotMatch(icon, /script|alert|image|http|style=|class=/);
});
test('SVG local symbols survive; external references, entities and malformed documents do not', () => {
  assert.match(normalizeProjectSVG('<svg><defs><path id="mark" d="M0 0L9 9"/></defs><use href="#mark"/></svg>'), /href="#mark"/);
  for (const source of ['<!DOCTYPE svg [<!ENTITY x "bad">]><svg/>', '<svg><g></svg>', '<svg><use href="https://example.com/icon"/></svg>', '<svg/>', '<svg>' + ' '.repeat(200001) + '</svg>']) assert.throws(() => normalizeProjectSVG(source));
});
