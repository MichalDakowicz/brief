import test from 'node:test';
import assert from 'node:assert/strict';
import { emptySnapshot, type Chat } from '@brief/core';
import { archivedChatIds, chatGroup, selectChats, chatSummary } from '../src/features/chats/chatsIndex.ts';
const chat = (id: string, state: Chat['state'] = 'done', updated_at = '2026-10-26T10:00:00Z'): Chat => ({
  id,
  title: id,
  pc_id: null,
  project_id: null,
  folder_path: '/repo',
  agent: 'claude',
  access: 'edit',
  model: null,
  effort: null,
  state,
  step: null,
  debrief: null,
  debrief_read_at: null,
  updated_at,
  created_at: updated_at,
});
test('queued chats belong with running chats and needs-you stays separate', () => {
  assert.equal(chatGroup(chat('q', 'queued')), 'on it');
  assert.equal(chatGroup(chat('r', 'running')), 'on it');
  assert.equal(chatGroup(chat('n', 'needs_you')), 'needs you');
  assert.equal(chatGroup(chat('f', 'failed')), 'lately');
});
test('message search uses real visible records, excerpts and exact message totals', () => {
  const data = emptySnapshot();
  data.chats = [chat('a'), chat('b')];
  data.chat_messages = [
    { id: 'm', chat_id: 'a', role: 'tool', text: 'actual CALLBACK failure', payload: {}, created_at: '' },
    { id: 'n', chat_id: 'a', role: 'agent', text: 'callback fixed', payload: {}, created_at: '' },
    { id: 'q', chat_id: 'b', role: 'user', text: 'callback draft', payload: { delivery: 'queue' }, created_at: '' },
    {
      id: 'c',
      chat_id: 'b',
      role: 'user',
      text: 'callback cancelled',
      payload: { delivery: 'cancelled' },
      created_at: '',
    },
  ];
  const rows = selectChats(data, '  callback  ', '', '', false);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].chat.id, 'a');
  assert.equal(rows[0].matches, 2);
  assert.match(rows[0].summary, /actual CALLBACK failure/);
  assert.equal(selectChats(data, 'nonexistent', '', '', false).length, 0);
});
test('scope intersections apply to message hits and stable recent ordering', () => {
  const data = emptySnapshot();
  data.chats = [
    chat('z'),
    { ...chat('a'), project_id: 'p' },
    { ...chat('new', 'done', '2026-10-26T11:00:00Z'), project_id: 'p', agent: 'codex' },
  ];
  assert.deepEqual(
    selectChats(data, '', '', '', false).map((row) => row.chat.id),
    ['new', 'a', 'z'],
  );
  assert.deepEqual(
    selectChats(data, '', 'p', 'claude', false).map((row) => row.chat.id),
    ['a'],
  );
  assert.equal(selectChats(data, '', 'missing', '', false).length, 0);
});
test('archive membership filters account records and tolerates malformed preferences', () => {
  const data = emptySnapshot();
  data.chats = [chat('a'), chat('b')];
  data.user_settings = [
    { user_id: 'u', preferences: { archivedChatIds: ['a', 4] } } as unknown as (typeof data.user_settings)[number],
  ];
  assert.deepEqual(archivedChatIds(data), ['a']);
  assert.deepEqual(
    selectChats(data, '', '', '', true).map((row) => row.chat.id),
    ['a'],
  );
  assert.deepEqual(
    selectChats(data, '', '', '', false).map((row) => row.chat.id),
    ['b'],
  );
  data.user_settings[0].preferences.archivedChatIds = {};
  assert.deepEqual(archivedChatIds(data), []);
});
test('summary reports pending stop honestly and leaves unread debrief state intact', () => {
  const data = emptySnapshot(),
    running = { ...chat('r', 'running'), stop_requested_at: 'now' };
  assert.match(chatSummary(data, running), /stop requested · waiting for host/);
  assert.match(chatSummary(data, chat('offline', 'queued')), /paused · waiting for pc/);
  const unread = { ...chat('d'), debrief: 'result' };
  assert.match(chatSummary(data, unread), /debrief back/);
  assert.equal(unread.debrief_read_at, null);
});

test('archive creates missing settings with user_id key and preserves all unrelated preferences', async () => {
  const { archiveChatPlan } = await import('../src/features/chats/chatsIndex.ts');
  const data = emptySnapshot();
  data.chats = [chat('a'), chat('active', 'running')];
  const [create] = archiveChatPlan(data, 'u', 'a', true);
  assert.equal(create.key, 'user_id');
  assert.equal(create.verb, 'upsert');
  assert.deepEqual(create.row, { user_id: 'u', preferences: { archivedChatIds: ['a'] } });
  data.user_settings = [
    {
      user_id: 'u',
      preferences: { other: 1, archivedChatIds: ['a', 'peer'] },
    } as unknown as (typeof data.user_settings)[number],
  ];
  const [restore] = archiveChatPlan(data, 'u', 'a', false);
  assert.equal(restore.verb, 'update');
  assert.deepEqual(restore.row.preferences, { other: 1, archivedChatIds: ['peer'] });
  assert.throws(() => archiveChatPlan(data, 'u', 'active', true), /stop/);
  assert.throws(() => archiveChatPlan(data, 'u', 'gone', true), /gone/);
});
