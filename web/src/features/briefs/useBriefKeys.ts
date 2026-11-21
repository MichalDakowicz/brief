import { useEffect, type RefObject } from 'react';
import type { Brief } from '@brief/core';
import { useBriefActions } from './useBriefActions';
import { readLocal } from '../../lib/storage';
import { linkedChats } from '@brief/core';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
export function useBriefKeys(
  brief: Brief | undefined,
  root: RefObject<HTMLElement | null>,
  edit: () => void,
  picture: () => void,
) {
  const actions = useBriefActions(),
    store = useStore(),
    nav = useNavigation();
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (
        !brief ||
        e.defaultPrevented ||
        !root.current?.closest('.pane.focused') ||
        document.querySelector('[aria-modal="true"],[role="menu"]') ||
        (e.target instanceof HTMLElement && e.target.closest('a,input,textarea,select,[contenteditable="true"]'))
      )
        return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const chat = linkedChats(brief.id, store.data)[0];
        if (chat) {
          e.preventDefault();
          nav.open('/chats/' + chat.id, chat.title, { beside: true });
        }
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (readLocal<Record<string, unknown>>('brief-web:preferences', {}).bareKeys === false) return;
      const shortcuts: Record<string, () => void> = {
        e: edit,
        s: () => actions.setState([brief]),
        r: () => actions.send([brief]),
        c: () => void actions.copyPrompt([brief]),
        p: picture,
        l: () => {
          const node = root.current?.querySelector<HTMLElement>('[data-line-start],.line-field textarea');
          if (node instanceof HTMLButtonElement) node.click();
          else node?.focus();
        },
        m: () => actions.menu([brief]),
        Delete: () => void actions.drop([brief]),
        a: () => actions.answer(brief),
      };
      const action = shortcuts[e.key];
      if (action) {
        e.preventDefault();
        action();
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [brief, root, edit, picture, actions, store.data, nav]);
}
