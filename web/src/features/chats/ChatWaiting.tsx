import { useEffect, useRef, useState } from 'react';
import { linkedChats, type Chat } from '@brief/core';
import { useStore } from '../../data/Store';
import { Button } from '../../ui/Button';
import { ApprovalDock } from './ApprovalDock';
import { AnswerDialog } from '../briefs/AnswerDialog';
export function ChatWaiting({ chat }: { chat: Chat }) {
  const store = useStore(),
    [hidden, setHidden] = useState(false),
    root = useRef<HTMLDivElement>(null),
    approval = store.data.approvals.find((a) => a.chat_id === chat.id && a.state === 'waiting'),
    brief = store.data.briefs.find(
      (b) =>
        linkedChats(b.id, store.data).some((c) => c.id === chat.id) &&
        store.data.questions.some((q) => q.brief_id === b.id && !q.answered_at && !q.dismissed_at),
    );
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        document.querySelector('[role="dialog"],[role="menu"]') ||
        !root.current?.closest('.pane.focused')
      )
        return;
      const typing = event.target instanceof HTMLElement && event.target.closest('input,textarea,[contenteditable]');
      if (typing && !root.current?.contains(event.target as Node)) return;
      if (!hidden && event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        setHidden(true);
      } else if (hidden && !typing && event.key === 'a') {
        event.preventDefault();
        setHidden(false);
      }
    };
    addEventListener('keydown', key, true);
    return () => removeEventListener('keydown', key, true);
  }, [hidden]);
  useEffect(() => {
    const active = document.activeElement;
    if (
      !hidden &&
      root.current?.closest('.pane.focused') &&
      !(active instanceof HTMLElement && active.closest('input,textarea,[contenteditable]'))
    )
      root.current.querySelector<HTMLElement>('button,input')?.focus();
  }, [hidden]);
  if (!approval && !brief) return null;
  return (
    <div ref={root} className="chat-waiting">
      {hidden ? (
        <Button tone="ghost" onClick={() => setHidden(false)}>
          needs you <kbd>a</kbd>
        </Button>
      ) : (
        <div className="approval-card" role="alert">
          <button className="waiting-later text-button mono muted" onClick={() => setHidden(true)}>
            later <kbd>esc</kbd>
          </button>
          {approval ? (
            <ApprovalDock approval={approval} chat={chat} />
          ) : (
            brief && <AnswerDialog brief={brief} embedded />
          )}
        </div>
      )}
    </div>
  );
}
