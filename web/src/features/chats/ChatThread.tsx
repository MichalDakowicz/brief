import { useEffect, useRef, useState } from 'react';
import { type Message as ChatMessage } from '@brief/core';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { useUI } from '../../ui/UI';
import { useDraft } from '../../lib/useDraft';
import { useDraftFiles } from '../capture/useDraftFiles';
import { IconButton } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { ChatComposer } from './ChatComposer';
import { Message } from './Message';
import { ChatWaiting } from './ChatWaiting';
import { NameDialog } from '../projects/NameDialog';
export function ChatThread({ id }: { id: string }) {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    chat = store.data.chats.find((c) => c.id === id),
    [text, setText] = useDraft('brief-web:' + store.userId + ':chat:' + id, ''),
    [busy, setBusy] = useState(false),
    [files, setFiles] = useDraftFiles('brief-web:' + store.userId + ':chat-files:' + id),
    [follow, setFollow] = useState(true),
    bottom = useRef<HTMLDivElement>(null),
    esc = useRef(0);
  const messages = store.data.chat_messages
    .filter((m) => m.chat_id === id)
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  const approvals = store.data.approvals.filter((a) => a.chat_id === id && a.state === 'waiting');
  const lastMessage = messages.at(-1)?.text;
  useEffect(() => {
    if (follow) bottom.current?.scrollIntoView({ block: 'end' });
  }, [messages.length, lastMessage, follow]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.key === 'Escape' &&
        !e.defaultPrevented &&
        document.activeElement?.closest('.pane.focused') &&
        !(e.target instanceof HTMLElement && e.target.closest('input,textarea,[contenteditable]')) &&
        chat?.state === 'running' &&
        !approvals.length
      ) {
        if (Date.now() - esc.current < 1800)
          void store.mutate('chats', 'update', { id, state: 'stopped' }).catch(ui.report);
        else ui.toast('esc again to stop this run');
        esc.current = Date.now();
      }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });
  if (!chat)
    return (
      <div className="empty-state">
        <p>chat not here</p>
      </div>
    );
  const project = store.data.projects.find((p) => p.id === chat.project_id),
    pc = store.data.pcs.find((p) => p.id === chat.pc_id);
  const send = async (steer = false) => {
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      const messageId = crypto.randomUUID();
      await store.mutate('chat_messages', 'upsert', {
        id: messageId,
        chat_id: id,
        role: 'user',
        text: text.trim(),
        payload: {
          delivery: chat.state === 'running' ? (steer ? 'steer' : 'queue') : 'send',
        },
        created_at: new Date().toISOString(),
      });
      for (const f of files) await store.upload(f, { chat_id: id });
      setText('');
      setFiles([]);
      if (['done', 'stopped', 'failed'].includes(chat.state))
        await store.mutate('chats', 'update', { id, state: 'queued' });
      setFollow(true);
    } catch (e) {
      ui.report(e);
    } finally {
      setBusy(false);
    }
  };
  const edit = async (message: ChatMessage) => {
    if (
      await ui.confirm(
        'edit from here?',
        'this starts a new turn from your words. the original chat stays saved.',
        'edit',
      )
    )
      setText(message.text);
  };
  return (
    <div className="chat-thread">
      <header className="chat-header">
        <div>
          <h1>{chat.title}</h1>
          <p className="mono muted">
            {project?.name ?? chat.folder_path} · {chat.agent} · {pc?.name ?? 'no pc'} · {chat.state.replace('_', ' ')}
          </p>
        </div>
        <div className="row">
          <IconButton
            name="split"
            label="brief beside"
            onClick={() => {
              const ids = store.data.chat_briefs.filter((r) => r.chat_id === id).map((r) => String(r.brief_id));
              const msg = messages.find((m) => Array.isArray(m.payload.brief_ids));
              const briefId = ids[0] ?? (msg?.payload.brief_ids as string[] | undefined)?.[0];
              if (briefId)
                nav.open('/brief/' + briefId, store.data.briefs.find((b) => b.id === briefId)?.text, { beside: true });
              else ui.toast('no brief attached');
            }}
          />
          {['running', 'queued'].includes(chat.state) && (
            <IconButton
              name="stop"
              label="stop, esc twice"
              onClick={() => void store.mutate('chats', 'update', { id, state: 'stopped' }).catch(ui.report)}
            />
          )}
          <IconButton
            name="more"
            label="chat options"
            onClick={() =>
              ui.menu(chat.title, [
                {
                  label: 'copy chat as markdown',
                  icon: 'copy',
                  action: async () => {
                    await navigator.clipboard.writeText(
                      messages
                        .map((m) => '## ' + (m.role === 'user' ? 'you' : chat.agent) + '\n\n' + m.text)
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
                          save={(title) => store.mutate('chats', 'update', { id, title })}
                        />
                      ),
                    }),
                },
              ])
            }
          />
        </div>
      </header>
      <div
        className="chat-stream"
        role="log"
        aria-label="chat messages"
        aria-live="polite"
        onScroll={(e) =>
          setFollow(e.currentTarget.scrollHeight - e.currentTarget.scrollTop - e.currentTarget.clientHeight < 100)
        }
      >
        {messages.map((m) => (
          <Message key={m.id} message={m} agent={chat.agent} onEdit={(m) => void edit(m).catch(ui.report)} />
        ))}
        {chat.state === 'queued' && (
          <p className="system-message mono muted">queued on {pc?.name ?? 'the pc'} · waiting for the desktop host</p>
        )}
        {chat.state === 'running' && chat.step && (
          <div className="stream-status mono live">
            <Icon name="spinner" size={16} className="spin" />
            {chat.agent} {chat.step}
          </div>
        )}
        {chat.state === 'stopped' && <p className="system-message mono muted">stopped · your work stays here</p>}
        {chat.debrief && (
          <section className="debrief">
            <h2 className="section-label">debrief · {chat.agent}</h2>
            <p>{chat.debrief}</p>
          </section>
        )}
        <div ref={bottom} />
      </div>
      <div className="thread-bottom">
        <ChatWaiting
          key={
            approvals.map((a) => a.id).join(',') +
            store.data.questions
              .filter((q) => !q.answered_at && !q.dismissed_at)
              .map((q) => q.id)
              .join(',')
          }
          chat={chat}
        />
        {files.length > 0 && (
          <div className="chips">
            {files.map((f, i) => (
              <button className="chip" key={i} onClick={() => setFiles(files.filter((_, n) => n !== i))}>
                {f.name} ×
              </button>
            ))}
          </div>
        )}
        <ChatComposer
          text={text}
          onText={setText}
          send={(steer) => void send(steer)}
          busy={busy}
          running={chat.state === 'running'}
          access={chat.access}
          onAccess={(access) => void store.mutate('chats', 'update', { id, access }).catch(ui.report)}
          agent={chat.agent}
          model={chat.model ?? ''}
          onModel={(model) => void store.mutate('chats', 'update', { id, model }).catch(ui.report)}
          effort={chat.effort ?? 'high'}
          onEffort={(effort) => void store.mutate('chats', 'update', { id, effort }).catch(ui.report)}
          attach={(incoming) => setFiles([...files, ...incoming])}
        />
      </div>
    </div>
  );
}
