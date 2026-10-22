import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { readLocal, writeLocal } from '../lib/storage';
export type Tab = { id: string; path: string; label: string };
export type Pane = { id: string; tabs: Tab[]; active: string };
type Options = { beside?: boolean; newTab?: boolean; replace?: boolean; follow?: { path: string; label: string } };
type Value = {
  panes: Pane[];
  focused: string;
  ratio: number;
  wide: boolean;
  follow: boolean;
  toggleFollow: () => void;
  open: (path: string, label?: string, options?: Options) => void;
  activate: (paneId: string, tabId: string) => void;
  closeTab: (paneId: string, tabId: string) => void;
  split: () => void;
  setFocused: (id: string) => void;
  setRatio: (ratio: number) => void;
  toggleWide: () => void;
  moveTab: (pane: string, tab: string, target: string) => void;
  swap: () => void;
};
const Context = createContext<Value | null>(null);
export function routeLabel(path: string) {
  const p = path.split('?')[0].split('/').filter(Boolean);
  return p.at(-1) === 'new'
    ? 'new chat'
    : p[0] === 'projects' && p[1]
      ? 'project'
      : p[0] === 'brief'
        ? 'brief'
        : p[0] === 'settings'
          ? (p[1]?.replaceAll('-', ' ') ?? 'settings')
          : (p[0] ?? 'dump');
}
const makeTab = (path: string, label?: string): Tab => ({
  id: crypto.randomUUID(),
  path,
  label: label ?? routeLabel(path),
});
const makePane = (tab: Tab): Pane => ({
  id: crypto.randomUUID(),
  tabs: [tab],
  active: tab.id,
});
export function Navigation({ children, userId }: { children: ReactNode; userId: string }) {
  const [initial] = useState(() => {
    const cached = readLocal<Pane[]>('brief-web:' + userId + ':panes', []);
    const query = new URLSearchParams(location.search);
    query.delete('preview');
    const path = (location.pathname === '/' ? '/dump' : location.pathname) + (query.size ? '?' + query : '');
    if (!cached.length) return [makePane(makeTab(path))];
    const existing = cached.find((p) => p.tabs.some((t) => t.path === path));
    if (existing)
      return cached.map((p) => (p.id === existing.id ? { ...p, active: p.tabs.find((t) => t.path === path)!.id } : p));
    const first = cached[0],
      tab = first.tabs.find((t) => t.path === path);
    return cached.map((p, i) =>
      i !== 0
        ? p
        : tab
          ? { ...p, active: tab.id }
          : {
              ...p,
              tabs: p.tabs.map((t) => (t.id === p.active ? { ...t, path, label: routeLabel(path) } : t)),
            },
    );
  });
  const [panes, setPanes] = useState(initial),
    [focused, setFocused] = useState(
      () =>
        initial.find(
          (p) => new URL(p.tabs.find((t) => t.id === p.active)!.path, location.origin).pathname === location.pathname,
        )?.id ?? initial[0].id,
    ),
    [ratio, saveRatio] = useState(() => readLocal('brief-web:ratio', 0.5)),
    [wide, setWide] = useState(() =>
      readLocal(
        'brief-web:rail',
        readLocal<Record<string, unknown>>('brief-web:preferences', {}).railStarts === 'wide',
      ),
    ),
    [follow, setFollow] = useState(() => readLocal('brief-web:follow', true));
  const url = (next: Pane[], paneId: string, replace = false) => {
    const pane = next.find((p) => p.id === paneId) ?? next[0],
      tab = pane.tabs.find((t) => t.id === pane.active) ?? pane.tabs[0];
    const preview = new URLSearchParams(location.search).get('preview');
    const path = new URL(tab.path, location.origin);
    if (preview) path.searchParams.set('preview', preview);
    history[replace ? 'replaceState' : 'pushState']({ pane: paneId }, '', path.pathname + path.search);
    document.title = tab.label + ' · brief';
  };
  const change = (next: Pane[], paneId = focused, replace = false) => {
    setPanes(next);
    setFocused(paneId);
    writeLocal('brief-web:' + userId + ':panes', next);
    url(next, paneId, replace);
  };
  const open = (path: string, label?: string, options: Options = {}) => {
    let target = panes.find((p) => p.id === focused) ?? panes[0],
      next = panes;
    if (options.beside && innerWidth >= 1024) {
      target = panes.find((p) => p.id !== target.id) ?? makePane(makeTab(path, label));
      if (!panes.includes(target)) {
        change([...panes, target], target.id);
        return;
      }
    }
    const existing = target.tabs.find((t) => t.path === path);
    if (existing && !options.follow) {
      change(
        panes.map((p) => (p.id === target.id ? { ...p, active: existing.id } : p)),
        target.id,
      );
      return;
    }
    const tab = existing ?? {
      ...makeTab(path, label),
      ...(!options.newTab && !options.beside ? { id: target.active } : {}),
    };
    next = panes.map((p) =>
      p.id === target.id
        ? {
            ...p,
            tabs: existing
              ? p.tabs
              : options.newTab || options.beside
                ? [...p.tabs, tab]
                : p.tabs.map((t) => (t.id === p.active ? tab : t)),
            active: tab.id,
          }
        : p,
    );
    if (follow && options.follow && !options.beside && next.length > 1) {
      const other = next.find((p) => p.id !== target.id)!;
      const linked = other.tabs.find((t) => t.path === options.follow!.path);
      const tab = linked ?? { ...makeTab(options.follow.path, options.follow.label), id: other.active };
      next = next.map((p) =>
        p.id === other.id
          ? { ...p, active: tab.id, tabs: linked ? p.tabs : p.tabs.map((t) => (t.id === p.active ? tab : t)) }
          : p,
      );
    }
    change(next, target.id, options.replace);
  };
  const closeTab = (paneId: string, tabId: string) => {
    const next = panes.flatMap((p) => {
      if (p.id !== paneId) return [p];
      const tabs = p.tabs.filter((t) => t.id !== tabId);
      return tabs.length
        ? [
            {
              ...p,
              tabs,
              active: p.active === tabId ? tabs.at(-1)!.id : p.active,
            },
          ]
        : [];
    });
    if (!next.length) next.push(makePane(makeTab('/dump')));
    change(next, next.some((p) => p.id === focused) ? focused : next[0].id);
  };
  useEffect(() => {
    const pop = () => {
      const path = location.pathname + location.search;
      setPanes((old) => {
        const pane = old.find((p) => p.id === focused) ?? old[0],
          tab = makeTab(path);
        const next = old.map((p) =>
          p.id === pane.id
            ? {
                ...p,
                tabs: p.tabs.map((t) => (t.id === p.active ? tab : t)),
                active: tab.id,
              }
            : p,
        );
        writeLocal('brief-web:' + userId + ':panes', next);
        return next;
      });
    };
    addEventListener('popstate', pop);
    return () => removeEventListener('popstate', pop);
  }, [focused, userId]);
  return (
    <Context.Provider
      value={{
        panes,
        focused,
        ratio,
        wide,
        follow,
        toggleFollow: () =>
          setFollow((old) => {
            writeLocal('brief-web:follow', !old);
            return !old;
          }),
        open,
        closeTab,
        setFocused,
        setRatio: (r) => {
          const value = Math.max(0.25, Math.min(0.75, r));
          saveRatio(value);
          writeLocal('brief-web:ratio', value);
        },
        toggleWide: () =>
          setWide((old) => {
            writeLocal('brief-web:rail', !old);
            return !old;
          }),
        activate: (paneId, tabId) =>
          change(
            panes.map((p) => (p.id === paneId ? { ...p, active: tabId } : p)),
            paneId,
          ),
        split: () => {
          if (panes.length > 1) change([panes.find((p) => p.id === focused) ?? panes[0]], focused);
          else if (innerWidth >= 1024) change([...panes, makePane(makeTab('/chats'))], focused);
        },
        moveTab: (paneId, tabId, target) => {
          const tab = panes.find((p) => p.id === paneId)?.tabs.find((t) => t.id === tabId);
          if (!tab || paneId === target) return;
          const next = panes
            .map((p) =>
              p.id === target
                ? { ...p, tabs: [...p.tabs, tab], active: tab.id }
                : p.id === paneId
                  ? {
                      ...p,
                      tabs: p.tabs.filter((t) => t.id !== tabId),
                      active: p.active === tabId ? (p.tabs.find((t) => t.id !== tabId)?.id ?? '') : p.active,
                    }
                  : p,
            )
            .filter((p) => p.tabs.length);
          change(next, target);
        },
        swap: () => change([...panes].reverse(), focused),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useNavigation() {
  const value = useContext(Context);
  if (!value) throw new Error('Navigation missing');
  return value;
}
