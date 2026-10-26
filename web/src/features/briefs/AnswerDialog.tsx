import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isOnline, linkedChats, type Brief } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useDraft } from '../../lib/useDraft';
import { readLocal } from '../../lib/storage';
import { Icon } from '../../ui/Icon';
import { answerPlan, type AnswerDraft } from './answerPlan';

export function AnswerDialog({
  brief,
  embedded = false,
  initialQuestionId,
}: {
  brief: Brief;
  embedded?: boolean;
  initialQuestionId?: string;
}) {
  const store = useStore(),
    ui = useUI(),
    root = useRef<HTMLDivElement>(null),
    latest = useRef(store);
  useLayoutEffect(() => {
    latest.current = store;
  }, [store]);
  const questions = store.data.questions
    .filter((q) => q.brief_id === brief.id && !q.answered_at && !q.dismissed_at)
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  const [questionId, setQuestionId] = useState<string | null>(initialQuestionId ?? null),
    [busy, setBusy] = useState(false);
  const q = questions.find((item) => item.id === questionId) ?? questions[0];
  const page = questions.findIndex((item) => item.id === q?.id),
    sending = useRef(false);
  const draftKey = 'brief-web:' + store.userId + ':answers';
  const [drafts, setDrafts] = useDraft<Record<string, AnswerDraft>>(draftKey, {});
  const draft = q ? (drafts[q.id] ?? { picks: [], note: '' }) : { picks: [], note: '' };
  const project = store.data.projects.find((p) => p.id === brief.project_id);
  const chat = linkedChats(brief.id, store.data)[0];
  const pc = store.data.pcs.find((p) => p.id === chat?.pc_id);
  const change = (patch: Partial<AnswerDraft>) => {
    if (!q || sending.current) return;
    const current = readLocal<Record<string, AnswerDraft>>(draftKey, {});
    setDrafts({ ...current, [q.id]: { ...(current[q.id] ?? draft), ...patch } });
  };
  const step = (delta: number) => {
    if (!sending.current && questions[page + delta]) setQuestionId(questions[page + delta].id);
  };
  const settle = async (dismiss = false) => {
    if (!q || sending.current) return;
    const captured = q,
      submitted = draft;
    sending.current = true;
    try {
      if (
        dismiss &&
        !(await ui.confirm(
          'wave this question off?',
          q.question + ' It stops waiting without recording a decision.',
          'wave off',
        ))
      )
        return;
      setBusy(true);
      await store.transact(answerPlan(latest.current.data, captured.id, submitted, dismiss, new Date().toISOString()));
      const current = readLocal<Record<string, AnswerDraft>>(draftKey, {});
      delete current[captured.id];
      setDrafts(current);
      const next = questions[page + 1] ?? questions[page - 1];
      if (next) setQuestionId(next.id);
      else if (!embedded && root.current?.isConnected) ui.close();
      ui.toast(
        !navigator.onLine
          ? 'saved in this browser · waiting for connection'
          : pc && !isOnline(pc)
            ? 'saved · ' + pc.name + ' is offline'
            : dismiss
              ? 'question waved off'
              : 'answer saved',
      );
    } catch (error) {
      ui.report(error);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };
  useEffect(() => {
    const node = root.current;
    if (!node || busy || (embedded && (!node.closest('.pane.focused') || !node.contains(document.activeElement))))
      return;
    node.querySelector<HTMLElement>('[data-answer-option],textarea')?.focus();
  }, [q?.id, embedded, busy]);
  useLayoutEffect(() => {
    const note = root.current?.querySelector('textarea');
    if (note) {
      note.style.height = '0px';
      note.style.height = Math.min(180, note.scrollHeight) + 'px';
    }
  }, [draft.note, q?.id]);
  if (!q) return <div className="answer-empty mono muted">nothing waiting · this question was settled elsewhere</div>;
  const numbers = q.options.flatMap((option, i) => (draft.picks.includes(option) ? [i + 1] : []));
  const ready = numbers.length > 0 || !!draft.note.trim();
  return (
    <div
      className={'answer-dialog prototype-answer ' + (embedded ? 'embedded' : '')}
      ref={root}
      data-dialog-busy={busy || undefined}
      onKeyDown={(e) => {
        if (
          e.nativeEvent.isComposing ||
          (document.querySelector('[role="dialog"][aria-modal="true"]')?.contains(root.current) === false && embedded)
        )
          return;
        const typing = (e.target as HTMLElement).closest('input,textarea,[contenteditable]');
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          if (ready) void settle();
        } else if (
          !typing &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          /^[1-9]$/.test(e.key) &&
          q.options[Number(e.key) - 1]
        ) {
          e.preventDefault();
          const option = q.options[Number(e.key) - 1];
          change({
            picks: draft.picks.includes(option) ? draft.picks.filter((p) => p !== option) : [...draft.picks, option],
          });
        } else if (!typing && ['[', ']'].includes(e.key)) {
          e.preventDefault();
          step(e.key === ']' ? 1 : -1);
        } else if (e.key === 'Tab' && !e.shiftKey && (e.target as HTMLElement).closest('[data-answer-option]')) {
          e.preventDefault();
          root.current?.querySelector('textarea')?.focus();
        }
      }}
    >
      <div className="answer-meta">
        <span>
          {q.agent ?? 'agent'} asks · {project?.name ?? 'to brief'}
        </span>
        {questions.length > 1 && (
          <div className="answer-pager">
            <button disabled={busy || page === 0} aria-label="previous question" onClick={() => step(-1)}>
              <Icon name="previous" size={14} />
            </button>
            <span aria-live="polite">
              {page + 1} of {questions.length}
            </span>
            <button disabled={busy || page === questions.length - 1} aria-label="next question" onClick={() => step(1)}>
              <Icon name="next" size={14} />
            </button>
          </div>
        )}
      </div>
      <p className="answer-question">{q.question}</p>
      <div className="answer-options" role="group" aria-label="pick any answers">
        {q.options.map((option, i) => (
          <button
            key={option}
            data-answer-option
            aria-pressed={draft.picks.includes(option)}
            disabled={busy}
            onClick={() =>
              change({
                picks: draft.picks.includes(option)
                  ? draft.picks.filter((p) => p !== option)
                  : [...draft.picks, option],
              })
            }
          >
            <span className="answer-number" {...(i === 0 ? { 'data-initial-focus': true } : {})}>
              {i + 1}
            </span>
            <span>{option}</span>
          </button>
        ))}
      </div>
      <label className="answer-note">
        <span>note</span>
        <textarea
          aria-label="note for agent"
          autoFocus={!q.options.length}
          disabled={busy}
          placeholder={'a note for ' + (q.agent ?? 'the agent') + ', if you want'}
          rows={1}
          value={draft.note}
          onChange={(e) => change({ note: e.target.value })}
        />
      </label>
      <p className="answer-keys">{q.options.length ? '1 – 9 pick · tab the note · ' : ''}esc later, it stays a draft</p>
      <footer>
        <button className="wave-answer" disabled={busy} onClick={() => void settle(true)}>
          wave off
        </button>
        <button className="send-answer" disabled={busy || !ready} onClick={() => void settle()}>
          {busy
            ? 'saving…'
            : !ready
              ? 'pick or write'
              : 'send ' +
                [numbers.join(' + '), draft.note.trim() && 'note', page < questions.length - 1 && 'next']
                  .filter(Boolean)
                  .join(' · ')}
          <kbd>ctrl enter</kbd>
        </button>
      </footer>
    </div>
  );
}
