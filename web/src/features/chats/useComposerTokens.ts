import { useId, useState, type RefObject } from 'react';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { tokenAt, rebaseReferences, type ComposerReference } from './composerReferences';
import type { ComposerProps } from './composerTypes';
export function useComposerTokens(p: ComposerProps, field: RefObject<HTMLTextAreaElement | null>) {
  const store = useStore(),
    nav = useNavigation(),
    listId = useId(),
    [match, setMatch] = useState<ReturnType<typeof tokenAt>>(null),
    [choice, setChoice] = useState(0),
    [other, setOther] = useState(false);
  const inspect = (text = p.text, caret = field.current?.selectionStart ?? text.length) => {
    setMatch(tokenAt(text, caret));
    setChoice(0);
  };
  const briefChoices = store.data.briefs
    .filter(
      (brief) =>
        !brief.archived &&
        (!p.projectId || (other ? brief.project_id !== p.projectId : brief.project_id === p.projectId)),
    )
    .map((brief) => ({ kind: 'brief' as const, id: brief.id, label: brief.text, token: '$' + brief.text }));
  const files = store.data.brief_docs
    .filter((doc) => !/^https?:/i.test(doc.ref))
    .map((doc) => ({ kind: 'file' as const, id: doc.id, label: doc.ref, token: '@' + doc.ref }));
  const raw = store.data.pcs.find((pc) => pc.id === p.pcId)?.settings.commands;
  const commands = (Array.isArray(raw) ? raw : [])
    .filter(
      (value): value is { name: string } => !!value && typeof value === 'object' && typeof value.name === 'string',
    )
    .map((command) => ({ kind: 'command' as const, id: command.name, label: command.name, token: '/' + command.name }));
  const rows = (match?.kind === '$' ? briefChoices : match?.kind === '@' ? files : commands)
    .filter((row) => row.label.toLowerCase().includes(match?.query ?? ''))
    .slice(0, 10);
  const choose = (index: number) => {
    const row = rows[index];
    if (!row || !match) return;
    if (p.text.slice(match.start, match.end).toLowerCase() !== match.kind + match.query) {
      setMatch(null);
      return;
    }
    const text = p.text.slice(0, match.start) + row.token + ' ' + p.text.slice(match.end);
    const references: ComposerReference[] = [
      ...rebaseReferences(p.text, text, p.references ?? []),
      { kind: row.kind, id: row.id, token: row.token, start: match.start, end: match.start + row.token.length },
    ];
    p.onText(text, references);
    setMatch(null);
    requestAnimationFrame(() => {
      field.current?.focus();
      field.current?.setSelectionRange(match.start + row.token.length + 1, match.start + row.token.length + 1);
    });
  };
  const openFile = () => {
    if (rows[choice]?.kind === 'file')
      nav.open('/desk?path=' + encodeURIComponent(rows[choice].label), 'desk', { beside: true });
    setMatch(null);
  };
  return {
    match,
    choice: Math.min(choice, Math.max(0, rows.length - 1)),
    setChoice,
    other,
    setOther,
    rows,
    listId,
    inspect,
    choose,
    openFile,
    close: () => setMatch(null),
  };
}
