import { useState } from 'react';
import { age, type Chat } from '@brief/core';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { useUI } from '../../ui/UI';
import { Button, IconButton } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { ChatThread } from './ChatThread';
import { NewChat } from './NewChat';
export function Chats({ id, newChat = false, briefIds = [] }: { id?: string; newChat?: boolean; briefIds?: string[] }) {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    [query, setQuery] = useState(''),
    [agent, setAgent] = useState('all agents'),
    [hidden, setHidden] = useState(false);
  const chats = store.data.chats
    .filter((c) => (agent === 'all agents' || c.agent === agent) && c.title.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at));
  const selected =
    id ??
    chats.find((c) => c.state === 'needs_you')?.id ??
    chats.find((c) => c.state === 'running')?.id ??
    chats[0]?.id;
  const open = (chat: Chat, beside = false, newTab = false) =>
    nav.open('/chats/' + chat.id, chat.title, { beside, newTab });
  const stopAll = async () => {
    const running = store.data.chats.filter((c) => c.state === 'running' || c.state === 'queued');
    if (
      await ui.confirm(
        'stop all ' + running.length + ' runs?',
        'each run stops; its chat and work stay saved.',
        'stop all',
      )
    )
      await store.transact(
        running.map((c) => ({
          table: 'chats',
          verb: 'update',
          row: { id: c.id, state: 'stopped' },
        })),
      );
  };
  return (
    <div className={'chats-layout ' + (hidden ? 'list-hidden' : '')}>
      <aside className="chat-list">
        <header className="row spread">
          <h2>
            chats <span className="muted">{chats.length}</span>
          </h2>
          <IconButton name="rail" label="hide chat list" onClick={() => setHidden(true)} />
        </header>
        <Button icon="plus" onClick={() => nav.open('/chats/new', 'new chat')}>
          new chat <kbd>n</kbd>
        </Button>
        <input
          aria-label="find a chat"
          placeholder="find a chat…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="chips">
          <button
            className="chip small"
            onClick={() =>
              ui.menu(
                'agent',
                ['all agents', 'claude', 'codex', 'antigravity'].map((a) => ({
                  label: a,
                  action: () => setAgent(a),
                })),
              )
            }
          >
            {agent}
            <Icon name="down" size={12} />
          </button>
        </div>
        {(['needs_you', 'running', 'lately'] as const).map((state) => {
          const rows = chats.filter((c) =>
            state === 'lately' ? !['needs_you', 'running'].includes(c.state) : c.state === state,
          );
          return (
            rows.length > 0 && (
              <section key={state}>
                <div className="row spread section-label">
                  <span>
                    {state === 'needs_you' ? 'needs you' : state === 'running' ? 'on it' : 'lately'} {rows.length}
                  </span>
                  {state === 'running' && (
                    <button className="text-button" onClick={() => void stopAll().catch(ui.report)}>
                      stop all
                    </button>
                  )}
                </div>
                {rows.map((c) => (
                  <button
                    className={'chat-row ' + (c.id === selected && !newChat ? 'active' : '')}
                    key={c.id}
                    onClick={(e) => open(c, e.shiftKey, e.ctrlKey || e.metaKey)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      ui.menu(
                        c.title,
                        [
                          { label: 'open beside', action: () => open(c, true) },
                          {
                            label: 'copy a link',
                            action: async () => {
                              await navigator.clipboard.writeText(location.origin + '/chats/' + c.id);
                              ui.toast('copied');
                            },
                          },
                          {
                            label: 'stop',
                            disabled: !['running', 'queued'].includes(c.state),
                            action: () =>
                              store.mutate('chats', 'update', {
                                id: c.id,
                                state: 'stopped',
                              }),
                          },
                        ],
                        { x: e.clientX, y: e.clientY },
                      );
                    }}
                  >
                    <Icon
                      name={
                        c.state === 'running'
                          ? 'spinner'
                          : c.state === 'needs_you'
                            ? 'chats'
                            : c.debrief
                              ? 'doc'
                              : 'chats'
                      }
                      size={16}
                      className={c.state === 'running' ? 'spin' : ''}
                    />
                    <span>
                      <strong>{c.title}</strong>
                      <small>
                        {store.data.projects.find((p) => p.id === c.project_id)?.name ?? c.folder_path} · {c.agent} ·{' '}
                        {c.step ?? age(c.updated_at)}
                      </small>
                    </span>
                    {c.debrief && !c.debrief_read_at && <i className="live-dot" />}
                  </button>
                ))}
              </section>
            )
          );
        })}
      </aside>
      <main className="chat-main">
        {hidden && (
          <IconButton name="rail" label="show chat list" className="show-chat-list" onClick={() => setHidden(false)} />
        )}{' '}
        {newChat ? (
          <NewChat briefIds={briefIds} />
        ) : selected ? (
          <ChatThread key={selected} id={selected} />
        ) : (
          <NewChat briefIds={briefIds} />
        )}
      </main>
    </div>
  );
}
