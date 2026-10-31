import type { Change, Message, Snapshot } from '@brief/core';
import type { ComposerReference } from './composerReferences.ts';

export const chatMessages = (data: Snapshot, id: string) =>
  data.chat_messages
    .filter((message) => message.chat_id === id)
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
export const queuedMessage = (message: Message) => message.role === 'user' && message.payload.delivery === 'queue';
export const visibleMessage = (message: Message) => !['queue', 'cancelled'].includes(String(message.payload.delivery));
export function currentChat(data: Snapshot, id: string) {
  const chat = data.chats.find((chat) => chat.id === id);
  if (!chat) throw new Error('this chat is gone');
  return chat;
}
export function stopChatPlan(data: Snapshot, id: string, now: string): Change[] {
  const chat = currentChat(data, id);
  if (!['running', 'queued', 'needs_you'].includes(chat.state)) throw new Error('this run is no longer active');
  if (chat.stop_requested_at) return [];
  return [{ table: 'chats', verb: 'update', row: { id, stop_requested_at: now } }];
}
export function messagePlan(
  data: Snapshot,
  chatId: string,
  text: string,
  references: ComposerReference[],
  attachmentIds: string[],
  id: string,
  now: string,
  steer = false,
  editing?: string,
): Change[] {
  const chat = currentChat(data, chatId),
    words = text.trim();
  const previous = editing
    ? data.chat_messages.find((message) => message.id === editing && message.chat_id === chatId)
    : undefined;
  if (editing && (!previous || !queuedMessage(previous))) throw new Error('queued message changed · review it again');
  const files = [
    ...new Set([
      ...(Array.isArray(previous?.payload.attachment_ids) ? previous.payload.attachment_ids : []),
      ...attachmentIds,
    ]),
  ];
  if (!words && !files.length) throw new Error('write a message or attach a file');
  const trimStart = text.length - text.trimStart().length;
  const refs = references
    .filter((ref) => text.slice(ref.start, ref.end) === ref.token)
    .map((ref) => ({ ...ref, start: ref.start - trimStart, end: ref.end - trimStart }));
  const briefIds = [...new Set(refs.filter((ref) => ref.kind === 'brief').map((ref) => ref.id))];
  if (briefIds.some((id) => !data.briefs.some((brief) => brief.id === id && !brief.archived)))
    throw new Error('an attached brief was removed or archived · choose it again');
  if (refs.some((ref) => ref.kind === 'file' && !data.brief_docs.some((doc) => doc.id === ref.id)))
    throw new Error('a saved path was removed · choose it again');
  return [
    {
      table: 'chat_messages',
      verb: editing ? 'update' : 'upsert',
      row: {
        id: editing ?? id,
        chat_id: chatId,
        role: 'user',
        text: words,
        payload: {
          ...previous?.payload,
          delivery: ['running', 'needs_you'].includes(chat.state) ? (steer ? 'steer' : 'queue') : 'send',
          brief_ids: briefIds,
          references: refs,
          attachment_ids: files,
        },
        ...(editing ? {} : { created_at: now }),
      },
    },
    ...(['done', 'stopped', 'failed'].includes(chat.state)
      ? [
          {
            table: 'chats' as const,
            verb: 'update' as const,
            row: { id: chatId, state: 'queued', stop_requested_at: null },
          },
        ]
      : []),
  ];
}
export function queuePlan(data: Snapshot, chatId: string, id: string, action: 'steer' | 'cancel'): Change[] {
  currentChat(data, chatId);
  const message = data.chat_messages.find((message) => message.id === id && message.chat_id === chatId);
  if (!message || !queuedMessage(message)) throw new Error('queued message changed · review it again');
  return [
    {
      table: 'chat_messages',
      verb: 'update',
      row: { id, payload: { ...message.payload, delivery: action === 'steer' ? 'steer' : 'cancelled' } },
    },
  ];
}
export function restoreQueuePlan(data: Snapshot, before: Message): Change[] {
  currentChat(data, before.chat_id);
  const message = data.chat_messages.find((message) => message.id === before.id && message.chat_id === before.chat_id);
  if (!message || JSON.stringify(message.payload) !== JSON.stringify({ ...before.payload, delivery: 'cancelled' }))
    throw new Error('message changed since removal · review the queue');
  return [{ table: 'chat_messages', verb: 'update', row: { id: before.id, payload: before.payload } }];
}
export function chatOnlyEditPlan(data: Snapshot, chatId: string, messageId: string, revision: string): Change[] {
  const chat = currentChat(data, chatId),
    messages = chatMessages(data, chatId);
  if (['running', 'queued', 'needs_you'].includes(chat.state))
    throw new Error('stop the run before editing chat history');
  if (messages.map((message) => JSON.stringify(message)).join('\n') !== revision)
    throw new Error('chat changed · review edit from here again');
  const index = messages.findIndex((message) => message.id === messageId && message.role === 'user');
  if (index < 0) throw new Error('message is gone');
  return [
    ...messages
      .slice(index)
      .map((message): Change => ({ table: 'chat_messages', verb: 'delete', row: { id: message.id } })),
    {
      table: 'chats',
      verb: 'update',
      row: { id: chatId, state: 'stopped', step: null, debrief: null, debrief_read_at: null, stop_requested_at: null },
    },
  ];
}
