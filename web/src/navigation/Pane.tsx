import { useLayoutEffect, useRef } from 'react';
import { useStore } from '../data/Store';
import { useNavigation, type Pane as PaneType } from './Navigation';
import { useUI } from '../ui/UI';
import { Icon } from '../ui/Icon';
import { RouteView } from './RouteView';
import { readLocal } from '../lib/storage';
export function Pane({ pane }: { pane: PaneType }) {
  const nav = useNavigation(),
    ui = useUI(),
    store = useStore(),
    content = useRef<HTMLDivElement>(null),
    positions = useRef(new Map<string, number[]>()),
    tab = pane.tabs.find((t) => t.id === pane.active) ?? pane.tabs[0],
    hide =
      readLocal<Record<string, unknown>>('brief-web:preferences', {}).singleTab === 'hide it' && pane.tabs.length === 1;
  useLayoutEffect(() => {
    const root = content.current;
    if (!root) return;
    const targets = [root, ...root.querySelectorAll<HTMLElement>('.chat-stream,.brief-thread')];
    const savedPositions = positions.current;
    const saved = savedPositions.get(tab.id);
    targets.forEach((element, i) => {
      if (saved) element.scrollTop = saved[i] ?? 0;
    });
    return () => {
      savedPositions.set(
        tab.id,
        targets.map((element) => element.scrollTop),
      );
    };
  }, [tab.id, tab.path]);
  return (
    <section
      className={'pane ' + (nav.focused === pane.id ? 'focused' : '')}
      aria-label={tab.label}
      onPointerDownCapture={() => nav.setFocused(pane.id)}
      onFocusCapture={() => nav.setFocused(pane.id)}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('application/tab')) e.preventDefault();
      }}
      onDrop={(e) => {
        const raw = e.dataTransfer.getData('application/tab');
        if (raw) {
          e.preventDefault();
          const { paneId, tabId } = JSON.parse(raw);
          nav.moveTab(paneId, tabId, pane.id);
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
      <div className="pane-content" ref={content}>
        <RouteView path={tab.path} />
      </div>
    </section>
  );
}
