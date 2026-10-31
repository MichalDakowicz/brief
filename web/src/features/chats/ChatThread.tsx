import { useEffect, useRef } from 'react';
import { linkedChats, type Message as ChatMessage } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { Icon } from '../../ui/Icon';
import { ChatComposer } from './ChatComposer';
import { Message } from './Message';
import { ChatWaiting } from './ChatWaiting';
import { ChatHeader } from './ChatHeader';
import { ChatQueue } from './ChatQueue';
import { ChatRecords } from './ChatRecords';
import { ToolSteps } from './ToolSteps';
import { ChatEditDialog } from './ChatEditDialog';
import { MessageAttachments } from './MessageAttachments';
import { useChatSend } from './useChatSend';
import { useChatScroll } from './useChatScroll';
import { chatMessages, queuedMessage, visibleMessage, stopChatPlan } from './chatPlan';
import type { ComposerReference } from './composerReferences';
export function ChatThread({ id }: { id: string }) {
  const store = useStore(),
    ui = useUI(),
    chat = store.data.chats.find((chat) => chat.id === id),
    composer = useChatSend(id),
    root = useRef<HTMLDivElement>(null),
    esc = useRef(0),
    messages = chatMessages(store.data, id),
    queue = messages.filter(queuedMessage),
    visible = messages.filter(visibleMessage),
    { stream, follow, jump, onScroll } = useChatScroll(visible.map((message) => message.id + message.text).join('\n'));
  const stop = () => {
    try {
      void store
        .transact(stopChatPlan(store.data, id, new Date().toISOString()))
        .then(() => ui.toast('stop requested · waiting for host'))
        .catch(ui.report);
    } catch (error) {
      ui.report(error);
    }
  };
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (
        event.key !== 'Escape' ||
        event.defaultPrevented ||
        !root.current?.closest('.pane.focused') ||
        document.querySelector('[aria-modal="true"],[role="menu"]') ||
        (event.target instanceof HTMLElement && event.target.closest('input,textarea,[contenteditable]')) ||
        !chat ||
        chat.stop_requested_at ||
        !['running', 'queued', 'needs_you'].includes(chat.state)
      )
        return;
      if (Date.now() - esc.current < 1800) stop();
      else ui.toast('esc again to request stop');
      esc.current = Date.now();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  if (!chat)
    return (
      <div className="empty-state">
        <h2>chat not here</h2>
        <p>it may have been removed on another device</p>
      </div>
    );
  const pc = store.data.pcs.find((pc) => pc.id === chat.pc_id);
  const editQueued = (message: ChatMessage) => {
    if (composer.busy) return;
    if (composer.draft.text || composer.files.length || composer.draft.retainedAttachments?.length) {
      ui.toast('send or clear this draft before editing a queued message');
      return;
    }
    composer.setEditing(message.id);
    composer.onText(
      message.text,
      Array.isArray(message.payload.references) ? (message.payload.references as ComposerReference[]) : [],
    );
    requestAnimationFrame(() => root.current?.querySelector<HTMLTextAreaElement>('.chat-composer textarea')?.focus());
  };
  const edit = (message: ChatMessage) => {
    if (composer.draft.text || composer.files.length || composer.draft.retainedAttachments?.length) {
      ui.toast('send or clear this draft before editing chat history');
      return;
    }
    ui.dialog({
      title: 'edit from here?',
      body: <ChatEditDialog message={message} draft={composer.useAsDraft} />,
    });
  };
  const waitingIds = store.data.briefs
    .filter((brief) => linkedChats(brief.id, store.data).some((chat) => chat.id === id))
    .map((brief) => brief.id);
  const waitingKey = [
    ...store.data.approvals
      .filter((approval) => approval.chat_id === id && approval.state === 'waiting')
      .map((approval) => approval.id),
    ...store.data.questions
      .filter((question) => waitingIds.includes(question.brief_id) && !question.answered_at && !question.dismissed_at)
      .map((question) => question.id),
  ].join(',');
  const content = [];
  for (let index = 0; index < visible.length; index++) {
    const message = visible[index];
    if (message.role === 'tool') {
      const tools = [message];
      while (visible[index + 1]?.role === 'tool') tools.push(visible[++index]);
      content.push(<ToolSteps key={message.id} messages={tools} />);
    } else
      content.push(
        <Message
          key={message.id}
          message={message}
          agent={chat.agent}
          onEdit={edit}
          quote={(text) => {
            const quoted =
              text
                .split('\n')
                .map((line) => '> ' + line)
                .join('\n') + '\n\n';
            composer.onText(composer.draft.text + (composer.draft.text ? '\n\n' : '') + quoted);
            requestAnimationFrame(() =>
              root.current?.querySelector<HTMLTextAreaElement>('.chat-composer textarea')?.focus(),
            );
          }}
        />,
      );
  }
  return (
    <div className="chat-thread" ref={root}>
      <ChatHeader
        chat={chat}
        messages={visible}
        stop={stop}
        draft={!!composer.draft.text || !!composer.files.length || !!composer.draft.retainedAttachments?.length}
      />
      <div
        className="chat-stream"
        ref={stream}
        role="log"
        aria-label="chat messages"
        aria-live="polite"
        onScroll={onScroll}
      >
        <div className="chat-log-content">
          {content}
          <ChatRecords id={id} />
          {!messages.length && <p className="system-message mono muted">no messages yet · write the first one below</p>}
          {chat.stop_requested_at ? (
            <p className="system-message mono muted">stop requested · waiting for host acknowledgment</p>
          ) : chat.state === 'running' && chat.step ? (
            <div className="stream-status mono live">
              <Icon name="spinner" size={14} className="spin" />
              {chat.agent} · {chat.step}
            </div>
          ) : null}
          {chat.state === 'queued' && (
            <p className="system-message mono muted">queued on {pc?.name ?? 'the pc'} · waiting for the desktop host</p>
          )}
          {chat.state === 'stopped' && <p className="system-message mono muted">stopped · files stay as they are</p>}
          {chat.state === 'failed' && (
            <p className="system-message mono rose">
              run failed · review output above; a new message requests another turn
            </p>
          )}
          {chat.debrief && (
            <section className="debrief">
              <h2 className="section-label">debrief · {chat.agent}</h2>
              <p>{chat.debrief}</p>
            </section>
          )}
        </div>
      </div>
      {!follow && (
        <button className="chat-jump" onClick={jump}>
          latest <Icon name="down" size={13} />
        </button>
      )}
      <div className="thread-bottom">
        {!!composer.draft.retainedAttachments?.length && (
          <MessageAttachments
            message={{
              id: 'draft',
              chat_id: id,
              role: 'user',
              text: '',
              payload: { attachment_ids: composer.draft.retainedAttachments },
              created_at: '',
            }}
          />
        )}
        {!!composer.draft.retainedAttachments?.length && (
          <button className="retained-clear text-button mono muted" onClick={composer.clearRetainedFiles}>
            remove files from this draft
          </button>
        )}
        <ChatWaiting key={waitingKey} chat={chat} />
        <ChatQueue messages={queue.filter((message) => message.id !== composer.editing)} edit={editQueued} />
        {composer.editing && (
          <div className="queue-editing">
            editing queued message{' '}
            <button
              onClick={() => {
                composer.setEditing(undefined);
                composer.onText('');
              }}
            >
              cancel edit
            </button>
          </div>
        )}
        <ChatComposer
          text={composer.draft.text}
          onText={composer.onText}
          references={composer.draft.references}
          send={(steer) => {
            void composer.send(steer).then((sent) => {
              if (sent) {
                jump();
                requestAnimationFrame(() =>
                  root.current?.querySelector<HTMLTextAreaElement>('.chat-composer textarea')?.focus(),
                );
              }
            });
          }}
          busy={composer.busy || !composer.filesReady}
          allowEmpty={composer.files.length > 0 || !!composer.draft.retainedAttachments?.length || !!composer.editing}
          projectId={chat.project_id}
          pcId={chat.pc_id}
          running={['running', 'needs_you'].includes(chat.state)}
          access={chat.access}
          onAccess={(access) => void store.mutate('chats', 'update', { id, access }).catch(ui.report)}
          agent={chat.agent}
          model={chat.model ?? ''}
          onModel={(model) => void store.mutate('chats', 'update', { id, model }).catch(ui.report)}
          effort={chat.effort ?? 'high'}
          onEffort={(effort) => void store.mutate('chats', 'update', { id, effort }).catch(ui.report)}
          files={composer.files}
          removeFile={(file) => composer.setFiles((files) => files.filter((item) => item !== file))}
          attach={(incoming) => composer.setFiles((files) => [...files, ...incoming])}
          editLastQueued={() => {
            if (queue.length) editQueued(queue[queue.length - 1]);
          }}
        />
      </div>
    </div>
  );
}
