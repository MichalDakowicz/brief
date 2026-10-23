import { useState } from 'react';
import type { Message as ChatMessage } from '@brief/core';
import { useUI } from '../../ui/UI';
import { Icon } from '../../ui/Icon';
export function Message({
  message,
  agent,
  onEdit,
}: {
  message: ChatMessage;
  agent: string;
  onEdit?: (message: ChatMessage) => void;
}) {
  const ui = useUI(),
    [open, setOpen] = useState(false),
    parts = message.text.split(/(```[\s\S]*?```)/g);
  const copy = async () => {
    await navigator.clipboard.writeText(message.text);
    ui.toast('copied');
  };
  if (message.role === 'tool')
    return (
      <details className="tool-step" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary>
          <Icon name="next" size={14} />
          {String(message.payload.title ?? message.text.split('\n')[0])}
        </summary>
        <pre>{message.text}</pre>
      </details>
    );
  if (message.role === 'system') return <p className="system-message mono muted">{message.text}</p>;
  return (
    <article
      className={'message ' + message.role}
      onContextMenu={(e) => {
        e.preventDefault();
        ui.menu(
          message.role === 'user' ? 'you' : agent,
          [
            { label: 'copy as markdown', icon: 'copy', action: copy },
            ...(message.role === 'user' && onEdit
              ? [
                  {
                    label: 'edit from here',
                    icon: 'edit',
                    action: () => onEdit(message),
                  },
                ]
              : []),
          ],
          { x: e.clientX, y: e.clientY },
        );
      }}
    >
      <div className="message-label mono muted">{message.role === 'user' ? 'you' : agent}</div>
      <div className="message-body">
        {parts.map((part, i) =>
          part.startsWith('```') ? (
            <div className="code-block" key={i}>
              <div className="row spread">
                <span className="mono muted">{part.slice(3).split('\n')[0]}</span>
                <button
                  aria-label="copy code"
                  onClick={() =>
                    void navigator.clipboard
                      .writeText(part.replace(/^```[^\n]*\n/, '').replace(/```$/, ''))
                      .then(() => ui.toast('copied'))
                      .catch(ui.report)
                  }
                >
                  <Icon name="copy" size={14} />
                </button>
              </div>
              <pre>
                {part
                  .replace(/^```[^\n]*\n/, '')
                  .replace(/```$/, '')
                  .split('\n')
                  .map((line, n) => (
                    <div className={line.startsWith('+') ? 'addition' : line.startsWith('-') ? 'deletion' : ''} key={n}>
                      {line || ' '}
                    </div>
                  ))}
              </pre>
            </div>
          ) : (
            <p key={i}>{part}</p>
          ),
        )}
      </div>
      <div className="message-actions">
        <button aria-label="copy message" onClick={() => void copy().catch(ui.report)}>
          <Icon name="copy" size={15} />
        </button>
        {message.role === 'user' && onEdit && (
          <button aria-label="edit from here" onClick={() => onEdit(message)}>
            <Icon name="edit" size={15} />
          </button>
        )}
      </div>
    </article>
  );
}
