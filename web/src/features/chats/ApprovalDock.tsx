import { useState } from 'react';
import type { Approval, Chat, Change } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useDraft } from '../../lib/useDraft';
import { Button } from '../../ui/Button';
export function ApprovalDock({ approval, chat }: { approval: Approval; chat: Chat }) {
  const store = useStore(),
    ui = useUI(),
    [note, setNote] = useDraft('brief-web:' + store.userId + ':approval-note:' + approval.id, ''),
    [busy, setBusy] = useState(false);
  const decide = async (allow: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      const now = new Date().toISOString(),
        changes: Change[] = [
          {
            table: 'approvals',
            verb: 'update',
            row: { id: approval.id, state: allow && !note.trim() ? 'allowed' : 'denied', answered_at: now },
          },
        ];
      if (note.trim())
        changes.push({
          table: 'chat_messages',
          verb: 'upsert',
          row: {
            id: crypto.randomUUID(),
            chat_id: chat.id,
            role: 'user',
            text: note.trim(),
            payload: { approval_id: approval.id, delivery: 'send' },
            created_at: now,
          },
        });
      await store.transact(changes);
      setNote('');
    } catch (error) {
      ui.report(error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div
      className="approval-dock"
      onKeyDown={(event) => {
        const typing = event.target instanceof HTMLElement && event.target.closest('input,textarea');
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
          event.preventDefault();
          void decide(true);
        }
        if (!typing && event.key === 'd') {
          event.preventDefault();
          void decide(false);
        }
      }}
    >
      <span className="mono amber">{chat.agent} wants to run a command</span>
      <pre>{approval.command}</pre>
      <textarea
        aria-label={'or tell ' + chat.agent + ' what to do instead'}
        placeholder={'or tell ' + chat.agent + ' what to do instead'}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      <div className="row">
        <Button disabled={busy} onClick={() => void decide(false)}>
          deny <kbd>d</kbd>
        </Button>
        <Button tone="live" disabled={busy} onClick={() => void decide(true)}>
          {note.trim() ? 'send note' : 'allow once'} <kbd>ctrl enter</kbd>
        </Button>
        <span className="mono muted">this command only</span>
      </div>
    </div>
  );
}
