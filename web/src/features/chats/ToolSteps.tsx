import type { Message } from '@brief/core';
import { useUI } from '../../ui/UI';
import { useNavigation } from '../../navigation/Navigation';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
export function ToolSteps({ messages }: { messages: Message[] }) {
  const ui = useUI(),
    nav = useNavigation();
  return (
    <details className="chat-steps">
      <summary>
        {messages.length} step{messages.length === 1 ? '' : 's'}
      </summary>
      <div className="chat-step-list">
        {messages.map((message) => (
          <details key={message.id} className="tool-step">
            <summary>
              <PrototypeIcon source="chat" name="file" size={14} />
              <span>{String(message.payload.title ?? message.text.split('\n')[0])}</span>
              {message.payload.exit_code !== undefined && (
                <small className={message.payload.exit_code === 0 ? 'live' : 'rose'}>
                  exit {String(message.payload.exit_code)}
                </small>
              )}
            </summary>
            <pre>{message.text}</pre>
            <div className="tool-actions">
              <button
                onClick={() =>
                  void navigator.clipboard
                    .writeText(message.text)
                    .then(() => ui.toast('output copied'))
                    .catch(ui.report)
                }
              >
                copy output
              </button>
              {typeof message.payload.path === 'string' && (
                <button
                  onClick={() =>
                    nav.open('/desk?path=' + encodeURIComponent(String(message.payload.path)), 'desk', { beside: true })
                  }
                >
                  open path beside
                </button>
              )}
            </div>
          </details>
        ))}
      </div>
    </details>
  );
}
