import { age, isOnline, type Chat, type Snapshot } from '@brief/core';
export const activeChat = (chat: Chat) => ['running', 'queued', 'needs_you'].includes(chat.state);
export const chatGroup = (chat: Chat) =>
  chat.state === 'needs_you' ? 'needs you' : ['running', 'queued'].includes(chat.state) ? 'on it' : 'lately';
export function archivedChatIds(data: Snapshot): string[] {
  const ids = data.user_settings[0]?.preferences.archivedChatIds;
  return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [];
}
export function chatSummary(data: Snapshot, chat: Chat) {
  const project = data.projects.find((row) => row.id === chat.project_id),
    pc = data.pcs.find((row) => row.id === chat.pc_id);
  const status = chat.stop_requested_at
    ? 'stop requested · waiting for host'
    : activeChat(chat) && (!pc || !isOnline(pc))
      ? 'paused · waiting for ' + (pc?.name ?? 'pc')
      : chat.step || (chat.debrief && !chat.debrief_read_at ? 'debrief back' : chat.state.replace('_', ' '));
  return [project?.name ?? chat.folder_path, chat.agent, status, age(chat.updated_at)].filter(Boolean).join(' · ');
}
export function selectChats(data: Snapshot, query: string, project: string, agent: string, archived: boolean) {
  const hidden = new Set(archivedChatIds(data)),
    q = query.trim().toLowerCase();
  const messages = new Map<string, string[]>();
  if (q)
    for (const message of data.chat_messages) {
      if (['queue', 'cancelled'].includes(String(message.payload.delivery))) continue;
      if (message.text.toLowerCase().includes(q))
        messages.set(message.chat_id, [...(messages.get(message.chat_id) ?? []), message.text]);
    }
  return data.chats
    .filter(
      (chat) =>
        hidden.has(chat.id) === archived &&
        (!project || chat.project_id === project) &&
        (!agent || chat.agent === agent),
    )
    .filter(
      (chat) => !q || (chat.title + ' ' + chatSummary(data, chat)).toLowerCase().includes(q) || messages.has(chat.id),
    )
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at) || a.id.localeCompare(b.id))
    .map((chat) => {
      const match = messages.get(chat.id)?.[0],
        at = match?.toLowerCase().indexOf(q) ?? 0;
      return {
        chat,
        summary: match ? '…' + match.slice(Math.max(0, at - 30), at + q.length + 70) + '…' : chatSummary(data, chat),
        matches: messages.get(chat.id)?.length ?? 0,
      };
    });
}

export function archiveChatPlan(
  data: Snapshot,
  userId: string,
  id: string,
  archived: boolean,
): import('@brief/core').Change[] {
  const chat = data.chats.find((chat) => chat.id === id),
    settings = data.user_settings[0];
  if (!chat) throw new Error('this chat is gone');
  if (archived && activeChat(chat)) throw new Error('wait for the run to stop before archiving');
  const ids = new Set(archivedChatIds(data));
  if (archived) ids.add(id);
  else ids.delete(id);
  return [
    {
      table: 'user_settings',
      verb: settings ? 'update' : 'upsert',
      key: 'user_id',
      row: { user_id: userId, preferences: { ...settings?.preferences, archivedChatIds: [...ids] } },
    },
  ];
}
