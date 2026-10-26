import type { Chat, Message } from '@brief/core';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { useUI } from '../../ui/UI';
import { IconButton } from '../../ui/Button';
import { NameDialog } from '../projects/NameDialog';
import { SentFile } from './MessageAttachments';
export function ChatHeader({
  chat,
  messages,
  stop,
  draft,
}: {
  chat: Chat;
  messages: Message[];
  stop: () => void;
  draft: boolean;
}) {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    project = store.data.projects.find((project) => project.id === chat.project_id),
    pc = store.data.pcs.find((pc) => pc.id === chat.pc_id);
  const files = store.data.attachments.filter((file) => file.chat_id === chat.id);
  return (
    <header className="chat-header">
      <div>
        <h1>
          {chat.title}
          {draft && <i className="chat-draft-dot" aria-label="draft saved" />}
        </h1>
        <p className="mono muted">
          {project?.name ?? chat.folder_path} · {chat.agent} · {pc?.name ?? 'no pc'} ·{' '}
          <em>{chat.stop_requested_at ? 'stop requested' : chat.state.replace('_', ' ')}</em>
        </p>
      </div>
      <div className="row">
        <IconButton
          name="split"
          label="brief beside"
          onClick={() => {
            const relation = store.data.chat_briefs.find((row) => row.chat_id === chat.id);
            const message = messages.find(
              (message) => Array.isArray(message.payload.brief_ids) && message.payload.brief_ids.length,
            );
            const id = relation?.brief_id ?? (message?.payload.brief_ids as string[] | undefined)?.[0];
            const brief = store.data.briefs.find((brief) => brief.id === id);
            if (brief) nav.open('/brief/' + brief.id, brief.text, { beside: true });
            else ui.toast('no brief attached');
          }}
        />
        {['running', 'queued', 'needs_you'].includes(chat.state) && (
          <IconButton name="stop" label="stop, esc twice" disabled={!!chat.stop_requested_at} onClick={stop} />
        )}
        <IconButton
          name="more"
          label="chat options"
          onClick={() =>
            ui.menu(chat.title, [
              {
                label: 'chat files',
                icon: 'attach',
                disabled: !files.length,
                detail: files.length ? String(files.length) : 'no files',
                action: () =>
                  ui.dialog({
                    title: 'chat files',
                    body: (
                      <div className="sent-attachments">
                        {files.map((file) => (
                          <SentFile key={file.id} file={file} />
                        ))}
                      </div>
                    ),
                  }),
              },
              {
                label: 'copy chat as markdown',
                icon: 'copy',
                action: async () => {
                  await navigator.clipboard.writeText(
                    messages
                      .map(
                        (message) =>
                          '## ' +
                          (message.role === 'user' ? 'you' : message.role === 'tool' ? 'tool' : chat.agent) +
                          '\n\n' +
                          message.text,
                      )
                      .join('\n\n'),
                  );
                  ui.toast('copied');
                },
              },
              {
                label: 'rename',
                icon: 'edit',
                action: () =>
                  ui.dialog({
                    title: 'rename chat',
                    body: (
                      <NameDialog
                        initial={chat.title}
                        save={(title) => store.mutate('chats', 'update', { id: chat.id, title })}
                      />
                    ),
                  }),
              },
            ])
          }
        />
      </div>
    </header>
  );
}
