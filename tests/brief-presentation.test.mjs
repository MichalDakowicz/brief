import assert from 'node:assert/strict';
import test from 'node:test';
import { accountBriefCounts, briefPictures, briefStateLabel, inboxBriefs, newBriefLine, orderedBriefLines } from '../packages/core/src/briefPresentation.ts';
import { parityBrief, visualParityData } from '../scripts/fixtures/visualParityData.ts';

test('account counts include archive in the total and count only active briefs as open', () => {
  const { briefs } = visualParityData();
  assert.deepEqual(accountBriefCounts(briefs), { total: 8, open: 5, archived: 1 });
  assert.equal(briefStateLabel(briefs.find(brief => brief.archived)), 'archive');
});

test('picture notes keep a caption and its image together and stay out of the cover', () => {
  const { brief_lines: lines, attachments } = visualParityData();
  const standalone = { ...attachments[0], id: 'cover' };
  const fileReference = { ...attachments[0], id: lines[0].id, mime_type: 'text/plain' };
  const result = briefPictures([standalone, ...attachments, fileReference], lines, parityBrief);
  assert.deepEqual(result.cover.map(file => file.id), ['cover']);
  assert.equal(result.byLine.get(lines[1].id), attachments[0]);
  const earliest = newBriefLine(lines, parityBrief, ' later ', 'appended', '2025-01-01');
  assert.equal(earliest.text, 'later');
  assert.deepEqual(orderedBriefLines([earliest, ...lines.toReversed()], parityBrief).map(line => line.id), [
    lines[0].id, lines[1].id, 'appended',
  ]);
  const legacy = { ...lines[0], position: undefined };
  assert.equal(newBriefLine([legacy], parityBrief, 'next', 'next', '2026-01-01').position, 1);
});

test('the same inbox places manual blockers and waiting questions above the unfiled groups', () => {
  const data = visualParityData();
  data.briefs.push({ ...data.briefs[0], state: 'blocked', project_id: null, id: 'manual-block' });
  const inbox = inboxBriefs(data.briefs, data.questions, 'newest first', undefined, new Date(data.briefs[0].created_at));
  assert.deepEqual(inbox.waiting.map(brief => brief.id), ['manual-block', 'parity-question']);
  assert.deepEqual(inbox.groups.map(group => [group.label, group.briefs.map(brief => brief.id)]), [['today', ['parity-unfiled']]]);
});
