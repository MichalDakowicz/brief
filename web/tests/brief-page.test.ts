import test from 'node:test';
import assert from 'node:assert/strict';
import { emptySnapshot, overlay, type Brief, type Snapshot, type Change } from '@brief/core';
import { wordingPlan, linePlan, removeLinePlan, finishBriefPlan } from '../src/features/briefs/threadPlan.ts';
import { pictureNotes } from '../src/features/briefs/pictureNotes.ts';
import { docReference } from '../src/features/briefs/docReference.ts';
import { planFiling } from '../src/features/briefs/filing.ts';
import { saveWithFiles } from '../src/data/saveWithFiles.ts';
import { queueChanges } from '../src/data/queue.ts';
const now = '2026-10-26T12:00:00Z';
function fixture(): Snapshot {
  const data = emptySnapshot();
  data.briefs = [
    {
      id: 'b',
      text: 'original',
      project_id: null,
      kind: 'idea',
      state: 'open',
      importance: 'normal',
      archived: false,
      agent: null,
      position: 0,
      created_at: now,
      updated_at: now,
    } satisfies Brief,
  ];
  data.brief_lines = [
    { id: 'l', brief_id: 'b', text: 'note', source: 'user', agent: null, position: 4, created_at: now },
  ];
  return data;
}
const apply = (data: Snapshot, changes: Change[]) =>
  overlay(
    data,
    queueChanges(changes, 'u', 'batch', () => 'm'),
  );
test('wording save rejects disappeared parent or changed wording without overwriting', () => {
  const data = fixture();
  assert.throws(() => wordingPlan(data, 'gone', 'original', 'draft'), /gone/);
  assert.throws(() => wordingPlan(data, 'b', 'old', 'draft'), /changed elsewhere/);
  assert.deepEqual(wordingPlan(data, 'b', 'original', ' original '), []);
  assert.equal(apply(data, wordingPlan(data, 'b', 'original', ' new words ')).briefs[0].text, 'new words');
});
test('append derives last current position and rejects missing brief', () => {
  assert.equal(linePlan(fixture(), 'b', ' next ', 'new', now)[0].row.position, 5);
  assert.throws(() => linePlan(fixture(), 'gone', 'next', 'new', now), /gone/);
});
test('picture notes pair caption and attachment IDs and append ordered images', async () => {
  let seq = 0;
  const data = fixture();
  const plan = pictureNotes(
    data,
    'b',
    [
      new File(['a'], 'a.png', { type: 'image/png' }),
      new File(['b'], 'b.png', { type: 'image/png' }),
      new File(['x'], 'x.txt'),
    ],
    ' caption ',
    () => 'image-' + ++seq,
    now,
  );
  let accepted: Change[] = [];
  await saveWithFiles('u', plan.changes, plan.notes, {
    id: () => 'unexpected',
    saveBlob: async () => {},
    transact: async (changes) => {
      accepted = changes;
    },
  });
  const next = apply(data, accepted);
  assert.deepEqual(
    next.brief_lines.slice(1).map((line) => [line.id, line.text, line.position]),
    [
      ['image-1', 'caption', 5],
      ['image-2', '', 6],
    ],
  );
  assert.deepEqual(
    next.attachments.map((file) => file.id),
    ['image-1', 'image-2'],
  );
});
test('picture note blob failure accepts neither caption nor attachment', async () => {
  const plan = pictureNotes(
    fixture(),
    'b',
    [new File(['x'], 'x.png', { type: 'image/png' })],
    'caption',
    () => 'pic',
    now,
  );
  let writes = 0;
  await assert.rejects(
    saveWithFiles('u', plan.changes, plan.notes, {
      id: () => 'unexpected',
      saveBlob: async () => {
        throw new Error('quota');
      },
      transact: async () => {
        writes++;
      },
    }),
    /quota/,
  );
  assert.equal(writes, 0);
});
test('duplicate supplied picture IDs reject before bytes or metadata writes', async () => {
  let writes = 0;
  const file = new File(['x'], 'x.png');
  await assert.rejects(
    saveWithFiles(
      'u',
      [],
      [
        { id: 'same', file, parent: { brief_id: 'b' } },
        { id: 'same', file, parent: { brief_id: 'b' } },
      ],
      {
        id: () => 'x',
        saveBlob: async () => {
          writes++;
        },
        transact: async () => {
          writes++;
        },
      },
    ),
    /distinct identities/,
  );
  assert.equal(writes, 0);
});
test('removing picture line removes paired image but preserves unrelated cover', () => {
  const data = fixture();
  data.attachments = ['l', 'cover'].map((id) => ({
    id,
    brief_id: 'b',
    chat_id: null,
    storage_path: 'u/' + id + '/x.png',
    name: 'x.png',
    mime_type: 'image/png',
    size_bytes: 1,
  }));
  const next = apply(data, removeLinePlan(data, 'l'));
  assert.equal(next.brief_lines.length, 0);
  assert.deepEqual(
    next.attachments.map((file) => file.id),
    ['cover'],
  );
  data.brief_lines[0].source = 'agent';
  assert.throws(() => removeLinePlan(data, 'l'), /no longer editable/);
});
test('multi-project filing preserves picture-note identity pair in clone', () => {
  const data = fixture();
  data.attachments = [
    {
      id: 'l',
      brief_id: 'b',
      chat_id: null,
      storage_path: 'u/l/x.png',
      name: 'x.png',
      mime_type: 'image/png',
      size_bytes: 1,
    },
  ];
  let seq = 0;
  const next = apply(data, planFiling(data, data.briefs, ['p', 'q'], () => 'copy-' + ++seq).changes);
  const clone = next.briefs.find((brief) => brief.id !== 'b')!;
  assert.equal(
    next.brief_lines.find((line) => line.brief_id === clone.id)!.id,
    next.attachments.find((file) => file.brief_id === clone.id)!.id,
  );
});
test('looks-good resolves all linked unread debriefs together with done', () => {
  const data = fixture();
  data.chats = ['c1', 'c2'].map((id) => ({
    id,
    pc_id: null,
    project_id: null,
    folder_path: '',
    title: id,
    agent: 'claude',
    access: 'ask',
    model: null,
    effort: null,
    state: 'done',
    step: null,
    debrief: 'finished',
    debrief_read_at: null,
    updated_at: now,
    created_at: now,
  }));
  data.chat_briefs = data.chats.map((chat) => ({ chat_id: chat.id, brief_id: 'b' }));
  const next = apply(data, finishBriefPlan(data, 'b', now));
  assert.equal(next.briefs[0].state, 'done');
  assert.ok(next.chats.every((chat) => chat.debrief_read_at === now));
  data.questions = [
    {
      id: 'q',
      brief_id: 'b',
      question: '?',
      options: [],
      answer_picks: null,
      answer_note: null,
      answered_at: null,
      answered_via: null,
      dismissed_at: null,
      agent: null,
      created_at: now,
    },
  ];
  assert.throws(() => finishBriefPlan(data, 'b', now), /answer questions first/);
});
test('document references distinguish repo filenames, links and blocked schemes', () => {
  assert.equal(docReference(' auth.ts '), 'auth.ts');
  assert.equal(docReference('src/routes/auth.ts'), 'src/routes/auth.ts');
  assert.equal(docReference('C:\\dev\\auth.ts'), 'C:\\dev\\auth.ts');
  assert.equal(docReference('example.com/docs'), 'https://example.com/docs');
  assert.throws(() => docReference('javascript:alert(1)'), /http link/);
  assert.throws(() => docReference('file:///etc/passwd'), /http link/);
  assert.throws(() => docReference('https://'), /not valid/);
});
