import { useEffect, useRef, useState } from 'react';
import type { Brief } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useDraft } from '../../lib/useDraft';
import { Button } from '../../ui/Button';
export function AnswerDialog({ brief, embedded = false }: { brief: Brief; embedded?: boolean }) {
  const store = useStore(),
    ui = useUI(),
    root = useRef<HTMLDivElement>(null),
    questions = store.data.questions.filter((q) => q.brief_id === brief.id && !q.answered_at && !q.dismissed_at),
    [page, setPage] = useState(0),
    q = questions[Math.min(page, questions.length - 1)];
  const [drafts, setDrafts] = useDraft<Record<string, { picks: string[]; note: string }>>(
    'brief-web:' + store.userId + ':answers',
    {},
  );
  const [busy, setBusy] = useState(false),
    draft = q ? (drafts[q.id] ?? { picks: [], note: '' }) : { picks: [], note: '' };
  const change = (patch: Partial<typeof draft>) => q && setDrafts({ ...drafts, [q.id]: { ...draft, ...patch } });
  const send = async () => {
    if (!q || busy || (!draft.picks.length && !draft.note.trim())) return;
    setBusy(true);
    try {
      await store.mutate('questions', 'update', {
        id: q.id,
        answer_picks: draft.picks,
        answer_note: draft.note.trim() || null,
        answered_at: new Date().toISOString(),
        answered_via: 'app',
      });
      if (!embedded) ui.close();
      ui.toast('answer sent');
    } catch (e) {
      ui.report(e);
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        (embedded &&
          (document.querySelector('[role="dialog"],[role="menu"]') || !root.current?.closest('.pane.focused')))
      )
        return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && (!embedded || root.current?.contains(e.target as Node))) {
        e.preventDefault();
        void send();
      }
      if (
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        /^[1-9]$/.test(e.key) &&
        q?.options[Number(e.key) - 1]
      ) {
        e.preventDefault();
        const option = q.options[Number(e.key) - 1];
        change({
          picks: draft.picks.includes(option) ? draft.picks.filter((p) => p !== option) : [...draft.picks, option],
        });
      }
      if (!(e.target instanceof HTMLTextAreaElement) && e.key === '[') setPage((n) => Math.max(0, n - 1));
      if (!(e.target instanceof HTMLTextAreaElement) && e.key === ']')
        setPage((n) => Math.min(questions.length - 1, n + 1));
    };
    addEventListener('keydown', handler);
    return () => removeEventListener('keydown', handler);
  });
  if (!q) return <p className="muted">nothing waiting</p>;
  return (
    <div className="answer-dialog" ref={root}>
      <div className="row spread mono muted">
        <span>
          {q.agent ?? 'agent'} asks · {brief.text}
        </span>
        <span>
          {page + 1} of {questions.length}
        </span>
      </div>
      <h2 className="question-text">{q.question}</h2>
      <div className="choices">
        {q.options.map((option, i) => (
          <label key={option} className={'choice ' + (draft.picks.includes(option) ? 'picked' : '')}>
            <input
              type="checkbox"
              checked={draft.picks.includes(option)}
              onChange={() =>
                change({
                  picks: draft.picks.includes(option)
                    ? draft.picks.filter((p) => p !== option)
                    : [...draft.picks, option],
                })
              }
            />
            <kbd>{i + 1}</kbd>
            <span>{option}</span>
          </label>
        ))}
      </div>
      <textarea
        aria-label="add a note"
        placeholder="add a note, or answer in your own words…"
        value={draft.note}
        onChange={(e) => change({ note: e.target.value })}
      />
      <p className="mono muted">pick any number · always room for a note</p>
      <Button tone="live" disabled={busy || (!draft.picks.length && !draft.note.trim())} onClick={() => void send()}>
        send answer <kbd>ctrl enter</kbd>
      </Button>
      <Button
        tone="ghost"
        onClick={() =>
          void ui
            .confirm('wave this question off?', 'it stops waiting, without recording a decision.', 'wave off')
            .then(async (ok) => {
              if (ok) {
                await store.mutate('questions', 'update', {
                  id: q.id,
                  dismissed_at: new Date().toISOString(),
                });
                ui.close();
              }
            })
            .catch(ui.report)
        }
      >
        wave off
      </Button>
    </div>
  );
}
