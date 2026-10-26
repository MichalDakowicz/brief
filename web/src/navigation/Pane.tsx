import { useLayoutEffect, useRef, useState } from 'react';
import { useStore } from '../data/Store';
import { useNavigation, type Pane as PaneType } from './Navigation';
import { useUI } from '../ui/UI';
import { Icon } from '../ui/Icon';
import { RouteView } from './RouteView';
import { readLocal } from '../lib/storage';
import { writeLocal } from '../lib/storage';
export function Pane({ pane }: { pane: PaneType }) {
  const nav = useNavigation(),
    ui = useUI(),
    store = useStore(),
    [landing, setLanding] = useState(false),
    content = useRef<HTMLDivElement>(null),
    scrollKey = 'brief-web:' + store.userId + ':scroll:' + pane.id,
    positions = useRef(readLocal<Record<string, number[]>>(scrollKey, {})),
    tab = pane.tabs.find((t) => t.id === pane.active) ?? pane.tabs[0],
    hide =
      readLocal<Record<string, unknown>>('brief-web:preferences', {}).singleTab === 'hide it' && pane.tabs.length === 1;
  useLayoutEffect(() => {
    const root = content.current;
    if (!root) return;
    const savedPositions = positions.current;
    const saved = savedPositions[tab.id + ':' + tab.path];
    const restore = () => {
      if (root.querySelector('.loading')) return false;
      [root, ...root.querySelectorAll<HTMLElement>('.chat-stream,.brief-thread,.chat-list,.figures-content')].forEach(
        (element, i) => {
          element.scrollTop = saved?.[i] ?? 0;
        },
      );
      return true;
    };
    if (restore()) return;
    const observer = new MutationObserver(() => {
      if (restore()) observer.disconnect();
    });
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [tab.id, tab.path]);
  return (
    <section
      className={'pane ' + (nav.focused === pane.id ? 'focused ' : '') + (landing ? 'tab-landing' : '')}
      aria-label={tab.label}
      onPointerDownCapture={() => nav.setFocused(pane.id)}
      onFocusCapture={() => nav.setFocused(pane.id)}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('application/tab')) {
          e.preventDefault();
          setLanding(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setLanding(false);
      }}
      onDragEnd={() => setLanding(false)}
      onDrop={(e) => {
        const raw = e.dataTransfer.getData('application/tab');
        setLanding(false);
        if (raw) {
          e.preventDefault();
          try {
            const { paneId, tabId } = JSON.parse(raw);
            nav.moveTab(paneId, tabId, pane.id);
          } catch {
            /* Ignore non-app drags. */
          }
        }
      }}
    >
      {!hide && (
        <header className="pane-header">
          <div className="pane-tabs" role="tablist" aria-label="open tabs">
            {pane.tabs.map((t) => {
              const chat = store.data.chats.find((c) => t.path === '/chats/' + c.id);
              return (
                <div
                  className={'folder-tab ' + (t.id === pane.active ? 'active' : '')}
                  key={t.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/tab', JSON.stringify({ paneId: pane.id, tabId: t.id }));
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    ui.menu(
                      t.label,
                      [
                        { label: 'close', detail: 'ctrl w', action: () => nav.closeTab(pane.id, t.id) },
                        { label: 'reopen closed tab', detail: 'ctrl shift t', action: nav.reopenTab },
                        { label: 'open beside', action: () => nav.open(t.path, t.label, { beside: true }) },
                        {
                          label: 'copy link',
                          action: async () => {
                            await navigator.clipboard.writeText(location.origin + t.path);
                            ui.toast('copied');
                          },
                        },
                      ],
                      { x: e.clientX, y: e.clientY },
                    );
                  }}
                >
                  <button
                    role="tab"
                    aria-selected={t.id === pane.active}
                    tabIndex={t.id === pane.active ? 0 : -1}
                    onClick={() => nav.activate(pane.id, t.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                        e.preventDefault();
                        const index = pane.tabs.indexOf(t);
                        nav.activate(
                          pane.id,
                          pane.tabs[(index + (e.key === 'ArrowRight' ? 1 : -1) + pane.tabs.length) % pane.tabs.length]
                            .id,
                        );
                      }
                    }}
                  >
                    {chat?.state === 'running' && <Icon name="spinner" size={12} className="spin" />}
                    {chat?.state === 'needs_you' && <i className="tab-waiting" />}
                    {t.label}
                  </button>
                  <button
                    className="tab-close"
                    aria-label={'close ' + t.label}
                    onClick={() => nav.closeTab(pane.id, t.id)}
                  >
                    <Icon name="close" size={12} />
                  </button>
                </div>
              );
            })}
          </div>
          <div className="pane-tools">
            {nav.panes.length === 2 && pane.id === nav.panes[1].id && (
              <button
                aria-label="open third preview pane"
                title="preview pane · 1440+"
                disabled={innerWidth < 1440}
                onClick={nav.preview}
              >
                <Icon name="fullscreen" size={15} />
              </button>
            )}
            <button aria-label="split view, ctrl backslash" title="split view · ctrl \\" onClick={nav.split}>
              <Icon name="split" size={15} />
            </button>
            {nav.panes.length > 1 && (
              <button
                aria-label="follow brief's chat"
                aria-pressed={nav.follow}
                title="follow brief's chat"
                onClick={nav.toggleFollow}
              >
                <Icon name="linked" size={15} />
              </button>
            )}
            {nav.panes.length > 1 && (
              <button aria-label="swap panes" onClick={nav.swap}>
                <Icon name="right" size={15} />
              </button>
            )}
            <button aria-label="new tab" title="new tab" onClick={() => nav.open('/dump', 'dump', { newTab: true })}>
              <Icon name="plus" size={15} />
            </button>
          </div>
        </header>
      )}
      <div
        className="pane-content"
        ref={content}
        onScrollCapture={() => {
          const root = content.current;
          if (!root) return;
          positions.current[tab.id + ':' + tab.path] = [
            root,
            ...root.querySelectorAll<HTMLElement>('.chat-stream,.brief-thread,.chat-list,.figures-content'),
          ].map((element) => element.scrollTop);
          writeLocal(scrollKey, Object.fromEntries(Object.entries(positions.current).slice(-30)));
        }}
      >
        <RouteView path={tab.path} />
      </div>
    </section>
  );
}
