import type { Message as ChatMessage } from '@brief/core';
import { useUI } from '../../ui/UI';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
import { MessageAttachments } from './MessageAttachments';
import { ChatCode } from './ChatCode';
import { ChatInline } from './ChatInline';
export function Message({
  message,
  agent,
  onEdit,
  quote,
}: {
  message: ChatMessage;
  agent: string;
  onEdit?: (message: ChatMessage) => void;
  quote?: (text: string) => void;
}) {
  const ui = useUI(),
    parts = message.text.split(/(```[\s\S]*?```)/g);
  const copy = async () => {
    await navigator.clipboard.writeText(message.text);
    ui.toast('copied');
  };
  const menu = (point?: { x: number; y: number }) =>
    ui.menu(
      message.role === 'user' ? 'you' : agent,
      [
        { label: 'copy as markdown', icon: 'copy', action: copy },
        ...(message.role === 'user' && onEdit
          ? [{ label: 'edit from here', icon: 'edit', action: () => onEdit(message) }]
          : []),
        ...(message.role === 'agent' && quote ? [{ label: 'quote it', action: () => quote(message.text) }] : []),
      ],
      point,
    );
  if (message.role === 'system') return <p className="system-message mono muted">{message.text}</p>;
  return (
    <article
      className={'message ' + message.role}
      tabIndex={0}
      aria-label={message.role === 'user' ? 'your message' : 'message from ' + agent}
      onContextMenu={(event) => {
        if ((event.target as HTMLElement).closest('input,textarea,[contenteditable]')) return;
        event.preventDefault();
        menu({ x: event.clientX, y: event.clientY });
      }}
      onKeyDown={(event) => {
        if (
          event.target === event.currentTarget &&
          (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))
        ) {
          event.preventDefault();
          menu();
        }
      }}
    >
      <div className="message-body">
        <MessageAttachments message={message} />
        {parts.map((part, index) =>
          part.startsWith('```') ? (
            <ChatCode key={index} fenced={part} />
          ) : part ? (
            <p key={index}>
              <ChatInline text={part} />
            </p>
          ) : null,
        )}
      </div>
      <div className="message-actions">
        <button aria-label="copy message" onClick={() => void copy().catch(ui.report)}>
          <PrototypeIcon source="chat" name="copyi" size={14} />
          {message.role === 'user' ? 'copy' : 'copy as markdown'}
        </button>
        {message.role === 'user' && onEdit && (
          <button aria-label="edit from here" onClick={() => onEdit(message)}>
            <PrototypeIcon source="chat" name="pencil" size={14} />
            edit from here
          </button>
        )}
        {message.role === 'agent' && quote && (
          <button onClick={() => quote(message.text)}>
            <PrototypeIcon source="chat" name="reply" size={14} />
            quote it
          </button>
        )}
        <button aria-label="more message actions" onClick={() => menu()}>
          <PrototypeIcon source="chat" name="more" size={14} />
        </button>
      </div>
      {!!message.payload.checkpoint_id && (
        <div className="checkpoint">
          checkpoint · {String(message.payload.checkpoint_id)}
          <button disabled title="Requires host checkpoint rollback support">
            restore files
          </button>
        </div>
      )}
    </article>
  );
}
