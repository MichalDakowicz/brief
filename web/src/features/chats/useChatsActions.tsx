import { useLayoutEffect, useRef } from 'react';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { useUI } from '../../ui/UI';
import { NameDialog } from '../projects/NameDialog';
import { activeChat, archivedChatIds, archiveChatPlan } from './chatsIndex';
import { stopChatPlan } from './chatPlan';
import type { Chat } from '@brief/core';
export function useChatsActions() {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI();
  const latest = useRef(store);
  useLayoutEffect(() => {
    latest.current = store;
  });
  const open = (chat: Chat, beside = false, newTab = false) =>
    nav.open('/chats/' + chat.id, chat.title, { beside, newTab });
  const stop = async (ids: string[]) => {
    if (
      !(await ui.confirm(
        'request stop for ' + ids.length + (ids.length === 1 ? ' run?' : ' runs?'),
        'Each chat and its work stay saved. The PC must acknowledge each stop.',
        'request stop',
      ))
    )
      return;
    const now = new Date().toISOString();
    const currentStore = latest.current;
    await currentStore.transact(
      ids.flatMap((id) => {
        const chat = currentStore.data.chats.find((chat) => chat.id === id);
        return chat && activeChat(chat) ? stopChatPlan(currentStore.data, id, now) : [];
      }),
    );
    ui.toast('stop requested · waiting for host');
  };
  const archive = async (chat: Chat, archived: boolean) => {
    const write = async (value: boolean) => {
      const currentStore = latest.current;
      await currentStore.transact(archiveChatPlan(currentStore.data, currentStore.userId, chat.id, value));
    };
    await write(archived);
    ui.toast(archived ? 'chat archived' : 'chat restored', () => void write(!archived).catch(ui.report));
  };
  const menu = (chat: Chat, point?: { x: number; y: number }) => {
    const archived = archivedChatIds(store.data).includes(chat.id);
    ui.menu(
      chat.title,
      [
        { label: 'open', icon: 'chats', action: () => open(chat) },
        { label: 'open beside', icon: 'split', action: () => open(chat, true) },
        {
          label: 'rename',
          icon: 'edit',
          action: () =>
            ui.dialog({
              title: 'rename chat',
              body: (
                <NameDialog
                  initial={chat.title}
                  save={async (title) => {
                    if (!latest.current.data.chats.some((row) => row.id === chat.id))
                      throw new Error('this chat is gone');
                    await latest.current.mutate('chats', 'update', { id: chat.id, title });
                  }}
                />
              ),
            }),
        },
        {
          label: 'copy a link',
          icon: 'copy',
          action: async () => {
            await navigator.clipboard.writeText(location.origin + '/chats/' + encodeURIComponent(chat.id));
            ui.toast('copied');
          },
        },
        {
          label: 'request stop',
          icon: 'stop',
          disabled: !activeChat(chat) || !!chat.stop_requested_at,
          detail: chat.stop_requested_at ? 'waiting for host' : undefined,
          action: () => stop([chat.id]),
        },
        {
          label: archived ? 'restore from archive' : 'archive',
          disabled: activeChat(chat),
          detail: activeChat(chat) ? 'stop the run first' : undefined,
          separatorBefore: true,
          action: () => archive(chat, !archived),
        },
        { label: 'worktree actions', disabled: true, detail: 'host Git integration required' },
        { label: 'delete permanently', danger: true, disabled: true, detail: 'server cleanup required' },
      ],
      point,
    );
  };
  return { open, stop, menu };
}
