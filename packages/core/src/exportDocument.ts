import type { Attachment, Snapshot } from './model.ts';

export type ExportFormat = 'json' | 'txt' | 'md';
export type ExportScope = { type: 'briefs'; ids: string[] } | { type: 'project'; id: string };
export type ExportData = Pick<Snapshot, 'projects' | 'briefs' | 'brief_lines' | 'questions' | 'brief_docs' | 'attachments'>;
export type ExportFile = { file: Attachment; path: string };
const pick = <T, K extends keyof T>(row: T, keys: K[]): Pick<T, K> =>
  Object.fromEntries(keys.map(key => [key, row[key]])) as Pick<T, K>;
export function exportFileName(value: string) {
  return [...value.normalize('NFC').replace(/[<>:"/\\|?*\x00-\x1f]/g, '-').replace(/^\.+|[. ]+$/g, '').trim()].slice(0, 80).join('') || 'brief';
}

export function exportDocument(data: ExportData, scope: ExportScope, format: ExportFormat, at = new Date().toISOString()) {
  const project = scope.type === 'project' ? data.projects.find(project => project.id === scope.id) : undefined;
  if (scope.type === 'project' && !project) throw new Error('this project is gone');
  const requested = scope.type === 'briefs' ? new Set(scope.ids) : undefined;
  const briefs = data.briefs.filter(brief => requested ? requested.has(brief.id) : brief.project_id === project!.id)
    .sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  if (requested && (!requested.size || briefs.length !== requested.size)) throw new Error('a selected brief is gone');
  const ids = new Set(briefs.map(brief => brief.id));
  const files: ExportFile[] = data.attachments.filter(file => file.brief_id && ids.has(file.brief_id))
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((file, index) => ({ file, path: `attachments/${index + 1}-${exportFileName(file.name)}` }));
  const title = project?.name ?? (briefs.length === 1 ? briefs[0]!.text : `${briefs.length} briefs`);
  const document = {
    schema_version: 1,
    exported_at: at,
    project: project ? pick(project, ['id', 'name', 'overview', 'repo_path', 'repo_url', 'color', 'icon']) : null,
    briefs: briefs.map(brief => ({
      ...pick(brief, ['id', 'project_id', 'text', 'kind', 'state', 'importance', 'archived', 'agent', 'position', 'created_at', 'updated_at']),
      lines: data.brief_lines.filter(line => line.brief_id === brief.id)
        .sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
        .map(line => pick(line, ['id', 'text', 'source', 'agent', 'position', 'created_at'])),
      questions: data.questions.filter(question => question.brief_id === brief.id)
        .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
        .map(question => pick(question, ['id', 'question', 'options', 'answer_picks', 'answer_note', 'answered_at', 'answered_via', 'dismissed_at', 'agent', 'created_at'])),
      docs: data.brief_docs.filter(doc => doc.brief_id === brief.id).map(doc => pick(doc, ['id', 'ref', 'label'])),
      attachments: files.filter(item => item.file.brief_id === brief.id).map(({ file, path }) => ({
        ...pick(file, ['id', 'name', 'mime_type', 'size_bytes']), path,
      })),
    })),
  };
  const markdown = format === 'md';
  const heading = (text: string, level: number) => markdown ? `${'#'.repeat(level)} ${text}` : text;
  const parts = [heading(title, 1), `exported: ${at}`];
  if (project) parts.push(...[project.overview, project.repo_url, project.repo_path].filter((value): value is string => !!value));
  for (const brief of document.briefs) {
    parts.push(heading(brief.text, 2), `id: ${brief.id}`, `kind: ${brief.kind} · state: ${brief.state}${brief.archived ? ' · archived' : ''} · importance: ${brief.importance}`);
    if (brief.lines.length) parts.push(heading('notes', 3), ...brief.lines.map(line => line.text));
    if (brief.questions.length) parts.push(heading('questions', 3), ...brief.questions.map(question => [
      question.question,
      ...question.options.map(option => `- ${option}`),
      `status: ${question.dismissed_at ? 'dismissed' : question.answered_at ? 'answered' : 'waiting'}`,
      ...(question.answer_picks ?? []).map(answer => `answer: ${answer}`),
      ...(question.answer_note ? [question.answer_note] : []),
    ].join('\n')));
    if (brief.docs.length) parts.push(heading('docs', 3), ...brief.docs.map(doc => `${doc.label ? doc.label + ': ' : ''}${doc.ref}`));
    if (brief.attachments.length) parts.push(heading('attachments', 3), ...brief.attachments.map(file =>
      markdown ? `[${file.name.replace(/[\[\]\\]/g, '\\$&')}](${file.path.split('/').map(encodeURIComponent).join('/').replace(/[()]/g, char => '%' + char.charCodeAt(0).toString(16))})` : `${file.name}: ${file.path}`));
  }
  const name = `${scope.type === 'project' ? 'project' : 'brief'}-${exportFileName(title)}`;
  return { name, files, document, content: format === 'json' ? JSON.stringify(document, null, 2) + '\n' : parts.join('\n\n') + '\n' };
}
