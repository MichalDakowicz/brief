import { ExtensionBridge } from '../features/capture/ExtensionBridge';
import { useEffect, useRef, useState } from 'react';
import { useNavigation } from './Navigation';
import { useStore } from '../data/Store';
import { useUI } from '../ui/UI';
import { Rail } from './Rail';
import { Pane } from './Pane';
import { Palette } from './Palette';
import { Capture } from '../features/capture/Capture';
import { ProjectEditor } from '../features/projects/ProjectEditor';
import { readLocal } from '../lib/storage';
export function Shell() {
  const nav = useNavigation(),
    store = useStore(),
    ui = useUI(),
    [dragging, setDragging] = useState(false),
    [drop, setDrop] = useState(false),
    splitRef = useRef<HTMLDivElement>(null),
    depth = useRef(0);
  const palette = () => ui.dialog({ title: 'jump to anything', wide: true, body: <Palette /> });
  const quick = (initial = '', initialFiles: File[] = []) =>
    ui.dialog({
      title: 'new brief',
      wide: true,
      dirty: false,
      body: <Capture quick initial={initial} initialFiles={initialFiles} onDone={ui.close} />,
    });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const typing =
          e.target instanceof HTMLElement && !!e.target.closest('input,textarea,select,[contenteditable="true"]'),
        ctrl = e.ctrlKey || e.metaKey;
      if (e.defaultPrevented) return;
      if (document.querySelector('[aria-modal="true"],[role="menu"]')) return;
      if (ctrl && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        palette();
        return;
      }
      if (ctrl && e.key.toLowerCase() === 'b' && !typing && innerWidth >= 1024) {
        e.preventDefault();
        nav.toggleWide();
        return;
      }
      if (ctrl && e.key === '\\') {
        e.preventDefault();
        nav.split();
        return;
      }
      if (ctrl && (e.key === 'PageUp' || e.key === 'PageDown')) {
        e.preventDefault();
        const pane = nav.panes.find((p) => p.id === nav.focused) ?? nav.panes[0],
          index = pane.tabs.findIndex((t) => t.id === pane.active);
        nav.activate(
          pane.id,
          pane.tabs[(index + (e.key === 'PageDown' ? 1 : -1) + pane.tabs.length) % pane.tabs.length].id,
        );
        return;
      }
      if (ctrl && e.key.toLowerCase() === 'w' && !typing) {
        e.preventDefault();
        const pane = nav.panes.find((p) => p.id === nav.focused) ?? nav.panes[0];
        nav.closeTab(pane.id, pane.active);
        return;
      }
      if (ctrl && e.shiftKey && e.key.toLowerCase() === 't' && !typing) {
        e.preventDefault();
        nav.reopenTab();
        return;
      }
      if (typing || ctrl) return;
      const prefs = readLocal<Record<string, unknown>>('brief-web:preferences', {});
      if (prefs.bareKeys === false && !e.altKey) return;
      const pane = nav.panes.find((p) => p.id === nav.focused) ?? nav.panes[0],
        path = pane.tabs.find((t) => t.id === pane.active)?.path ?? '/dump';
      if (/^[1-5]$/.test(e.key)) {
        e.preventDefault();
        const screen = ['dump', 'projects', 'inbox', 'chats', 'desk'][Number(e.key) - 1];
        nav.open('/' + screen, screen);
      }
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        if (e.shiftKey) quick();
        else if (path.startsWith('/dump')) document.querySelector<HTMLElement>('.pane.focused [data-capture]')?.focus();
        else document.querySelector<HTMLButtonElement>('.rail-action')?.click();
      }
      if (e.key === '/') {
        e.preventDefault();
        if (path.startsWith('/settings')) document.querySelector<HTMLInputElement>('.setting-find input')?.focus();
        else if (path.startsWith('/chats')) document.querySelector<HTMLInputElement>('.chat-list input')?.focus();
        else nav.open('/search' + (path.startsWith('/projects/') ? '?project=' + path.split('/')[2] : ''), 'search');
      }
    };
    const newProject = () => {
      const pane = nav.panes.find((p) => p.id === nav.focused) ?? nav.panes[0];
      const path = pane.tabs.find((t) => t.id === pane.active)?.path ?? '/projects',
        url = new URL(path, location.origin);
      const folder = store.data.folders.find((f) => f.id === url.searchParams.get('folder'));
      const picked = readLocal<string>('brief-web:' + store.userId + ':shelf', '');
      const shelfId = folder?.shelf_id ?? store.data.shelves.find((s) => s.id === picked)?.id;
      ui.dialog({ title: 'new project', wide: true, body: <ProjectEditor shelfId={shelfId} folderId={folder?.id} /> });
    };
    const paste = (e: ClipboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input,textarea,[contenteditable]')) return;
      if (e.clipboardData?.files.length) {
        e.preventDefault();
        quick('', [...e.clipboardData.files]);
        return;
      }
      const text = e.clipboardData?.getData('text/plain');
      if (text) {
        e.preventDefault();
        quick(text);
      }
    };
    const dragEnter = (e: DragEvent) => {
      if (e.defaultPrevented) {
        depth.current = 0;
        setDrop(false);
        return;
      }
      if (e.dataTransfer?.types.includes('Files')) {
        e.preventDefault();
        depth.current++;
        setDrop(true);
      }
    };
    const dragLeave = () => {
      depth.current--;
      if (depth.current <= 0) setDrop(false);
    };
    const dragOver = (e: DragEvent) => {
      if (e.defaultPrevented) {
        depth.current = 0;
        setDrop(false);
        return;
      }
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
    };
    const onDrop = (e: DragEvent) => {
      setDrop(false);
      depth.current = 0;
      if (e.dataTransfer?.files.length && !e.defaultPrevented) {
        e.preventDefault();
        quick('', [...e.dataTransfer.files]);
      }
    };
    addEventListener('keydown', handler);
    addEventListener('paste', paste);
    addEventListener('dragenter', dragEnter);
    addEventListener('dragleave', dragLeave);
    addEventListener('dragover', dragOver);
    addEventListener('drop', onDrop);
    document.addEventListener('brief:new-project', newProject);
    return () => {
      removeEventListener('keydown', handler);
      removeEventListener('paste', paste);
      removeEventListener('dragenter', dragEnter);
      removeEventListener('dragleave', dragLeave);
      removeEventListener('dragover', dragOver);
      removeEventListener('drop', onDrop);
      document.removeEventListener('brief:new-project', newProject);
    };
  });
  const split = nav.panes.length > 1;
  const fractions =
    nav.panes.length === 3
      ? [nav.cuts[0], nav.cuts[1] - nav.cuts[0], 1 - nav.cuts[1]]
      : split
        ? [nav.ratio, 1 - nav.ratio]
        : [1];
  return (
    <div className={'app-shell ' + (nav.wide ? 'wide-rail' : '') + (split ? ' split' : '')}>
      <ExtensionBridge />
      <Rail palette={palette} quick={() => quick()} />
      <div
        className="panes"
        ref={splitRef}
        style={{ gridTemplateColumns: fractions.map((fraction) => Math.max(0.01, fraction) + 'fr').join(' 1px ') }}
      >
        {nav.panes.map((pane, i) => (
          <div className="pane-wrap" key={pane.id} style={{ display: 'contents' }}>
            {i > 0 && (
              <div
                className={'pane-divider ' + (dragging ? 'dragging' : '')}
                role="slider"
                tabIndex={0}
                aria-label={'pane divider ' + i}
                aria-valuemin={nav.panes.length === 3 ? 20 : 25}
                aria-valuemax={nav.panes.length === 3 ? 80 : 75}
                aria-valuenow={Math.round((nav.panes.length === 3 ? nav.cuts[i - 1] : nav.ratio) * 100)}
                onDoubleClick={() => nav.setDivider(i - 1, nav.panes.length === 3 ? i / 3 : 0.5)}
                onKeyDown={(e) => {
                  const value = nav.panes.length === 3 ? nav.cuts[i - 1] : nav.ratio;
                  if (['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) e.preventDefault();
                  if (e.key === 'ArrowLeft') nav.setDivider(i - 1, value - 0.01);
                  if (e.key === 'ArrowRight') nav.setDivider(i - 1, value + 0.01);
                  if (e.key === 'Home') nav.setDivider(i - 1, nav.panes.length === 3 ? i / 3 : 0.5);
                }}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDragging(true);
                }}
                onPointerMove={(e) => {
                  if (!dragging) return;
                  const r = splitRef.current!.getBoundingClientRect();
                  let fraction = (e.clientX - r.left) / r.width;
                  for (const snap of [1 / 3, 0.5, 2 / 3]) if (Math.abs(fraction - snap) < 0.025) fraction = snap;
                  nav.setDivider(i - 1, fraction);
                }}
                onPointerUp={() => setDragging(false)}
                onPointerCancel={() => setDragging(false)}
                onLostPointerCapture={() => setDragging(false)}
              >
                <span>{Math.round((nav.panes.length === 3 ? nav.cuts[i - 1] : nav.ratio) * 100)}%</span>
              </div>
            )}
            <Pane pane={pane} />
          </div>
        ))}
      </div>
      {store.error && (
        <button className="sync-status" onClick={() => void store.retry().catch(ui.report)}>
          {store.error} · retry
        </button>
      )}
      {store.pending > 0 && !store.error && (
        <div className="pending-status mono muted">{store.pending} waiting to sync</div>
      )}
      {drop && (
        <div className="global-drop">
          <h2>let go for a new brief</h2>
          <p>or onto a project</p>
        </div>
      )}
    </div>
  );
}
