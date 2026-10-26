import { useStore } from '../data/Store';
import { useNavigation } from './Navigation';
import { useUI } from '../ui/UI';
import { Icon, Mark } from '../ui/Icon';
import { useShelf } from '../features/projects/useShelf';
import { isOnline } from '@brief/core';
import { useDraft } from '../lib/useDraft';
import { RailGlyph } from './RailGlyph';
import { PrototypeIcon } from '../ui/PrototypeIcon';
import { fileDraggedBriefs } from '../features/capture/fileDraggedBriefs';
import { useState } from 'react';
import { createPortal } from 'react-dom';
export function Rail({ palette, quick }: { palette: () => void; quick: () => void }) {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    shelf = useShelf(),
    pane = nav.panes.find((p) => p.id === nav.focused) ?? nav.panes[0],
    path = pane.tabs.find((t) => t.id === pane.active)?.path ?? '/dump',
    root = path.split('?')[0].split('/')[1],
    selected = root === 'brief' ? 'projects' : root === 'capture' ? 'dump' : root,
    [sort, setSort] = useDraft('brief-web:' + store.userId + ':inbox-sort', 'newest first'),
    [dumpDraft] = useDraft<{ raw?: boolean }>('brief-web:' + store.userId + ':draft:dump', {}),
    [tip, setTip] = useState<{ label: string; x: number; y: number } | null>(null);
  const waiting =
      store.data.questions.filter((q) => !q.answered_at && !q.dismissed_at).length +
      store.data.approvals.filter((a) => a.state === 'waiting').length,
    unread = store.data.chats.some((c) => c.debrief && !c.debrief_read_at),
    pc = store.data.pcs.find((p) => p.id === store.data.user_settings[0]?.selected_pc_id) ?? store.data.pcs[0],
    runs = store.data.chats.filter((c) => c.pc_id === pc?.id && c.state === 'running').length,
    pcWaiting = store.data.chats.some(
      (c) =>
        c.pc_id === pc?.id &&
        (c.state === 'needs_you' || store.data.approvals.some((a) => a.chat_id === c.id && a.state === 'waiting')),
    ),
    deskState = !pc ? 'unpaired' : !isOnline(pc) ? 'offline' : pcWaiting ? 'waiting' : runs ? 'running' : 'quiet',
    deskLabel = !pc
      ? 'no pc · pair'
      : pc.name +
        ' · ' +
        (deskState === 'offline' ? 'offline' : pcWaiting ? 'waits on you' : runs ? runs + ' running' : 'quiet'),
    actionLabel =
      selected === 'chats' || selected === 'desk'
        ? 'new chat'
        : selected === 'projects' && root !== 'brief'
          ? 'new project'
          : selected === 'inbox'
            ? 'sort: ' + sort
            : selected === 'dump'
              ? dumpDraft.raw
                ? 'raw list'
                : 'one thought'
              : 'new brief';
  const action = () => {
    if (selected === 'chats' || selected === 'desk') nav.open('/chats/new', 'new chat');
    else if (selected === 'projects' && root !== 'brief') document.dispatchEvent(new CustomEvent('brief:new-project'));
    else if (selected === 'dump') document.dispatchEvent(new CustomEvent('brief:toggle-mode'));
    else if (selected === 'inbox')
      setSort(sort === 'newest first' ? 'oldest first' : sort === 'oldest first' ? 'by type' : 'newest first');
    else quick();
  };
  const slot = (name: string, label: string, key: string, badge?: number, dot?: boolean) => (
    <a
      href={'/' + name}
      className={'rail-slot ' + (selected === name ? 'lit ' : '') + (name === 'desk' ? 'rail-desk' : '')}
      data-state={name === 'desk' ? deskState : undefined}
      aria-current={selected === name ? 'page' : undefined}
      aria-label={label + (badge ? ', ' + badge + ' need you' : '') + (name === 'desk' ? ', ' + deskLabel : '')}
      title={label + ' · ' + key}
      onClick={(e) => {
        e.preventDefault();
        if (path.split('?')[0] === '/' + name) {
          document.querySelector('.pane.focused .pane-content')?.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        nav.open('/' + name, label, { newTab: e.ctrlKey || e.metaKey });
      }}
    >
      <span className="rail-icon">
        <RailGlyph name={name} />
        {badge ? <i className="rail-badge">{badge}</i> : dot ? <i className="unread-dot" /> : null}
      </span>
      {name === 'desk' && deskState !== 'quiet' && <i className={'desk-signal ' + deskState} aria-hidden="true" />}
      {nav.wide && (
        <>
          <span>
            {label}
            {name === 'desk' && <small>{deskLabel}</small>}
          </span>
          {(name === 'dump' || name === 'projects') && (
            <small className="rail-count">
              {name === 'dump'
                ? store.data.briefs.filter((b) => !b.archived).length
                : name === 'projects'
                  ? store.data.projects.length
                  : ''}
            </small>
          )}
        </>
      )}
    </a>
  );
  return (
    <>
      <nav
        className={'rail ' + (nav.wide ? 'wide' : '')}
        aria-label="main navigation"
        onMouseLeave={() => setTip(null)}
        onBlurCapture={() => setTip(null)}
        onClickCapture={() => setTip(null)}
        onFocusCapture={(e) => {
          const target = (e.target as HTMLElement).closest<HTMLElement>('[aria-label]');
          if (!target || target.tagName === 'NAV' || nav.wide) return;
          const box = target.getBoundingClientRect();
          setTip({
            label: target.getAttribute('aria-label') ?? '',
            x: box.right + 12,
            y: Math.min(innerHeight - 42, box.top + 5),
          });
        }}
        onMouseOver={(e) => {
          const target = (e.target as HTMLElement).closest<HTMLElement>('button[aria-label],a[aria-label]');
          if (!target || nav.wide) return;
          const box = target.getBoundingClientRect();
          setTip({
            label: target.getAttribute('aria-label') ?? '',
            x: box.right + 12,
            y: Math.min(innerHeight - 42, box.top + 5),
          });
        }}
      >
        <button
          className="rail-brand"
          aria-label="toggle rail width, ctrl b"
          aria-expanded={nav.wide}
          title="toggle rail · ctrl b"
          onClick={() => {
            if (innerWidth >= 1024) nav.toggleWide();
          }}
        >
          <Mark size={22} />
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
            aria-label={actionLabel}
            aria-pressed={selected === 'dump' ? !!dumpDraft.raw : undefined}
            title={actionLabel + (selected === 'inbox' ? '' : ' · n')}
            onClick={action}
          >
            {selected === 'dump' ? (
              <PrototypeIcon source="capture" name={dumpDraft.raw ? 'mraw' : 'mnorm'} size={18} />
            ) : (
              <RailGlyph
                name={
                  selected === 'inbox'
                    ? sort === 'newest first'
                      ? 'sortdown'
                      : sort === 'oldest first'
                        ? 'sortup'
                        : 'sortkind'
                    : 'plus'
                }
                size={18}
              />
            )}
            {nav.wide && (
              <>
                <span>{actionLabel}</span>
                {selected !== 'inbox' && <kbd>n</kbd>}
              </>
            )}
          </button>
          <button className="rail-slot" aria-label="search, ctrl k" title="search · ctrl k" onClick={palette}>
            <RailGlyph name="search" />
            {nav.wide && (
              <>
                <span>search</span>
                <kbd>ctrl k</kbd>
              </>
            )}
          </button>
          <div className="rail-hairline" />
          {slot('dump', 'dump', '1')}
          {slot('projects', 'projects', '2')}
          {nav.wide && (
            <div className="rail-projects">
              <button className="text-button mono muted shelf-line" onClick={shelf.menu}>
                {shelf.name}
                <Icon name="down" size={12} />
              </button>
              {store.data.projects
                .filter((p) => p.pinned && (shelf.all || p.shelf_id === shelf.id))
                .map((p) => (
                  <a
                    href={'/projects/' + p.id}
                    key={p.id}
                    className="rail-pin"
                    data-inbox-pin={p.id}
                    title={p.name}
                    aria-current={path.split('?')[0] === '/projects/' + p.id ? 'page' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      nav.open('/projects/' + p.id, p.name);
                    }}
                    onDragOver={(e) => {
                      if (e.dataTransfer.types.includes('application/brief')) {
                        e.preventDefault();
                        e.currentTarget.classList.add('landing');
                      }
                    }}
                    onDragLeave={(e) => e.currentTarget.classList.remove('landing')}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.currentTarget.classList.remove('landing');
                      const ids = e.dataTransfer.getData('application/brief');
                      if (ids)
                        void fileDraggedBriefs(store, ids, p.id)
                          .then((undo) => ui.toast('filed to ' + p.name, () => void undo().catch(ui.report)))
                          .catch(ui.report);
                    }}
                  >
                    <i className="rail-project-color" style={{ background: p.color }} />
                    <span>{p.name}</span>
                    <small>{store.data.briefs.filter((b) => b.project_id === p.id && !b.archived).length}</small>
                  </a>
                ))}
            </div>
          )}
          {slot('inbox', 'inbox', '3', waiting)}
          {slot('chats', 'chats', '4', undefined, unread)}
        </div>
        <div className="rail-foot">
          {slot('desk', 'desk', '5')}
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
      {tip &&
        createPortal(
          <div role="tooltip" className="rail-tooltip" style={{ left: tip.x, top: tip.y }}>
            {tip.label}
          </div>,
          document.body,
        )}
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
