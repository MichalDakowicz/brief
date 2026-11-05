import type { Brief, Project } from './model.ts';

type PromptBrief = Pick<Brief, 'id' | 'text' | 'project_id'>;
type PromptProject = Pick<Project, 'id' | 'name' | 'repo_path' | 'repo_url'>;
const singleLine = (value: string) => value.replace(/\s+/g, ' ').trim();
const shortId = (id: string, peers: readonly { id: string }[] = []) => {
  let length = 8;
  while (length < id.length && peers.some(peer => peer.id !== id && peer.id.startsWith(id.slice(0, length)))) length++;
  return id.slice(0, length);
};

/** Short references resolve through MCP; extend colliding selections as needed. */
export function briefAgentPrompt(briefs: readonly PromptBrief[], projects: readonly Pick<Project, 'id' | 'name'>[]): string {
  const selected = [...new Map(briefs.map(brief => [brief.id, brief])).values()];
  if (!selected.length) return '';
  const first = selected[0]!;
  const project = first.project_id && selected.every(brief => brief.project_id === first.project_id)
    ? projects.find(project => project.id === first.project_id) : undefined;
  const where = project ? ` in ${JSON.stringify(singleLine(project.name))}` : '';
  const task = selected.length === 1
    ? `Pick up Brief ${shortId(first.id, selected)}${where} — ${JSON.stringify(singleLine(first.text))}`
    : `Pick up Brief ${selected.map(brief => shortId(brief.id, selected)).join(' ')}${where}`;
  return task;
}

export function projectAgentPrompt(project: PromptProject): string {
  const reference = `p-${shortId(project.id)}`;
  const context = [
    project.repo_path ? `Checkout: ${JSON.stringify(project.repo_path)}` : '',
    project.repo_url ? `Repository: ${JSON.stringify(project.repo_url)}` : '',
  ].filter(Boolean);
  return [
    `Pick up Brief project ${reference} — ${JSON.stringify(singleLine(project.name))}`,
    ...context,
    '',
    `Use brief_list_entries with project ${JSON.stringify(reference)}, states ["open"] and archived false; follow pagination to find the available briefs. Leave already claimed, blocked, finished, parked and archived work alone.`,
  ].join('\n');
}
