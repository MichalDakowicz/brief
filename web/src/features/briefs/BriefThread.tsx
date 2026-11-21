import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { linkedChats, type Brief, type Change } from '@brief/core';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { useUI } from '../../ui/UI';
import { Icon } from '../../ui/Icon';
import { Button } from '../../ui/Button';
import { useBriefActions } from './useBriefActions';
import { ThreadLine } from './ThreadLine';
import { BriefText } from './BriefText';
import { BriefQuestions } from './BriefQuestions';
import { LineComposer } from './LineComposer';
import { finishBriefPlan, removeLinePlan } from './threadPlan';

export function BriefThread({ brief, highlight = '' }: { brief: Brief; highlight?: string }) {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    actions = useBriefActions(),
    id = brief.id,
    latest = useRef(store),
    list = useRef<HTMLDivElement>(null),
    [focusId, setFocusId] = useState<string | null>(null),
    [removed, setRemoved] = useState<Change[][]>([]),
    undoing = useRef(false);
  useLayoutEffect(() => {
    latest.current = store;
  }, [store]);
  const lines = store.data.brief_lines
      .filter((line) => line.brief_id === id)
      .sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id)),
    questions = store.data.questions.filter((q) => q.brief_id === id),
    chats = linkedChats(id, store.data);
  const removeLine = async (lineId: string, words: string) => {
    if (!(await ui.confirm('remove this line?', '“' + (words || 'picture note') + '” leaves this brief.', 'remove')))
      return;
    const index = lines.findIndex((line) => line.id === lineId),
      next = lines[index + 1] ?? lines[index - 1];
    const live = latest.current.data,
      plan = removeLinePlan(live, lineId);
    const restore = plan.map((change): Change => ({
      table: change.table,
      verb: 'upsert',
      row: { ...live[change.table].find((row) => row.id === change.row.id)! },
    }));
    await store.transact(plan);
    setRemoved((old) => [...old, restore]);
    setFocusId(next?.id ?? null);
    ui.toast('line removed · undo stays until you leave this brief');
    requestAnimationFrame(() => {
      [...(list.current?.querySelectorAll<HTMLElement>('[data-thread-line]') ?? [])]
        .find((row) => row.dataset.threadLine === next?.id)
        ?.focus();
    });
  };
  const undoLine = async () => {
    if (undoing.current || !removed.length) return;
    undoing.current = true;
    try {
      const restore = removed[removed.length - 1],
        live = latest.current.data;
      if (!live.briefs.some((brief) => brief.id === id)) throw new Error('this brief is gone');
      if (live.brief_lines.some((line) => line.id === restore[0].row.id))
        throw new Error('line already restored elsewhere');
      await store.transact(restore);
      setRemoved((old) => old.slice(0, -1));
      setFocusId(String(restore[0].row.id));
      requestAnimationFrame(() => {
        [...(list.current?.querySelectorAll<HTMLElement>('[data-thread-line]') ?? [])]
          .find((row) => row.dataset.threadLine === restore[0].row.id)
          ?.focus();
      });
    } catch (error) {
      ui.report(error);
    } finally {
      undoing.current = false;
    }
  };
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (
        !removed.length ||
        !list.current?.closest('.pane.focused') ||
        document.querySelector('[aria-modal="true"],[role="menu"]') ||
        (event.target as HTMLElement)?.closest('input,textarea,[contenteditable]')
      )
        return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        event.stopImmediatePropagation();
        void undoLine();
      }
    };
    window.addEventListener('keydown', handle, true);
    return () => window.removeEventListener('keydown', handle, true);
  });
  return (
    <>
      <BriefQuestions questions={questions} answer={(questionId) => actions.answer(brief, questionId)} />
      <section className="thread-section" aria-label="your lines">
        <h2 className="section-label">
          your lines <span>{lines.length}</span>
        </h2>
        <div
          className="thread-lines"
          ref={list}
          role="list"
          aria-label="your lines"
          onFocusCapture={(event) => {
            const row = (event.target as HTMLElement).closest<HTMLElement>('[data-thread-line]');
            if (row) setFocusId(row.dataset.threadLine ?? null);
          }}
          onKeyDown={(event) => {
            if (event.target !== (event.target as HTMLElement).closest('[data-thread-line]')) return;
            const delta = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
            if (!delta && !['Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            event.stopPropagation();
            const rows = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-thread-line]')];
            const index = rows.indexOf(event.target as HTMLElement);
            const next =
              event.key === 'Home'
                ? 0
                : event.key === 'End'
                  ? rows.length - 1
                  : (index + delta + rows.length) % rows.length;
            rows[next]?.focus();
          }}
        >
          {lines.map((line) => (
            <ThreadLine
              key={line.id}
              line={line}
              highlight={highlight}
              tabIndex={line.id === (lines.find((item) => item.id === focusId)?.id ?? lines[0]?.id) ? 0 : -1}
              picture={store.data.attachments.find((file) => file.id === line.id && file.brief_id === id)}
              remove={() => removeLine(line.id, line.text)}
            />
          ))}
        </div>
        {!!removed.length && (
          <button className="line-undo" onClick={() => void undoLine()}>
            undo line removal <kbd>ctrl z</kbd>
          </button>
        )}
        <LineComposer key={id} id={id} />
      </section>
      {chats
        .filter((chat): chat is typeof chat & { debrief: string } => !!chat.debrief)
        .map((chat) => (
          <section className="debrief" key={chat.id} aria-label={'debrief by ' + chat.agent}>
            <div className="row spread">
              <h2 className="section-label">debrief · {chat.agent}</h2>
              <button
                className="text-button mono"
                onClick={() => nav.open('/chats/' + chat.id, chat.title, { beside: true })}
              >
                chat beside <Icon name="split" size={14} />
              </button>
            </div>
            <p className="debrief-copy">
              <BriefText text={chat.debrief} />
            </p>
            <div className="row">
              <Button
                disabled={!!chat.debrief_read_at}
                onClick={() =>
                  void store
                    .mutate('chats', 'update', {
                      id: chat.id,
                      debrief_read_at: new Date().toISOString(),
                    })
                    .catch(ui.report)
                }
              >
                {chat.debrief_read_at ? 'read' : 'read it'}
              </Button>
              <Button
                tone="live"
                onClick={() => {
                  try {
                    void store
                      .transact(finishBriefPlan(latest.current.data, id, new Date().toISOString()))
                      .catch(ui.report);
                  } catch (error) {
                    ui.report(error);
                  }
                }}
              >
                looks good
              </Button>
              <Button tone="ghost" onClick={() => nav.open('/chats/' + chat.id, chat.title, { beside: true })}>
                not yet
              </Button>
            </div>
          </section>
        ))}
    </>
  );
}
