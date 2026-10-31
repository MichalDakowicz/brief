import { useEffect, useRef, useState } from 'react';
import { useStore } from '../../data/Store';
import { useDraft } from '../../lib/useDraft';
import { useUI } from '../../ui/UI';
import { Icon } from '../../ui/Icon';
import { ChatIndexRows } from './ChatIndexRows';
import { ChatThread } from './ChatThread';
import { NewChat } from './NewChat';
import { useChatsActions } from './useChatsActions';
import { archivedChatIds, chatGroup, selectChats } from './chatsIndex';
export function Chats({ id, newChat = false, briefIds = [] }: { id?: string; newChat?: boolean; briefIds?: string[] }) {
  const store = useStore(),
    ui = useUI(),
    actions = useChatsActions();
  const [query, setQuery] = useState(''),
    [agent, setAgent] = useState(''),
    [project, setProject] = useState('');
  const [searchOpen, setSearchOpen] = useState(false),
    [archived, setArchived] = useState(false),
    [focus, setFocus] = useState('');
  const [hidden, setHidden] = useDraft('brief-web:' + store.userId + ':chats-hidden', false);
  const root = useRef<HTMLDivElement>(null),
    input = useRef<HTMLInputElement>(null),
    searchButton = useRef<HTMLButtonElement>(null);
  const rows = selectChats(store.data, query, project, agent, archived);
  if (!query.trim())
    rows.sort(
      (a, b) =>
        ['needs you', 'on it', 'lately'].indexOf(chatGroup(a.chat)) -
        ['needs you', 'on it', 'lately'].indexOf(chatGroup(b.chat)),
    );
  const focusId = rows.some(({ chat }) => chat.id === focus) ? focus : rows[0]?.chat.id;
  const showSearch = () => {
    setSearchOpen(true);
    requestAnimationFrame(() => input.current?.focus());
  };
  const clearSearch = () => {
    setQuery('');
    setSearchOpen(false);
    searchButton.current?.focus();
  };
  const toggle = () => {
    setHidden(!hidden);
    requestAnimationFrame(() =>
      root.current?.querySelector<HTMLButtonElement>(hidden ? '.sidebar-head button' : '.show-chat-list')?.focus(),
    );
  };
  const launch = () => root.current?.querySelector<HTMLButtonElement>('.chats-new')?.click();
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (
        !root.current?.closest('.pane.focused') ||
        event.defaultPrevented ||
        document.querySelector('[aria-modal="true"],[role="menu"]')
      )
        return;
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'b' && !id) {
        event.preventDefault();
        toggle();
        return;
      }
      if (
        (event.target as HTMLElement).closest('input,textarea,select,[contenteditable]') ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        id
      )
        return;
      if (event.key === '/') {
        event.preventDefault();
        if (hidden) setHidden(false);
        showSearch();
      }
      if (event.key === 'n') {
        event.preventDefault();
        launch();
      }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  });
  return (
    <div
      ref={root}
      className={
        'chats-layout chats-page ' +
        (hidden ? 'list-hidden ' : '') +
        (id ? 'chat-detail' : !newChat ? 'chat-index' : 'chat-new-route')
      }
    >
      <aside
        className="chat-list"
        aria-label="Chats list"
        inert={hidden || !!id}
        onKeyDown={(event) => {
          const target = event.target as HTMLElement,
            row = target.closest<HTMLElement>('[data-chat-row]');
          if (
            ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key) &&
            ((target === input.current && ['ArrowDown', 'ArrowUp'].includes(event.key)) || target === row)
          ) {
            event.preventDefault();
            const index = rows.findIndex(({ chat }) => chat.id === row?.dataset.chatRow);
            const next =
              event.key === 'Home'
                ? 0
                : event.key === 'End'
                  ? rows.length - 1
                  : index < 0
                    ? event.key === 'ArrowUp'
                      ? rows.length - 1
                      : 0
                    : (index + (event.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
            const item = rows[next];
            if (item) {
              setFocus(item.chat.id);
              root.current?.querySelector<HTMLElement>('[data-chat-row="' + CSS.escape(item.chat.id) + '"]')?.focus();
            }
          }
          if (event.key === 'Escape' && searchOpen) {
            event.preventDefault();
            clearSearch();
          }
          if (target === input.current && event.key === 'Enter' && rows[0]) {
            event.preventDefault();
            actions.open(rows[0].chat, event.ctrlKey || event.shiftKey);
          }
          if (target !== row || !row) return;
          const chat = rows.find(({ chat }) => chat.id === row.dataset.chatRow)?.chat;
          if (!chat) return;
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            actions.open(chat, event.shiftKey || event.ctrlKey);
          }
          if (event.key === 'a' && chat.state === 'needs_you') {
            event.preventDefault();
            actions.open(chat, event.shiftKey);
          }
          if ((event.shiftKey && event.key === 'F10') || event.key === 'ContextMenu') {
            event.preventDefault();
            actions.menu(chat);
          }
        }}
      >
        <header className="sidebar-head">
          <b>chats</b>
          <span>{store.data.chats.filter((chat) => !archivedChatIds(store.data).includes(chat.id)).length}</span>
          <button ref={searchButton} aria-label="Search chats, slash" onClick={showSearch}>
            <Icon name="search" size={16} />
          </button>
          <button aria-label="Hide chat list, Ctrl Shift B" onClick={toggle}>
            <Icon name="rail" size={16} />
          </button>
        </header>
        <NewChatLink />
        <div className="sidebar-scopes">
          <button
            onClick={() =>
              ui.menu('project', [
                { label: 'all projects', checked: !project, action: () => setProject('') },
                ...store.data.projects.map((p) => ({
                  label: p.name,
                  checked: p.id === project,
                  action: () => setProject(p.id),
                })),
              ])
            }
          >
            {store.data.projects.find((p) => p.id === project)?.name ?? 'all projects'}
            <Icon name="down" size={11} />
          </button>
          <button
            onClick={() =>
              ui.menu(
                'agent',
                ['', 'claude', 'codex', 'antigravity'].map((value) => ({
                  label: value || 'all agents',
                  checked: value === agent,
                  action: () => setAgent(value),
                })),
              )
            }
          >
            {agent || 'all agents'}
            <Icon name="down" size={11} />
          </button>
          <button
            aria-label={archived ? 'Show current chats' : 'Show archived chats'}
            aria-pressed={archived}
            onClick={() => setArchived(!archived)}
          >
            <Icon name="archive" size={13} />
          </button>
        </div>
        {searchOpen && (
          <div className="sidebar-search">
            <Icon name="search" size={14} />
            <input
              ref={input}
              aria-label="Search chat titles and messages"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button onClick={clearSearch}>esc</button>
          </div>
        )}
        {store.error && (
          <p className="sidebar-notice">
            sync unavailable · showing saved chats{' '}
            <button onClick={() => void store.retry().catch(ui.report)}>retry</button>
          </p>
        )}
        {archived && <p className="sidebar-notice">archived chats</p>}
        <ChatIndexRows rows={rows} query={query} id={id} focusId={focusId} setFocus={setFocus} actions={actions} />
        {query.trim() && (
          <p className="sidebar-notice" role="status">
            {rows.length} chats · {rows.reduce((sum, row) => sum + row.matches, 0)} messages · ↑ ↓ enter
          </p>
        )}
        {!rows.length && (
          <div className="chats-empty" role="status">
            <Icon name="chats" size={24} />
            <p>{query || project || agent ? 'no chats match' : archived ? 'no archived chats' : 'no chats yet'}</p>
            <p>{query || project || agent ? 'try another search or scope' : 'start a chat to work with your agent'}</p>
            {(query || project || agent) && (
              <button
                onClick={() => {
                  setQuery('');
                  setProject('');
                  setAgent('');
                }}
              >
                clear filters
              </button>
            )}
          </div>
        )}
      </aside>
      <main className="chat-main">
        {hidden && !id && (
          <button className="show-chat-list" aria-label="Show chat list" onClick={toggle}>
            <Icon name="rail" size={16} />
          </button>
        )}
        {id ? <ChatThread key={id} id={id} /> : <NewChat briefIds={briefIds} />}
      </main>
    </div>
  );
}
import { useNavigation } from '../../navigation/Navigation';
function NewChatLink() {
  const nav = useNavigation();
  return (
    <button className="chats-new" onClick={() => nav.open('/chats/new', 'new chat')}>
      <Icon name="plus" size={17} />
      new chat<kbd>n</kbd>
    </button>
  );
}
