import { useState, type CSSProperties } from 'react';
import { briefLane } from '@brief/core';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { useUI } from '../../ui/UI';
import { useDraft } from '../../lib/useDraft';
import { Icon } from '../../ui/Icon';
import { Button } from '../../ui/Button';
import { ProjectCapture } from './ProjectCapture';
import { ProjectHeader } from './ProjectHeader';
import { ProjectOverview } from './ProjectOverview';
import { ProjectEditor } from './ProjectEditor';
import { BriefList } from '../briefs/BriefList';
import { BriefSelection } from '../briefs/BriefSelection';
import { ProjectGroup } from './ProjectGroup';
import { ProjectFilters } from './ProjectFilters';
import {
  projectGroups,
  filterProjectBriefs,
  projectFoldKey,
  emptyProjectFilters,
  type ProjectFilters as Filters,
} from './projectGroups';
import { useProjectMoves } from './useProjectMoves';
import { useProjectDrag } from './useProjectDrag';
import { useProjectMotion } from './useProjectMotion';
import { ProjectView } from './ProjectView';
import { boardKeys } from './boardKeys';
import { Figures } from './Figures';
export function Project({ id }: { id: string }) {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    project = store.data.projects.find((p) => p.id === id),
    [view, setView] = useDraft(
      'brief-web:' + store.userId + ':view:' + id,
      String(store.data.user_settings[0]?.preferences.projectView ?? project?.view ?? 'state'),
    ),
    [boardBy, setBoardBy] = useDraft<'state' | 'kind'>('brief-web:' + store.userId + ':board:' + id, 'state'),
    [filters, setFilters] = useDraft<Filters>(
      'brief-web:' + store.userId + ':project-filters:' + id,
      emptyProjectFilters,
    ),
    [figures, setFigures] = useDraft('brief-web:figures', true),
    [figuresWidth] = useDraft('brief-web:figures-width', 300),
    [finished, setFinished] = useState(false);
  const briefs = store.data.briefs.filter((b) => b.project_id === id);
  const groups = projectGroups(store.data, briefs, view, boardBy, filters, finished);
  const { move, reorder } = useProjectMoves(id, view === 'board' && boardBy === 'kind', groups);
  const drag = useProjectDrag(move, reorder);
  const motion = useProjectMotion(view, boardBy);
  const foldKey = (group: string) => projectFoldKey(view, boardBy, group);
  const folded = (group: string, label: string) =>
    project?.folded_sections.includes(foldKey(group)) || (view !== 'board' && project?.folded_sections.includes(label));
  if (!project)
    return (
      <div className="empty-state">
        <h2>project not here</h2>
        <Button onClick={() => nav.open('/projects')}>back to projects</Button>
      </div>
    );
  const open = filterProjectBriefs(store.data, briefs, filters).filter((b) => !b.archived),
    archive = filterProjectBriefs(store.data, briefs, filters).filter((b) => b.archived),
    chats = store.data.chats.filter((c) => c.project_id === id && c.state === 'running');
  return (
    <div
      ref={motion}
      className={'project-page ' + (view === 'board' ? 'board-page' : figures ? 'has-figures' : '')}
      style={{ '--figures-width': figuresWidth + 'px' } as CSSProperties}
    >
      <div className="project-main">
        <ProjectHeader project={project} figures={figures} toggle={() => setFigures(!figures)} board={view === 'board'}>
          {view === 'board' && <ProjectView view={view} change={setView} boardBy={boardBy} groupBy={setBoardBy} />}
          {view === 'board' && (
            <ProjectFilters
              value={filters}
              change={setFilters}
              agents={store.data.chats.filter((c) => c.project_id === id).map((c) => c.agent)}
            />
          )}
        </ProjectHeader>
        <ProjectOverview
          key={id}
          project={project}
          briefs={briefs}
          openBrief={(brief) => nav.open('/brief/' + brief.id, brief.text)}
          editOverview={() => ui.dialog({ title: 'Edit project overview', wide: true, body: <ProjectEditor project={project} /> })}
        />
        {view !== 'board' && chats.length > 0 && (
          <button
            className="live-line mono"
            onClick={() =>
              nav.open('/chats/' + chats[0].id, chats[0].title, {
                beside: true,
              })
            }
          >
            <span className="live-dot" />
            <span className="live-who">{chats[0].agent}</span>
            <span className="live-step">{chats[0].step ?? 'on it'}</span>
            <span className="live-pages">
              {chats.map((chat, index) => (
                <i key={chat.id} className={index === 0 ? 'active' : ''} />
              ))}
            </span>
          </button>
        )}
        {view !== 'board' && (
          <>
            <ProjectCapture id={id} name={project.name} />
            <div className="project-controls">
              <ProjectView view={view} change={setView} boardBy={boardBy} groupBy={setBoardBy} />

              <ProjectFilters
                value={filters}
                change={setFilters}
                agents={store.data.chats.filter((c) => c.project_id === id).map((c) => c.agent)}
              />
            </div>
          </>
        )}
        <BriefSelection
          key={id}
          briefs={groups
            .filter((g) => !folded(g.id, g.label))
            .flatMap((g) => g.briefs)
            .concat(finished && view !== 'board' ? archive : [])}
        >
          {!groups.some((g) => g.briefs.length) && view !== 'board' && (
            <p className="project-empty mono muted">
              {filters.kinds.length || filters.states.length || filters.agents.length
                ? 'no briefs match these filters'
                : 'nothing here yet · drop a thought above'}
            </p>
          )}
          <div
            className={view === 'board' ? 'board-lanes' : 'project-groups'}
            {...drag}
            onKeyDownCapture={view === 'board' ? (e) => boardKeys(e, move) : undefined}
          >
            {groups.map((group) => (
              <ProjectGroup
                key={group.id}
                group={group}
                view={view}
                boardBy={boardBy}
                folded={!!folded(group.id, group.label)}
                toggle={() =>
                  void store
                    .mutate('projects', 'update', {
                      id,
                      folded_sections: folded(group.id, group.label)
                        ? project.folded_sections.filter(
                            (value) => value !== foldKey(group.id) && (view === 'board' || value !== group.label),
                          )
                        : [...project.folded_sections, foldKey(group.id)],
                    })
                    .catch(ui.report)
                }
                move={move}
                reorder={(ids, before) => reorder(group.id, ids, before)}
              />
            ))}
          </div>
          {view !== 'board' && (
            <button
              className="finished-line"
              aria-expanded={finished}
              onClick={() => setFinished(!finished)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const ids = e.dataTransfer.getData('application/brief');
                try {
                  const parsed: unknown = JSON.parse(ids);
                  if (Array.isArray(parsed) && parsed.every((id) => typeof id === 'string'))
                    move(parsed, e.shiftKey ? 'parked' : 'done');
                } catch {
                  /* Ignore foreign or malformed drag payloads. */
                }
              }}
            >
              <Icon name={finished ? 'down' : 'next'} size={16} />
              finished{' '}
              <span className="mono muted">
                done {open.filter((b) => briefLane(b, store.data) === 'done').length} · parked{' '}
                {open.filter((b) => briefLane(b, store.data) === 'parked').length} · archive {archive.length}
              </span>
            </button>
          )}
          {finished && view !== 'board' && (
            <section className="brief-group">
              <h2 className="section-label">archive</h2>
              <BriefList briefs={archive} label="archive" projectContext />
            </section>
          )}
        </BriefSelection>
      </div>
      {figures && <Figures project={project} briefs={briefs} onClose={() => setFigures(false)} />}
    </div>
  );
}
