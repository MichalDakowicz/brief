export type Tab = { id: string; path: string; label: string };
export type Pane = { id: string; tabs: Tab[]; active: string };

export function cleanPath(path: string) {
  if (!path.startsWith('/') || path.startsWith('//')) return '/dump';
  const url = new URL(path, 'https://brief.invalid');
  url.searchParams.delete('preview');
  return (url.pathname === '/' ? '/dump' : url.pathname) + (url.searchParams.size ? '?' + url.searchParams : '');
}

// Persisted UI state is untrusted and may predate the current pane format.
export function validPanes(value: unknown): Pane[] {
  if (!Array.isArray(value)) return [];
  const ids = new Set<string>();
  return value.slice(0, 3).flatMap((pane: unknown) => {
    if (!pane || typeof pane !== 'object') return [];
    const p = pane as Partial<Pane>;
    if (typeof p.id !== 'string' || ids.has(p.id) || !Array.isArray(p.tabs)) return [];
    ids.add(p.id);
    const tabIds = new Set<string>();
    const tabs = p.tabs
      .filter((tab): tab is Tab => {
        if (
          !tab ||
          typeof tab.id !== 'string' ||
          tabIds.has(tab.id) ||
          typeof tab.path !== 'string' ||
          typeof tab.label !== 'string'
        )
          return false;
        tabIds.add(tab.id);
        return true;
      })
      .map((tab) => ({ ...tab, path: cleanPath(tab.path) }));
    return tabs.length
      ? [{ id: p.id, tabs, active: tabs.some((t) => t.id === p.active) ? p.active! : tabs[0].id }]
      : [];
  });
}

export function collapsePanes(panes: Pane[], focused: string): Pane[] {
  const target = panes.find((p) => p.id === focused) ?? panes[0];
  return [{ ...target, tabs: [...target.tabs, ...panes.filter((p) => p.id !== target.id).flatMap((p) => p.tabs)] }];
}

export function panePaths(hash: string, width: number): string[] {
  const paths = new URLSearchParams(hash.replace(/^#/, '')).getAll('pane');
  return paths.slice(0, width >= 1440 ? 3 : width >= 1024 ? 2 : 1).map(cleanPath);
}

export function layoutHash(panes: Pane[]): string {
  if (panes.length < 2) return '';
  const params = new URLSearchParams();
  panes.forEach((p) => params.append('pane', p.tabs.find((t) => t.id === p.active)?.path ?? '/dump'));
  return '#' + params;
}

export function validRatio(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0.25, Math.min(0.75, value)) : 0.5;
}
export function validCuts(value: unknown): number[] {
  return Array.isArray(value) &&
    value.length === 2 &&
    value.every((n) => typeof n === 'number' && Number.isFinite(n)) &&
    value[0] >= 0.2 &&
    value[1] <= 0.8 &&
    value[1] - value[0] >= 0.2
    ? value
    : [1 / 3, 2 / 3];
}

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

export function focusRoute(panes: Pane[], focused: string, path: string, tab: Tab): Pane[] {
  const target = panes.find((p) => p.id === focused) ?? panes[0];
  const existing = target.tabs.find((t) => t.path === path);
  return panes.map((p) =>
    p.id === target.id
      ? {
          ...p,
          active: existing?.id ?? tab.id,
          tabs: existing ? p.tabs : p.tabs.map((t) => (t.id === p.active ? tab : t)),
        }
      : p,
  );
}
