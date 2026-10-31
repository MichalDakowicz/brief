import test from 'node:test';
import assert from 'node:assert/strict';
import { emptySnapshot, overlay, type Snapshot, type Chat, type Message, type Change } from '@brief/core';
import {
  messagePlan,
  queuePlan,
  stopChatPlan,
  chatOnlyEditPlan,
  chatMessages,
  queuedMessage,
  restoreQueuePlan,
} from '../src/features/chats/chatPlan.ts';
import {
  tokenAt,
  rebaseReferences,
  readChatDraft,
  type ComposerReference,
} from '../src/features/chats/composerReferences.ts';
import { approvalPlan } from '../src/features/chats/approvalPlan.ts';
import { queueChanges } from '../src/data/queue.ts';
const now = '2026-10-26T12:00:00Z';
function fixture(): Snapshot {
  const data = emptySnapshot();
  data.chats = [
    {
      id: 'c',
      pc_id: null,
      project_id: null,
      folder_path: '/repo',
      title: 'chat',
      agent: 'claude',
      access: 'edit',
      model: null,
      effort: null,
      state: 'running',
      step: null,
      debrief: null,
      debrief_read_at: null,
      updated_at: now,
      created_at: now,
    } satisfies Chat,
  ];
  data.briefs = [
    {
      id: 'b',
      text: 'same title',
      project_id: null,
      kind: 'idea',
      state: 'open',
      importance: 'normal',
      archived: false,
      agent: null,
      position: 0,
      created_at: now,
      updated_at: now,
    },
  ];
  data.chat_messages = [
    {
      id: 'queued',
      chat_id: 'c',
      role: 'user',
      text: 'later',
      payload: { delivery: 'queue', attachment_ids: ['file'] },
      created_at: now,
    },
  ];
  return data;
}
const apply = (data: Snapshot, changes: Change[]) =>
  overlay(
    data,
    queueChanges(changes, 'u', 'batch', () => 'm'),
  );
