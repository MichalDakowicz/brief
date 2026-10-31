import { useLayoutEffect, useRef, useState } from 'react';
import type { Message } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { Button } from '../../ui/Button';
import { chatMessages, chatOnlyEditPlan } from './chatPlan';
export function ChatEditDialog({ message, draft }: { message: Message; draft: (message: Message) => void }) {
  const store = useStore(),
    ui = useUI(),
    latest = useRef(store),
    [busy, setBusy] = useState(false),
    saving = useRef(false),
    [revision] = useState(() =>
      chatMessages(store.data, message.chat_id)
        .map((item) => JSON.stringify(item))
        .join('\n'),
    );
  useLayoutEffect(() => {
    latest.current = store;
  }, [store]);
  const edit = async () => {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      const changes = chatOnlyEditPlan(latest.current.data, message.chat_id, message.id, revision);
      const restore = chatMessages(latest.current.data, message.chat_id).filter((item) =>
        changes.some((change) => change.row.id === item.id),
      );
      const chat = latest.current.data.chats.find((chat) => chat.id === message.chat_id)!;
      draft(message);
      await store.transact(changes);
      ui.close();
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('.pane.focused .chat-composer textarea')?.focus(),
      );
      ui.toast(
        'chat rewound · files kept',
        () =>
          void store
            .transact([
              {
                table: 'chats',
                verb: 'update',
                row: {
                  id: chat.id,
                  state: chat.state,
                  step: chat.step,
                  debrief: chat.debrief,
                  debrief_read_at: chat.debrief_read_at,
                  stop_requested_at: chat.stop_requested_at ?? null,
                },
              },
              ...restore.map((row) => ({ table: 'chat_messages' as const, verb: 'upsert' as const, row })),
            ])
            .catch(ui.report),
      );
    } catch (error) {
      ui.report(error);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };
  return (
    <div className="chat-edit-dialog" data-ui-busy={busy ? 'true' : undefined}>
      <p>“{message.text}” goes back into the field. This message and everything after it leave the chat.</p>
      <div className="chat-edit-choice">
        <b>chat only</b>
        <span>Files stay as they are. Sending the edited draft starts a new turn.</span>
      </div>
      <div className="chat-edit-choice unavailable">
        <b>chat and code</b>
        <span>Requires a host checkpoint and file rollback support.</span>
      </div>
      <div className="row">
        <Button disabled={busy} onClick={ui.close}>
          <span data-initial-focus>keep it</span>
        </Button>
        <Button disabled={busy} tone="danger" onClick={() => void edit()}>
          edit chat only
        </Button>
      </div>
    </div>
  );
}
