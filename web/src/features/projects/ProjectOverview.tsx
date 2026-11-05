import { stateLabels, type Brief, type Project } from '@brief/core';
import { projectOverviewGroups } from '@brief/ui';

export function ProjectOverview({ project, briefs, openBrief, editOverview }: {
  project: Project;
  briefs: readonly Brief[];
  openBrief: (brief: Brief) => void;
  editOverview: () => void;
}) {
  return (
    <>
      <section className="project-summary" aria-label="Project overview">
        {project.overview && <p>{project.overview}</p>}
        <button onClick={editOverview}>{project.overview ? 'Edit overview' : 'Add overview'}</button>
      </section>
      <section className="project-overview" aria-label="Brief status">
      {projectOverviewGroups(briefs).map((group) => (
        <details key={group.label}>
          <summary>{group.label} <span>{group.briefs.length}</span></summary>
          {group.briefs.length ? (
            <ul>
              {group.briefs.map((brief) => (
                <li key={brief.id}>
                  <button onClick={() => openBrief(brief)}>{brief.text} <small>{stateLabels[brief.state]}</small></button>
                </li>
              ))}
            </ul>
          ) : <p>No briefs in this section.</p>}
        </details>
      ))}
      </section>
    </>
  );
}
