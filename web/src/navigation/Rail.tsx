import { useStore } from '../data/Store';
import { useNavigation } from './Navigation';
import { useUI } from '../ui/UI';
import { Icon, Mark } from '../ui/Icon';
import { useShelf } from '../features/projects/useShelf';
export function Rail({ palette, quick }: { palette: () => void; quick: () => void }) {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    shelf = useShelf(),
    pane = nav.panes.find((p) => p.id === nav.focused) ?? nav.panes[0],
    path = pane.tabs.find((t) => t.id === pane.active)?.path ?? '/dump',
    root = path.split('/')[1],
    selected = root === 'brief' ? 'projects' : root === 'capture' ? 'dump' : root;
  const waiting =
      store.data.questions.filter((q) => !q.answered_at && !q.dismissed_at).length +
      store.data.approvals.filter((a) => a.state === 'waiting').length,
    unread = store.data.chats.some((c) => c.debrief && !c.debrief_read_at),
    pc = store.data.pcs.find((p) => p.id === store.data.user_settings[0]?.selected_pc_id) ?? store.data.pcs[0];
  const action = () => {
    if (selected === 'chats' || selected === 'desk') nav.open('/chats/new', 'new chat');
    else if (selected === 'projects') document.dispatchEvent(new CustomEvent('brief:new-project'));
    else if (selected === 'dump') document.dispatchEvent(new CustomEvent('brief:toggle-mode'));
    else if (selected === 'inbox') document.dispatchEvent(new CustomEvent('brief:sort-inbox'));
    else quick();
  };
  const slot = (name: string, icon: string, label: string, key: string, badge?: number, dot?: boolean) => (
    <a
      href={'/' + name}
      className={'rail-slot ' + (selected === name ? 'lit' : '')}
      aria-current={selected === name ? 'page' : undefined}
      aria-label={label + (badge ? ', ' + badge + ' need you' : '')}
      title={label + ' · ' + key}
      onClick={(e) => {
        e.preventDefault();
        if (selected === name) {
          document.querySelector('.pane.focused .pane-content')?.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        nav.open('/' + name, label);
      }}
    >
      <span className="rail-icon">
        <Icon name={icon} />
        {badge ? <i className="rail-badge">{badge}</i> : dot ? <i className="unread-dot" /> : null}
      </span>
      {nav.wide && (
        <>
          <span>{label}</span>
          <kbd>{key}</kbd>
        </>
      )}
    </a>
  );
  return (
    <>
      <nav className={'rail ' + (nav.wide ? 'wide' : '')} aria-label="main navigation">
        <button
          className="rail-brand"
          aria-label="toggle rail width, ctrl b"
          title="toggle rail · ctrl b"
          onClick={nav.toggleWide}
        >
          <Mark size={30} />
          {nav.wide && (
            <>
              <span className="wordmark">brief</span>
              <kbd>ctrl b</kbd>
            </>
          )}
        </button>
        <div className="rail-top">
          <button
            className="rail-slot rail-action"
            aria-label={
              selected === 'chats' || selected === 'desk'
                ? 'new chat'
                : selected === 'dump'
                  ? 'toggle one thought and raw list'
                  : 'new ' + (selected === 'projects' ? 'project' : 'brief')
            }
            title="new · n"
            onClick={action}
          >
            <Icon name="plus" />
            {nav.wide && (
              <>
                <span>{selected === 'chats' || selected === 'desk' ? 'new chat' : 'new brief'}</span>
                <kbd>n</kbd>
              </>
            )}
          </button>
          <button className="rail-slot" aria-label="search, ctrl k" title="search · ctrl k" onClick={palette}>
            <Icon name="search" />
            {nav.wide && (
              <>
                <span>search</span>
                <kbd>ctrl k</kbd>
              </>
            )}
          </button>
          <div className="rail-hairline" />
          {slot('dump', 'doc', 'dump', '1')}
          {slot('projects', 'projects', 'projects', '2')}
          {nav.wide && (
            <div className="rail-projects">
              <button className="text-button mono muted shelf-line" onClick={shelf.menu}>
                {shelf.name}
                <Icon name="down" size={12} />
              </button>
              {store.data.projects
                .filter((p) => p.pinned)
                .map((p) => (
                  <a
                    href={'/projects/' + p.id}
                    key={p.id}
                    className="rail-pin"
                    title={p.name}
                    onClick={(e) => {
                      e.preventDefault();
                      nav.open('/projects/' + p.id, p.name);
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const ids = e.dataTransfer.getData('application/brief');
                      if (ids)
                        void store
                          .transact(
                            (JSON.parse(ids) as string[]).map((id) => ({
                              table: 'briefs',
                              verb: 'update',
                              row: { id, project_id: p.id },
                            })),
                          )
                          .then(() => ui.toast('filed to ' + p.name))
                          .catch(ui.report);
                    }}
                  >
                    <span style={{ color: p.color }}>
                      <Icon name={p.icon} size={16} />
                    </span>
                    <span>{p.name}</span>
                    <small>{store.data.briefs.filter((b) => b.project_id === p.id && !b.archived).length}</small>
                  </a>
                ))}
            </div>
          )}
          {slot('inbox', 'inbox', 'inbox', '3', waiting)}
          {slot('chats', 'chats', 'chats', '4', undefined, unread)}
        </div>
        <div className="rail-foot">
          {slot('desk', 'desk', 'desk', '5')}
          {nav.wide && pc && (
            <span className="rail-pc mono muted">
              {pc.name} · {store.data.chats.filter((c) => c.state === 'running').length} running
            </span>
          )}
          <button
            className={'rail-you ' + (root === 'settings' ? 'lit' : '')}
            aria-label="you, settings"
            title="you · settings"
            onClick={() => nav.open('/settings', 'settings')}
          >
            <span className="avatar">{String(store.data.profiles[0]?.display_name ?? 'm')[0].toLowerCase()}</span>
            {nav.wide && (
              <>
                <span>{String(store.data.profiles[0]?.display_name ?? 'you')}</span>
                <Icon name="settings" size={16} />
              </>
            )}
          </button>
        </div>
      </nav>
      <nav className="mobile-islands" aria-label="mobile navigation">
        <button className="island-action" aria-label="new brief" onClick={quick}>
          <Icon name="plus" />
        </button>
        <div className="island-destinations">
          {['dump', 'projects', 'inbox', 'chats'].map((name, i) => (
            <button
              key={name}
              className={selected === name ? 'lit' : ''}
              aria-label={name}
              onClick={() => nav.open('/' + name, name)}
            >
              <Icon name={['doc', 'projects', 'inbox', 'chats'][i]} />
            </button>
          ))}
        </div>
        <button
          className={selected === 'desk' ? 'lit' : ''}
          aria-label="desk"
          onClick={() => nav.open('/desk', 'desk')}
        >
          <Icon name="desk" />
        </button>
      </nav>
    </>
  );
}
