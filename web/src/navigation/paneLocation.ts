import { layoutHash, type Pane } from './paneState';
export function writePaneLocation(next: Pane[], paneId: string, replace = false) {
  const pane = next.find((p) => p.id === paneId) ?? next[0],
    tab = pane.tabs.find((t) => t.id === pane.active) ?? pane.tabs[0];
  const preview = new URLSearchParams(location.search).get('preview'),
    path = new URL(tab.path, location.origin);
  if (preview) path.searchParams.set('preview', preview);
  const fixture = new URLSearchParams(location.search).get('fixture');
  if (
    preview === 'design' &&
    (fixture === 'inbox' || fixture === 'inbox-empty' || fixture === 'brief' || fixture === 'chat')
  )
    path.searchParams.set('fixture', fixture);
  history[replace ? 'replaceState' : 'pushState'](
    { panes: next, focused: paneId },
    '',
    path.pathname + path.search + layoutHash(next),
  );
  document.title = tab.label + ' · brief';
}
