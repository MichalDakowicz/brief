import { linkedChats, type Snapshot } from '@brief/core';
export function exportMarkdown(data: Snapshot) {
  const groups = [...data.projects.map((p) => ({ id: p.id, name: p.name })), { id: null, name: 'to brief' }];
  return groups
    .map((project) => {
      const briefs = data.briefs.filter((b) => b.project_id === project.id);
      if (!briefs.length) return '';
      return (
        '# ' +
        project.name +
        '\n\n' +
        briefs
          .map((brief) => {
            const notes = data.brief_lines
              .filter((l) => l.brief_id === brief.id)
              .sort((a, b) => a.position - b.position);
            const questions = data.questions.filter((q) => q.brief_id === brief.id);
            const docs = data.brief_docs.filter((d) => d.brief_id === brief.id);
            const chats = linkedChats(brief.id, data);
            return [
              '## ' + brief.text,
              brief.kind + ' · ' + brief.state + (brief.archived ? ' · archived' : ''),
              ...notes.map((note) => '- ' + note.text),
              ...questions.map(
                (q) =>
                  '### ' +
                  q.question +
                  '\n\n' +
                  (q.dismissed_at
                    ? 'waved off'
                    : q.answered_at
                      ? [...(q.answer_picks ?? []), q.answer_note].filter(Boolean).join(' · ')
                      : 'waiting'),
              ),
              ...docs.map((doc) => (doc.label ? doc.label + ' · ' : '') + doc.ref),
              ...chats.filter((c) => c.debrief).map((c) => '### ' + c.agent + ' · debrief\n\n' + c.debrief),
            ].join('\n\n');
          })
          .join('\n\n')
      );
    })
    .filter(Boolean)
    .join('\n\n');
}
