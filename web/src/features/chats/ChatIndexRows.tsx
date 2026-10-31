import { Icon } from '../../ui/Icon';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
import { Highlight } from '../../ui/Highlight';
import { useUI } from '../../ui/UI';
import { chatGroup, type selectChats } from './chatsIndex';
import type { useChatsActions } from './useChatsActions';
type Props = {
  rows: ReturnType<typeof selectChats>;
  query: string;
  id?: string;
  focusId?: string;
  setFocus: (id: string) => void;
  actions: ReturnType<typeof useChatsActions>;
};
export function ChatIndexRows({ rows, query, id, focusId, setFocus, actions }: Props) {
  const ui = useUI();
  return (
    <>
      {(query.trim() ? ['results'] : ['needs you', 'on it', 'lately']).map((section) => {
        const items = section === 'results' ? rows : rows.filter(({ chat }) => chatGroup(chat) === section);
        if (!items.length) return null;
        const runs = items.filter(({ chat }) => !chat.stop_requested_at).map(({ chat }) => chat.id);
        return (
          <section key={section} aria-label={section}>
            {section !== 'results' && (
              <h2 className={'sidebar-section ' + (section === 'needs you' ? 'amber' : '')}>
                {section}
                <span>{items.length}</span>
                {section === 'on it' && (
                  <button disabled={!runs.length} onClick={() => void actions.stop(runs).catch(ui.report)}>
                    <Icon name="stop" size={11} />
                    {runs.length ? 'stop all' : 'stop pending'}
                  </button>
                )}
              </h2>
            )}
            {items.map(({ chat, summary }) => {
              const group = chatGroup(chat);
              return (
                <div
                  key={chat.id}
                  data-chat-row={chat.id}
                  className={
                    'chat-list-row ' +
                    (id === chat.id ? 'selected ' : '') +
                    (group === 'needs you' ? 'waiting-row' : '')
                  }
                  tabIndex={focusId === chat.id ? 0 : -1}
                  role="link"
                  aria-label={[chat.title, group, summary].join(', ')}
                  onFocus={() => setFocus(chat.id)}
                  onClick={(event) => actions.open(chat, event.shiftKey, event.ctrlKey || event.metaKey)}
                  onContextMenu={(event) => {
                    event.preventDefault();
                    event.currentTarget.focus();
                    actions.menu(chat, { x: event.clientX, y: event.clientY });
                  }}
                >
                  <span className={'row-glyph ' + (group === 'needs you' ? 'amber' : '')}>
                    <PrototypeIcon
                      source="chat"
                      name={group === 'on it' ? 'arcs' : group === 'needs you' ? 'fail' : 'chats'}
                      size={16}
                    />
                  </span>
                  <span className="row-copy">
                    <span>
                      <Highlight text={chat.title} query={query} />
                    </span>
                    <em
                      className={group === 'needs you' ? 'amber' : chat.debrief && !chat.debrief_read_at ? 'lime' : ''}
                    >
                      <Highlight text={summary} query={query} />
                    </em>
                  </span>
                  <span className="row-actions" onClick={(event) => event.stopPropagation()}>
                    {chat.debrief && !chat.debrief_read_at && (
                      <i className="unread-dot" aria-label="Debrief not read" />
                    )}
                    {group === 'needs you' && (
                      <button className="answer-action" onClick={() => actions.open(chat)}>
                        answer <kbd>a</kbd>
                      </button>
                    )}
                    <button aria-label={'Open ' + chat.title + ' beside'} onClick={() => actions.open(chat, true)}>
                      <Icon name="split" size={12} />
                    </button>
                    <button aria-label={'More for ' + chat.title} onClick={() => actions.menu(chat)}>
                      <Icon name="more" size={14} />
                    </button>
                  </span>
                </div>
              );
            })}
          </section>
        );
      })}
    </>
  );
}
