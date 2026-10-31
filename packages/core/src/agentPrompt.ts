import type { Brief, Project } from './model.ts';

type PromptBrief = Pick<Brief, 'id' | 'text' | 'project_id'>;
type PromptProject = Pick<Project, 'id' | 'name' | 'repo_path' | 'repo_url'>;
const workflow = 'Use Brief MCP. Call brief_orient with your actual working directory first and confirm the linked project before editing. Read the full context, notes, questions, documents and pictures with brief_get_entry. Claim each brief with brief_claim_entry before working; leave briefs held by another agent alone. Work one brief at a time, append findings with brief_append_line, and settle verified work with brief_finish_entry. Follow the repository instructions. Ask only when necessary; check brief_check_answers before finishing.';
const singleLine = (value: string) => value.replace(/\s+/g, ' ').trim();

/** Stable full IDs work even when names change or short prefixes collide. */
export function briefAgentPrompt(briefs: readonly PromptBrief[], projects: readonly Pick<Project, 'id' | 'name'>[]): string {
  const selected = [...new Map(briefs.map(brief => [brief.id, brief])).values()];
  if (!selected.length) return '';
  const first = selected[0]!;
  const project = first.project_id && selected.every(brief => brief.project_id === first.project_id)
    ? projects.find(project => project.id === first.project_id) : undefined;
  const where = project ? ` in ${JSON.stringify(singleLine(project.name))}` : '';
  const task = selected.length === 1
    ? `Pick up Brief brief ${first.id}${where} — ${JSON.stringify(singleLine(first.text))}`
    : `Pick up Brief briefs ${selected.map(brief => brief.id).join(' ')}${where}`;
  return `${task}\n\n${workflow}`;
}

export function projectAgentPrompt(project: PromptProject): string {
  const context = [
    project.repo_path ? `Checkout: ${JSON.stringify(project.repo_path)}` : '',
    project.repo_url ? `Repository: ${JSON.stringify(project.repo_url)}` : '',
  ].filter(Boolean);
  return [
    `Pick up Brief project ${project.id} — ${JSON.stringify(singleLine(project.name))}`,
    ...context,
    '',
    `Use brief_list_entries with project ${JSON.stringify(project.id)}, states ["open"] and archived false; follow pagination to find the available briefs. Leave already claimed, blocked, finished, parked and archived work alone.`,
    workflow,
  ].join('\n');
}
