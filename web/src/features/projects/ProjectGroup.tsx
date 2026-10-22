import { canMoveTo } from '@brief/core';
import { BriefList } from '../briefs/BriefList';
import { Icon } from '../../ui/Icon';
import type { ProjectGroup as Group } from './projectGroups';
export function ProjectGroup({
  group,
  view,
  boardBy,
  folded,
  toggle,
  move,
}: {
  group: Group;
  view: string;
  boardBy: string;
  folded: boolean;
  toggle: () => void;
  move: (ids: string[], group: string) => void;
}) {
  if (!group.briefs.length && view !== 'board') return null;
  const dropAllowed =
    (view === 'state' && canMoveTo(group.id)) || (view === 'board' && (boardBy === 'kind' || canMoveTo(group.id)));
  return (
    <section
      className={'brief-group ' + (view === 'board' ? 'board-lane' : '')}
      aria-label={group.label}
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
          move(JSON.parse(ids), group.id);
        }
      }}
    >
      <h2 className={'section-label ' + (group.id === 'blocked' ? 'amber' : '')}>
        <button className="text-button" aria-expanded={!folded} onClick={toggle}>
          <Icon name={folded ? 'next' : 'down'} size={13} />
          {group.label}
          <span>{group.briefs.length}</span>
        </button>
      </h2>
      {!folded && (
        <BriefList briefs={group.briefs} label={group.label} reorder={view === 'state' && group.id === 'open'} />
      )}
      {!folded && !group.briefs.length && <p className="mono muted nothing">nothing here</p>}
    </section>
  );
}
