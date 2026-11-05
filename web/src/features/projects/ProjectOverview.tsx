import { stateLabels, type Brief, type Project } from '@brief/core';
import { projectOverviewGroups } from '@brief/ui';

export function ProjectOverview({ project, shelfName, briefs, openBrief }: {
  project: Project;
  shelfName?: string;
  briefs: readonly Brief[];
  openBrief: (brief: Brief) => void;
}) {
  return (
    <section className="project-overview" aria-label="Project overview">
      <details>
        <summary>About</summary>
        <dl>
          <dt>Project</dt><dd>{project.name}</dd>
          {shelfName && <><dt>Shelf</dt><dd>{shelfName}</dd></>}
          {project.repo_url && <><dt>Repository</dt><dd>{project.repo_url}</dd></>}
        </dl>
      </details>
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
  );
}
