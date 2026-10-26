import { useRef, useState } from 'react';
import type { PC } from '@brief/core';
import { isOnline } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useNavigation } from '../../navigation/Navigation';
import { Button } from '../../ui/Button';
export type HostCommand = { name: string; project_id?: string; command: string };
export function CommandDialog({ pc, command }: { pc: PC; command: HostCommand }) {
  const store = useStore(),
    ui = useUI(),
    nav = useNavigation(),
    sending = useRef(false),
    [busy, setBusy] = useState(false),
    project = store.data.projects.find((p) => p.id === command.project_id),
    settings = store.data.user_settings[0];
  const run = async () => {
    if (sending.current || !project?.repo_path) return;
    sending.current = true;
    setBusy(true);
    try {
      const id = crypto.randomUUID(),
        now = new Date().toISOString();
      await store.transact([
        {
          table: 'chats',
          verb: 'upsert',
          row: {
            id,
            pc_id: pc.id,
            project_id: project.id,
            folder_path: project.repo_path,
            title: '$' + command.name,
            agent: settings?.default_agent ?? 'claude',
            access: 'ask',
            state: 'queued',
            created_at: now,
            updated_at: now,
          },
        },
        {
          table: 'chat_messages',
          verb: 'upsert',
          row: {
            id: crypto.randomUUID(),
            chat_id: id,
            role: 'user',
            text: command.command,
            payload: { command: command.name, delivery: 'send' },
            created_at: now,
          },
        },
      ]);
      ui.close();
      nav.open('/chats/' + id, '$' + command.name);
      ui.toast(isOnline(pc) ? 'request queued on ' + pc.name : 'saved · waits for ' + pc.name);
    } catch (error) {
      ui.report(error);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };
  return (
    <div className="command-review">
      <p className="secondary">
        {pc.name} · {isOnline(pc) ? 'online' : 'offline'}
      </p>
      <p className="mono muted">
        {project?.name ?? 'project unavailable'} · {project?.repo_path ?? 'set a repo path first'}
      </p>
      <pre>{command.command}</pre>
      <p className="mono muted">queued requests wait for the pc and its permission checks</p>
      <div className="dialog-actions">
        <Button onClick={ui.close}>cancel</Button>
        <Button tone="live" disabled={busy || !project?.repo_path} onClick={() => void run()}>
          queue command
        </Button>
      </div>
    </div>
  );
}
