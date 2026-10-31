import { useLayoutEffect, useRef } from 'react';
import type { Message } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { Icon } from '../../ui/Icon';
import { queuePlan, restoreQueuePlan } from './chatPlan';

export function ChatQueue({ messages, edit }: { messages: Message[]; edit: (message: Message) => void }) {
  const store = useStore(),
    ui = useUI(),
    latest = useRef(store);
  useLayoutEffect(() => {
    latest.current = store;
  }, [store]);
  const change = async (message: Message, action: 'steer' | 'cancel') => {
    await store.transact(queuePlan(store.data, message.chat_id, message.id, action));
    ui.toast(
      action === 'steer' ? 'steer request saved · waiting for host' : 'queued message removed',
      action === 'cancel'
        ? () => {
            try {
              void store.transact(restoreQueuePlan(latest.current.data, message)).catch(ui.report);
            } catch (error) {
              ui.report(error);
            }
          }
        : undefined,
    );
  };
  if (!messages.length) return null;
  return (
    <div className="chat-queue" role="list" aria-label="queued messages">
      {messages.map((message, index) => (
        <div
          className="queued-line"
          role="listitem"
          key={message.id}
          onKeyDown={(event) => {
            if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
              event.preventDefault();
              void change(message, 'steer').catch(ui.report);
            }
          }}
        >
          <Icon name="clock" size={13} />
          <span>{message.text || 'attached files'}</span>
          <div>
            <button
              aria-label={'steer queued message ' + (index + 1)}
              onClick={() => void change(message, 'steer').catch(ui.report)}
            >
              steer
            </button>
            <button aria-label={'edit queued message ' + (index + 1)} onClick={() => edit(message)}>
              <Icon name="edit" size={14} />
            </button>
            <button
              aria-label={'remove queued message ' + (index + 1)}
              onClick={() => void change(message, 'cancel').catch(ui.report)}
            >
              <Icon name="close" size={14} />
            </button>
          </div>
        </div>
      ))}
      <p className="queue-hint">saved for after this turn · waiting for host</p>
    </div>
  );
}
