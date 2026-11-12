import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useStore } from '../data/Store';
import { briefTabLabels } from './briefTabLabels';
import { readLocal, writeLocal } from '../lib/storage';
import {
  cleanPath,
  validPanes,
  focusRoute,
  collapsePanes,
  panePaths,
  routeLabel,
  validRatio,
  validCuts,
  type Tab,
  type Pane,
} from './paneState';
import { writePaneLocation as url } from './paneLocation';
export type { Tab, Pane } from './paneState';
type Options = { beside?: boolean; newTab?: boolean; replace?: boolean; follow?: { path: string; label: string } };
type Value = {
  panes: Pane[];
  focused: string;
  ratio: number;
  cuts: number[];
  setDivider: (index: number, value: number) => void;
  preview: () => void;
  wide: boolean;
  follow: boolean;
  toggleFollow: () => void;
  open: (path: string, label?: string, options?: Options) => void;
  activate: (paneId: string, tabId: string) => void;
  closeTab: (paneId: string, tabId: string) => void;
  reopenTab: () => void;
  split: () => void;
  setFocused: (id: string) => void;
  setRatio: (ratio: number) => void;
  toggleWide: () => void;
  moveTab: (pane: string, tab: string, target: string) => void;
  swap: () => void;
};
const Context = createContext<Value | null>(null);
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
  const { data } = useStore();
  const [initial] = useState(() => {
    const cached = validPanes(readLocal<unknown>('brief-web:' + userId + ':panes', []));
    const requested = panePaths(location.hash, innerWidth);
    if (requested.length > 1) {
      if (
        requested.length === cached.length &&
        cached.every((p, i) => p.tabs.find((t) => t.id === p.active)?.path === requested[i])
      )
        return cached;
      return requested.map((path) => {
        const saved = cached.find((p) => p.tabs.some((t) => t.path === path));
        return saved ? { ...saved, active: saved.tabs.find((t) => t.path === path)!.id } : makePane(makeTab(path));
      });
    }
    const path = cleanPath(location.pathname + location.search);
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
  const [savedPanes, setPanes] = useState(initial),
    [focused, setFocused] = useState(
      () =>
        initial.find(
          (p) => new URL(p.tabs.find((t) => t.id === p.active)!.path, location.origin).pathname === location.pathname,
        )?.id ?? initial[0].id,
    ),
    [ratio, saveRatio] = useState(() => validRatio(readLocal('brief-web:ratio', 0.5))),
    [cuts, saveCuts] = useState<number[]>(() => validCuts(readLocal('brief-web:cuts', [1 / 3, 2 / 3]))),
    [wide, setWide] = useState(() =>
      readLocal(
        'brief-web:rail',
        readLocal<Record<string, unknown>>('brief-web:preferences', {}).railStarts === 'wide',
      ),
    ),
    [follow, setFollow] = useState(() => readLocal('brief-web:follow', true));
  const panes = useMemo(() => briefTabLabels(savedPanes, data.briefs), [savedPanes, data.briefs]);
  const closed = useRef<{ tab: Tab; paneId: string }[]>([]);
  const change = (next: Pane[], paneId = focused, replace = false) => {
    setPanes(next);
    setFocused(paneId);
    writeLocal('brief-web:' + userId + ':panes', next);
    url(next, paneId, replace);
  };
  const open = (path: string, label?: string, options: Options = {}) => {
    path = cleanPath(path);
    let target = panes.find((p) => p.id === focused) ?? panes[0],
      next = panes;
    if (options.beside && innerWidth >= 1024) {
      target = panes.find((p) => p.id !== target.id) ?? makePane(makeTab(path, label));
      if (!panes.includes(target)) {
        change([...panes, target], target.id);
        return;
      }
    }
    const existing = options.newTab ? undefined : target.tabs.find((t) => t.path === path);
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
    const tab = panes.find((p) => p.id === paneId)?.tabs.find((t) => t.id === tabId);
    if (tab) closed.current = [...closed.current, { tab, paneId }].slice(-20);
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
    const pop = (event: PopStateEvent) => {
      const saved = validPanes(event.state?.panes);
      if (saved.length) {
        setPanes(saved);
        setFocused(saved.some((p) => p.id === event.state.focused) ? event.state.focused : saved[0].id);
        writeLocal('brief-web:' + userId + ':panes', saved);
        return;
      }
      const path = cleanPath(location.pathname + location.search);
      setPanes((old) => {
        const next = focusRoute(old, focused, path, makeTab(path));
        writeLocal('brief-web:' + userId + ':panes', next);
        return next;
      });
    };
    addEventListener('popstate', pop);
    return () => removeEventListener('popstate', pop);
  }, [focused, userId]);
  useEffect(() => {
    writeLocal('brief-web:' + userId + ':panes', panes);
    url(panes, focused, true);
  }, [panes, focused, userId]);
  return (
    <Context.Provider
      value={{
        panes,
        focused,
        ratio,
        cuts,
        setDivider: (index, value) => {
          if (panes.length === 2) {
            const next = Math.max(0.25, Math.min(0.75, value));
            saveRatio(next);
            writeLocal('brief-web:ratio', next);
          } else {
            const next = [...cuts];
            next[index] =
              index === 0
                ? Math.max(0.2, Math.min(cuts[1] - 0.2, value))
                : Math.max(cuts[0] + 0.2, Math.min(0.8, value));
            saveCuts(next);
            writeLocal('brief-web:cuts', next);
          }
        },
        preview: () => {
          if (innerWidth >= 1440 && panes.length === 2) {
            const pane = makePane(makeTab('/preview', 'preview'));
            change([...panes, pane], pane.id);
          }
        },
        wide,
        follow,
        toggleFollow: () =>
          setFollow((old) => {
            writeLocal('brief-web:follow', !old);
            return !old;
          }),
        open,
        closeTab,
        reopenTab: () => {
          const last = closed.current.pop();
          if (!last) return;
          const target = panes.find((p) => p.id === last.paneId) ?? panes.find((p) => p.id === focused) ?? panes[0];
          change(
            panes.map((p) => (p.id === target.id ? { ...p, tabs: [...p.tabs, last.tab], active: last.tab.id } : p)),
            target.id,
          );
        },
        setFocused: (id) => {
          if (id !== focused && panes.some((p) => p.id === id)) {
            setFocused(id);
            url(panes, id, true);
          }
        },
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
          if (panes.length > 1) change(collapsePanes(panes, focused), focused);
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
