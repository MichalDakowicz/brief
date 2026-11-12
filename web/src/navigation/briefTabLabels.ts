import type { Brief } from '@brief/core';
import type { Pane } from './paneState';

export function briefTabLabels(panes: Pane[], briefs: Pick<Brief, 'id' | 'text'>[]): Pane[] {
  const wording = new Map(briefs.map((brief) => [brief.id, brief.text]));
  let changed = false;
  const next = panes.map((pane) => {
    let updated = false;
    const tabs = pane.tabs.map((tab) => {
      const match = /^\/brief\/([^/]+)\/?$/.exec(tab.path.split('?')[0]);
      const label = match ? wording.get(match[1]) : undefined;
      if (label === undefined || label === tab.label) return tab;
      updated = true;
      return { ...tab, label };
    });
    if (!updated) return pane;
    changed = true;
    return { ...pane, tabs };
  });
  return changed ? next : panes;
}
