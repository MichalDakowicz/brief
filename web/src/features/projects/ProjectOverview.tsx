import type { Project } from '@brief/core';

export function ProjectOverview({ project, editOverview }: {
  project: Project;
  editOverview: () => void;
}) {
  return (
    <section className="project-summary" aria-label="Project overview">
      {project.overview && <p>{project.overview}</p>}
      <button onClick={editOverview}>{project.overview ? 'Edit overview' : 'Add overview'}</button>
    </section>
  );
}
