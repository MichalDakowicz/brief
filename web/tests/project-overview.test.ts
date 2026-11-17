import { deepEqual } from 'node:assert/strict';
import { test } from 'node:test';
import type { Brief, State } from '@brief/core/model';
import { projectOverviewGroups } from '../../packages/ui/src/projectOverview.ts';

const brief = (id: string, state: State, archived = false): Brief => ({
  id, state, archived, project_id: 'project', text: id, kind: 'idea', importance: 'normal',
  position: 0, agent: null, created_at: '', updated_at: '',
});

test('overview excludes parked and archived work and updates counts on state changes', () => {
  const briefs = [brief('done', 'done'), brief('blocked', 'blocked'), brief('open', 'open'),
    brief('parked', 'parked'), brief('archived', 'done', true)];
  deepEqual(projectOverviewGroups(briefs).map((group) => group.briefs.map(({ id }) => id)),
    [['done'], ['blocked'], ['open']]);
  const updated = briefs.map((item) => item.id === 'open' ? { ...item, state: 'doing' as const } : item);
  deepEqual(projectOverviewGroups(updated).map((group) => group.briefs.length), [1, 2, 0]);
});
