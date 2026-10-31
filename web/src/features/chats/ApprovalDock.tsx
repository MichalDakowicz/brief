import { useLayoutEffect, useRef, useState } from 'react';
import type { Approval, Chat } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useDraft } from '../../lib/useDraft';
import { Button } from '../../ui/Button';
import { approvalPlan } from './approvalPlan';
export function ApprovalDock({ approval, chat }: { approval: Approval; chat: Chat }) {
  const store = useStore(),
    ui = useUI(),
    [note, setNote] = useDraft('brief-web:' + store.userId + ':approval-note:' + approval.id, ''),
    [busy, setBusy] = useState(false),
    deciding = useRef(false),
    latest = useRef(store),
    messageId = useRef(crypto.randomUUID());
  useLayoutEffect(() => {
    latest.current = store;
  }, [store]);
  const decide = async (allow: boolean) => {
    if (deciding.current) return;
    deciding.current = true;
    setBusy(true);
    try {
      await store.transact(
        approvalPlan(
          latest.current.data,
          chat.id,
          approval.id,
          approval.command,
          note,
          allow,
          messageId.current,
          new Date().toISOString(),
        ),
      );
      ui.toast('decision saved · waiting for host');
      setNote('');
    } catch (error) {
      ui.report(error);
    } finally {
      deciding.current = false;
      setBusy(false);
    }
  };
  return (
    <div
      className="approval-dock"
      data-ui-busy={busy ? 'true' : undefined}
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
        <Button disabled={busy || !!chat.stop_requested_at} onClick={() => void decide(false)}>
          deny <kbd>d</kbd>
        </Button>
        <Button tone="live" disabled={busy || !!chat.stop_requested_at} onClick={() => void decide(true)}>
          {note.trim() ? 'send note' : 'allow once'} <kbd>ctrl enter</kbd>
        </Button>
        <span className="mono muted">this command only</span>
      </div>
    </div>
  );
}
