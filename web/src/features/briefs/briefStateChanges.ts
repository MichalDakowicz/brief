import { linkedChats, type Change, type Snapshot } from '@brief/core';

// An explicit state choice resolves the unread-debrief lane as well as brief.state.
export function acknowledgeBriefDebriefs(data: Snapshot, ids: string[], now: string): Change[] {
  const chats = new Map(
    ids.flatMap((id) => {
      const chat = linkedChats(id, data)[0];
      return chat?.state === 'done' && chat.debrief && !chat.debrief_read_at ? [[chat.id, chat] as const] : [];
    }),
  );
  return [...chats.values()].map((chat) => ({
    table: 'chats',
    verb: 'update',
    row: { id: chat.id, debrief_read_at: now },
  }));
}
