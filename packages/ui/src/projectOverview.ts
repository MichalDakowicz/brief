import type { Brief } from '@brief/core/model';

export function projectOverviewGroups(briefs: readonly Brief[]) {
  const finished: Brief[] = [];
  const doing: Brief[] = [];
  const notStarted: Brief[] = [];
  for (const brief of briefs) {
    if (brief.archived || brief.state === 'parked') continue;
    if (brief.state === 'done') finished.push(brief);
    else if (brief.state === 'doing' || brief.state === 'blocked') doing.push(brief);
    else if (brief.state === 'open') notStarted.push(brief);
  }
  return [
    { label: 'Finished', briefs: finished },
    { label: 'Doing', briefs: doing },
    { label: 'Not started', briefs: notStarted },
  ] as const;
}
