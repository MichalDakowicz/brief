import { useState } from 'react';
import { briefLane, canMoveTo } from '@brief/core';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { useUI } from '../../ui/UI';
import { useDraft } from '../../lib/useDraft';
import { Icon } from '../../ui/Icon';
import { Button, IconButton } from '../../ui/Button';
import { Capture } from '../capture/Capture';
import { BriefList } from '../briefs/BriefList';
import { ProjectGroup } from './ProjectGroup';
import { ProjectFilters } from './ProjectFilters';
import { projectGroups, emptyProjectFilters, type ProjectFilters as Filters } from './projectGroups';
import { ProjectEditor } from './ProjectEditor';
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
    [finished, setFinished] = useState(false);
  if (!project)
    return (
      <div className="empty-state">
        <h2>project not here</h2>
        <Button onClick={() => nav.open('/projects')}>back to projects</Button>
      </div>
    );
  const briefs = store.data.briefs.filter((b) => b.project_id === id),
    open = briefs.filter((b) => !b.archived),
    chats = store.data.chats.filter((c) => c.project_id === id && c.state === 'running');
  const groups = projectGroups(store.data, briefs, view, boardBy, filters, finished);
  const move = async (ids: string[], group: string) => {
    const kindMove = view === 'board' && boardBy === 'kind';
    if (!kindMove && !canMoveTo(group)) return;
    const waiting = store.data.questions.some((q) => ids.includes(q.brief_id) && !q.answered_at && !q.dismissed_at);
    if (waiting && !kindMove) {
      ui.toast('answer questions first');
      return;
    }
    await store.transact(
      ids.map((briefId) => ({
        table: 'briefs',
        verb: 'update',
        row:
          view === 'board' && boardBy === 'kind'
            ? { id: briefId, kind: group }
            : { id: briefId, state: group, agent: null },
      })),
    );
    ui.toast(
      'moved',
      () =>
        void store.transact(
          ids.map((briefId) => ({
            table: 'briefs',
            verb: 'update',
            row: {
              id: briefId,
              ...(view === 'board' && boardBy === 'kind'
                ? { kind: briefs.find((b) => b.id === briefId)?.kind }
                : {
                    state: briefs.find((b) => b.id === briefId)?.state,
                    agent: briefs.find((b) => b.id === briefId)?.agent,
                  }),
            },
          })),
        ),
    );
  };
  return (
    <div className={'project-page ' + (view === 'board' ? 'board-page' : figures ? 'has-figures' : '')}>
      <div className="project-main">
        <header className="page-heading">
          <div className="row">
            <span className="project-head-icon" style={{ color: project.color }}>
              <Icon name={project.icon} size={36} />
            </span>
            <h1>{project.name}</h1>
          </div>
          <div className="row">
            <IconButton
              name="search"
              label="search this project"
              onClick={() => nav.open('/search?project=' + id, 'search')}
            />
            <IconButton name="filter" label="show figures" onClick={() => setFigures(!figures)} />
            <IconButton
              name="more"
              label="project options"
              onClick={() =>
                ui.dialog({
                  title: 'project',
                  wide: true,
                  body: <ProjectEditor project={project} />,
                })
              }
            />
          </div>
        </header>
        {project.repo_path && (
          <div className="repo-line mono muted">
            {project.repo_url && (
              <a href={project.repo_url} target="_blank" rel="noreferrer">
                {project.repo_url.replace('https://github.com/', '')}
              </a>
            )}{' '}
            {project.repo_url && '·'} {project.repo_path}
          </div>
        )}
        {chats.length > 0 && (
          <button
            className="live-line mono"
            onClick={() =>
              nav.open('/chats/' + chats[0].id, chats[0].title, {
                beside: true,
              })
            }
          >
            <span className="live-dot" />
            {chats[0].agent} {chats[0].step ?? 'on it'} <span>›</span>
          </button>
        )}
        <Capture projectId={id} compact />
        <div className="project-controls">
          <button
            className="chip"
            onClick={() =>
              ui.menu(
                'view',
                ['state', 'kind', 'days', 'board'].map((v) => ({
                  label: v,
                  action: () => setView(v),
                })),
              )
            }
          >
            {view}
            <Icon name="down" size={14} />
          </button>
          {view === 'board' && (
            <div className="segments">
              <button className={boardBy === 'state' ? 'active' : ''} onClick={() => setBoardBy('state')}>
                states
              </button>
              <button className={boardBy === 'kind' ? 'active' : ''} onClick={() => setBoardBy('kind')}>
                kinds
              </button>
            </div>
          )}
          <span className="mono muted">{open.length} briefs</span>
        </div>
        <ProjectFilters
          value={filters}
          change={setFilters}
          agents={store.data.chats.filter((c) => c.project_id === id).map((c) => c.agent)}
        />
        <div className={view === 'board' ? 'board-lanes' : 'project-groups'}>
          {groups.map((group) => (
            <ProjectGroup
              key={group.id}
              group={group}
              view={view}
              boardBy={boardBy}
              folded={project.folded_sections.includes(group.id) || project.folded_sections.includes(group.label)}
              toggle={() =>
                void store
                  .mutate('projects', 'update', {
                    id,
                    folded_sections:
                      project.folded_sections.includes(group.id) || project.folded_sections.includes(group.label)
                        ? project.folded_sections.filter((value) => value !== group.id && value !== group.label)
                        : [...project.folded_sections, group.id],
                  })
                  .catch(ui.report)
              }
              move={(ids, group) => void move(ids, group).catch(ui.report)}
            />
          ))}
        </div>
        {view !== 'board' && (
          <button
            className="finished-line"
            onClick={() => setFinished(!finished)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const ids = e.dataTransfer.getData('application/brief');
              if (ids) void move(JSON.parse(ids), e.shiftKey ? 'parked' : 'done').catch(ui.report);
            }}
          >
            <Icon name={finished ? 'down' : 'next'} size={16} />
            finished{' '}
            <span className="mono muted">
              done {open.filter((b) => briefLane(b, store.data) === 'done').length} · parked{' '}
              {open.filter((b) => briefLane(b, store.data) === 'parked').length} · archive{' '}
              {briefs.filter((b) => b.archived).length}
            </span>
          </button>
        )}
        {finished && view !== 'board' && (
          <section className="brief-group">
            <h2 className="section-label">archive</h2>
            <BriefList briefs={briefs.filter((b) => b.archived)} label="archive" />
          </section>
        )}
      </div>
      {figures && view !== 'board' && <Figures project={project} briefs={briefs} onClose={() => setFigures(false)} />}
    </div>
  );
}
