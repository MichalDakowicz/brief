import { canMoveTo } from '@brief/core';
import { BriefList } from '../briefs/BriefList';
import { Icon } from '../../ui/Icon';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
import type { ProjectGroup as Group } from './projectGroups';
export function ProjectGroup({
  group,
  view,
  boardBy,
  folded,
  toggle,
  move,
  reorder,
}: {
  group: Group;
  view: string;
  boardBy: string;
  folded: boolean;
  toggle: () => void;
  move: (ids: string[], group: string) => void;
  reorder: (ids: string[], before: string | null) => void;
}) {
  if (!group.briefs.length && view !== 'board') return null;
  const dropAllowed =
    (view === 'state' && canMoveTo(group.id)) || (view === 'board' && (boardBy === 'kind' || canMoveTo(group.id)));
  return (
    <section
      className={'brief-group ' + (view === 'board' ? 'board-lane' + (folded ? ' folded' : '') : '')}
      aria-label={group.label}
      data-group={group.id}
      data-drop-allowed={dropAllowed}
      onDragOver={(event) => {
        if (dropAllowed && event.dataTransfer.types.includes('application/brief')) {
          event.preventDefault();
          event.currentTarget.classList.add('drag-over');
        }
      }}
      onDragLeave={(event) => event.currentTarget.classList.remove('drag-over')}
      onDrop={(event) => {
        event.currentTarget.classList.remove('drag-over');
        const ids = event.dataTransfer.getData('application/brief');
        if (dropAllowed && ids) {
          event.preventDefault();
          try {
            const parsed: unknown = JSON.parse(ids);
            if (Array.isArray(parsed) && parsed.every((id) => typeof id === 'string')) move(parsed, group.id);
          } catch {
            /* Ignore foreign or malformed drag payloads. */
          }
        }
      }}
    >
      <h2 className={'section-label ' + (group.id === 'blocked' ? 'amber' : '')}>
        <button className="text-button" aria-expanded={!folded} onClick={toggle}>
          <PrototypeIcon
            name={
              view === 'kind' || (view === 'board' && boardBy === 'kind')
                ? 'k-' + group.id
                : ((
                    {
                      blocked: 'fail',
                      doing: 'arcs',
                      back: 'back',
                      open: 'circ',
                      done: 'check',
                      parked: 'park',
                    } as Record<string, string>
                  )[group.id] ?? 'v-days')
            }
            size={18}
          />
          {group.label}
          <span>{group.briefs.length}</span>
          <Icon name={folded ? 'next' : view === 'board' ? 'more' : 'down'} size={13} />
        </button>
      </h2>
      {!folded && (
        <BriefList
          briefs={group.briefs}
          label={group.label}
          reorder={view === 'board' || (view === 'state' && group.id === 'open')}
          onReorder={reorder}
          projectContext
          showState={view === 'board' && boardBy === 'kind'}
        />
      )}
      {!folded && !group.briefs.length && <p className="mono muted nothing">nothing here</p>}
    </section>
  );
}