const ref: ComposerReference = { kind: 'brief', id: 'b', token: '$same title', start: 0, end: 11 };
test('send binds actual brief IDs and attachment IDs in one message payload', () => {
  const data = fixture();
  data.briefs.push({ ...data.briefs[0], id: 'duplicate-title' });
  const changes = messagePlan(data, 'c', '$same title inspect', [ref], ['file1'], 'm', now);
  const next = apply(data, changes).chat_messages.find((message) => message.id === 'm')!;
  assert.deepEqual(next.payload.brief_ids, ['b']);
  assert.deepEqual(next.payload.attachment_ids, ['file1']);
  assert.equal(next.payload.delivery, 'queue');
});
test('steer preserves current run state; retry requests queued only from ended run', () => {
  const data = fixture();
  assert.equal(messagePlan(data, 'c', 'now', [], [], 'm', now, true)[0].row.payload.delivery, 'steer');
  assert.equal(messagePlan(data, 'c', 'now', [], [], 'm', now, true).length, 1);
  data.chats[0].state = 'failed';
  const next = apply(data, messagePlan(data, 'c', 'retry', [], [], 'm', now));
  assert.equal(next.chats[0].state, 'queued');
  assert.equal(next.chats[0].stop_requested_at, null);
});
test('send rejects disappeared chat and stale attached brief before writes', () => {
  const data = fixture();
  assert.throws(() => messagePlan(data, 'gone', 'hello', [], [], 'm', now), /gone/);
  data.briefs[0].archived = true;
  assert.throws(() => messagePlan(data, 'c', '$same title', [ref], [], 'm', now), /removed or archived/);
});
test('leading whitespace trimming keeps reference offsets aligned', () => {
  const payload = messagePlan(fixture(), 'c', '  $same title  ', [{ ...ref, start: 2, end: 13 }], [], 'm', now)[0].row
    .payload;
  assert.deepEqual(payload.references, [ref]);
});
test('edits update queued identity without discarding previous attachments', () => {
  const next = apply(fixture(), messagePlan(fixture(), 'c', 'revised', [], ['second'], 'unused', now, false, 'queued'));
  assert.equal(next.chat_messages.length, 1);
  assert.equal(next.chat_messages[0].id, 'queued');
  assert.deepEqual(next.chat_messages[0].payload.attachment_ids, ['file', 'second']);
  assert.equal(next.chat_messages[0].created_at, now);
});
test('queue actions validate current delivery and parent without changing unrelated messages', () => {
  const data = fixture();
  assert.throws(() => queuePlan(data, 'other', 'queued', 'steer'), /gone/);
  const next = apply(data, queuePlan(data, 'c', 'queued', 'cancel'));
  assert.equal(next.chat_messages[0].payload.delivery, 'cancelled');
  assert.equal(queuedMessage(next.chat_messages[0]), false);
  assert.throws(() => queuePlan(next, 'c', 'queued', 'steer'), /changed/);
  assert.throws(() => messagePlan(next, 'c', 'changed', [], [], 'm', now, false, 'queued'), /changed/);
});
test('file-only queued edits retain existing attachment association', () => {
  assert.equal(messagePlan(fixture(), 'c', '', [], [], 'm', now, false, 'queued')[0].row.text, '');
  assert.throws(() => messagePlan(fixture(), 'c', '', [], [], 'm', now), /write a message/);
});
test('stop requests never claim host has stopped and repeated request is a no-op', () => {
  const data = fixture(),
    next = apply(data, stopChatPlan(data, 'c', now));
  assert.equal(next.chats[0].state, 'running');
  assert.equal(next.chats[0].stop_requested_at, now);
  assert.deepEqual(stopChatPlan(next, 'c', now), []);
  data.chats[0].state = 'done';
  assert.throws(() => stopChatPlan(data, 'c', now), /no longer active/);
});
test('chat-only edit requires ended run and unchanged messages', () => {
  const data = fixture();
  const revision = chatMessages(data, 'c')
    .map((message) => JSON.stringify(message))
    .join('\n');
  assert.throws(() => chatOnlyEditPlan(data, 'c', 'queued', revision), /stop the run/);
  data.chats[0].state = 'stopped';
  assert.throws(() => chatOnlyEditPlan(data, 'c', 'queued', 'old revision'), /chat changed/);
  data.chat_messages.push({
    id: 'answer',
    chat_id: 'c',
    role: 'agent',
    text: 'answer',
    payload: {},
    created_at: '2026-10-26T13:00:00Z',
  } satisfies Message);
  const nextRevision = chatMessages(data, 'c')
    .map((message) => JSON.stringify(message))
    .join('\n');
  const changes = chatOnlyEditPlan(data, 'c', 'queued', nextRevision);
  assert.deepEqual(
    changes.map((change) => change.table),
    ['chat_messages', 'chat_messages', 'chats'],
  );
  assert.equal(apply(data, changes).chat_messages.length, 0);
  assert.equal(apply(data, changes).chats[0].state, 'stopped');
  assert.equal(apply(data, changes).chats[0].debrief, null);
});
test('caret token detection preserves trailing text and path separators', () => {
  assert.deepEqual(tokenAt('before $sa after', 10), { kind: '$', query: 'sa', start: 7, end: 10 });
  assert.deepEqual(tokenAt('@src/lib/ses', 12), { kind: '@', query: 'src/lib/ses', start: 0, end: 12 });
  assert.equal(tokenAt('email@example.com', 17), null);
});
test('reference rebasing keeps untouched identities and removes overlapping edits', () => {
  assert.deepEqual(rebaseReferences('$same title', 'hi $same title', [ref]), [{ ...ref, start: 3, end: 14 }]);
  assert.deepEqual(rebaseReferences('$same title', '$same title please', [ref]), [ref]);
  assert.deepEqual(rebaseReferences('$same title', '$other title', [ref]), []);
});
test('legacy text drafts restore without losing words; queued edit identity survives serialization', () => {
  assert.deepEqual(readChatDraft('old words'), { text: 'old words', references: [] });
  const draft = { text: 'changed', references: [ref], editingId: 'queued' };
  assert.deepEqual(readChatDraft(JSON.parse(JSON.stringify(draft))), draft);
});
test('approval validates current command/state; note denies and sends alternate instruction', () => {
  const data = fixture();
  data.approvals = [{ id: 'a', chat_id: 'c', command: 'npm test', state: 'waiting', answered_at: null }];
  assert.throws(() => approvalPlan(data, 'c', 'a', 'old command', '', true, 'note', now), /changed/);
  const changes = approvalPlan(data, 'c', 'a', 'npm test', 'inspect first', true, 'note', now);
  const next = apply(data, changes);
  assert.equal(next.approvals[0].state, 'denied');
  assert.equal(next.chat_messages.at(-1)!.payload.approval_id, 'a');
  assert.throws(() => approvalPlan(next, 'c', 'a', 'npm test', '', true, 'note', now), /changed/);
});
test('approval cannot allow command after stop requested', () => {
  const data = fixture();
  data.chats[0].stop_requested_at = now;
  data.approvals = [{ id: 'a', chat_id: 'c', command: 'npm test', state: 'waiting', answered_at: null }];
  assert.throws(() => approvalPlan(data, 'c', 'a', 'npm test', '', true, 'note', now), /stopping/);
});

test('queue undo refuses to overwrite later host changes', () => {
  const data = fixture(),
    before = data.chat_messages[0];
  const cancelled = apply(data, queuePlan(data, 'c', 'queued', 'cancel'));
  assert.equal(apply(cancelled, restoreQueuePlan(cancelled, before)).chat_messages[0].payload.delivery, 'queue');
  cancelled.chat_messages[0].payload.receipt = 'host-receipt';
  assert.throws(() => restoreQueuePlan(cancelled, before), /changed since removal/);
});
