import type { Change, Snapshot } from '@brief/core';
import { currentChat } from './chatPlan.ts';
export function approvalPlan(
  data: Snapshot,
  chatId: string,
  id: string,
  command: string,
  note: string,
  allow: boolean,
  messageId: string,
  now: string,
): Change[] {
  const chat = currentChat(data, chatId),
    approval = data.approvals.find((approval) => approval.id === id && approval.chat_id === chatId);
  if (!approval || approval.state !== 'waiting' || approval.command !== command)
    throw new Error('approval changed · review the command again');
  if (chat.stop_requested_at || ['stopped', 'done', 'failed'].includes(chat.state))
    throw new Error('this run is stopping or no longer active');
  const words = note.trim();
  return [
    {
      table: 'approvals',
      verb: 'update',
      row: { id, state: allow && !words ? 'allowed' : 'denied', answered_at: now },
    },
    ...(words
      ? [
          {
            table: 'chat_messages' as const,
            verb: 'upsert' as const,
            row: {
              id: messageId,
              chat_id: chatId,
              role: 'user',
              text: words,
              payload: { approval_id: id, delivery: 'send' },
              created_at: now,
            },
          },
        ]
      : []),
  ];
}
