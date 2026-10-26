import type { Snapshot } from '@brief/core';
import { designFixture } from './fixture';
export function chatFixture(): Snapshot {
  const data = designFixture(),
    now = new Date().toISOString();
  data.chat_messages.splice(
    1,
    0,
    {
      id: 'chat-tool-read',
      chat_id: 'chat-1',
      role: 'tool',
      text: 'Read src/routes/auth.ts\nThe callback checks the session twice.',
      payload: { title: 'read src/routes/auth.ts', path: 'src/routes/auth.ts' },
      created_at: new Date(Date.now() - 1000).toISOString(),
    },
    {
      id: 'chat-tool-test',
      chat_id: 'chat-1',
      role: 'tool',
      text: 'FAIL auth callback\nExpected one refresh; received two.',
      payload: { title: 'ran auth tests', exit_code: 1 },
      created_at: new Date(Date.now() - 500).toISOString(),
    },
  );
  data.chat_messages[0].created_at = new Date(Date.now() - 2000).toISOString();
  data.chat_messages[0].payload = { brief_ids: ['brief-0'] };
  data.chat_messages.push({
    id: 'chat-queued',
    chat_id: 'chat-1',
    role: 'user',
    text: 'also check the fallback route',
    payload: { delivery: 'queue' },
    created_at: now,
  });
  data.chats.push(
    { ...data.chats[0], id: 'chat-waiting', title: 'review auth decisions', state: 'needs_you', step: null },
    { ...data.chats[1], id: 'chat-failed', title: 'offline test report', state: 'failed', debrief: null },
    { ...data.chats[1], id: 'chat-empty', title: 'empty chat', debrief: null },
  );
  data.chat_briefs.push({ chat_id: 'chat-waiting', brief_id: 'brief-3' });
  data.approvals.push({
    id: 'chat-approval',
    chat_id: 'chat-waiting',
    command: 'npm test -- auth',
    state: 'waiting',
    answered_at: null,
  });
  data.chat_messages.push(
    {
      id: 'chat-done-user',
      chat_id: 'chat-2',
      role: 'user',
      text: 'keep the selected kind in the share sheet',
      payload: {},
      created_at: new Date(Date.now() - 2000).toISOString(),
    },
    {
      id: 'chat-done-agent',
      chat_id: 'chat-2',
      role: 'agent',
      text: 'The selected kind now stays when reopening the share sheet. Added a regression test.',
      payload: { checkpoint_id: 'turn-2' },
      created_at: now,
    },
  );
  return data;
}
