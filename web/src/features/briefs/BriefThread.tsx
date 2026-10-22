import { useState } from 'react';
import { age, type Brief } from '@brief/core';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { useUI } from '../../ui/UI';
import { useDraft } from '../../lib/useDraft';
import { Icon } from '../../ui/Icon';
import { Button, IconButton } from '../../ui/Button';
import { useBriefActions } from './useBriefActions';
export function BriefThread({ brief }: { brief: Brief }) {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    actions = useBriefActions(),
    id = brief.id;
  const [line, setLine] = useDraft('brief-web:' + store.userId + ':line:' + id, ''),
    [busy, setBusy] = useState(false);
  const lines = store.data.brief_lines.filter((l) => l.brief_id === id).sort((a, b) => a.position - b.position),
    questions = store.data.questions.filter((q) => q.brief_id === id),
    waiting = questions.filter((q) => !q.answered_at && !q.dismissed_at),
    chats = store.data.chats.filter(
      (c) =>
        store.data.chat_briefs.some((r) => r.chat_id === c.id && r.brief_id === id) ||
        store.data.chat_messages.some(
          (m) => m.chat_id === c.id && Array.isArray(m.payload.brief_ids) && m.payload.brief_ids.includes(id),
        ),
    );
  const addLine = async () => {
    if (!line.trim()) return;
    setBusy(true);
    try {
      await store.mutate('brief_lines', 'upsert', {
        id: crypto.randomUUID(),
        brief_id: id,
        text: line.trim(),
        source: 'user',
        agent: null,
        position: Math.max(-1, ...lines.map((l) => l.position)) + 1,
        created_at: new Date().toISOString(),
      });
      setLine('');
    } catch (e) {
      ui.report(e);
    } finally {
      setBusy(false);
    }
  };
  const removeLine = async (lineId: string, words: string) => {
    if (await ui.confirm('remove this line?', '“' + words + '” leaves this brief.', 'remove')) {
      const undo = await store.defer([{ table: 'brief_lines', verb: 'delete', row: { id: lineId } }]);
      ui.toast('line removed', undo);
    }
  };
  return (
    <>
      {' '}
      {questions.length > 0 && (
        <section className="thread-section">
          <h2 className="section-label">
            questions <span>{waiting.length} waiting</span>
          </h2>
          {questions.map((q) => (
            <button
              key={q.id}
              className={'question-card ' + (!q.answered_at && !q.dismissed_at ? 'waiting' : '')}
              onClick={() => !q.answered_at && !q.dismissed_at && actions.answer(brief)}
            >
              <small className="mono muted">
                {q.answered_at ? 'answered' : q.dismissed_at ? 'waved off' : 'waiting'} · {q.agent ?? 'agent'} ·{' '}
                {age(q.created_at)}
              </small>
              <p>{q.question}</p>
              {q.answered_at ? (
                <span className="live">{[...(q.answer_picks ?? []), q.answer_note].filter(Boolean).join(' · ')}</span>
              ) : q.dismissed_at ? null : (
                <span className="mono amber">
                  {q.options.length} choices <kbd>a</kbd>
                </span>
              )}
            </button>
          ))}
        </section>
      )}
      <section className="thread-section">
        <h2 className="section-label">
          your lines <span>{lines.length}</span>
        </h2>
        <div className="thread-lines">
          {lines.map((l) => (
            <div
              className="thread-line"
              key={l.id}
              onContextMenu={(e) => {
                e.preventDefault();
                ui.menu(
                  l.text,
                  [
                    {
                      label: 'copy',
                      icon: 'copy',
                      action: async () => {
                        await navigator.clipboard.writeText(l.text);
                        ui.toast('copied');
                      },
                    },
                    ...(l.source === 'user'
                      ? [{ label: 'remove line', danger: true, action: () => removeLine(l.id, l.text) }]
                      : []),
                  ],
                  { x: e.clientX, y: e.clientY },
                );
              }}
            >
              <p>{l.text}</p>
              <time className="mono muted">
                {new Date(l.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
              </time>
              {l.source === 'user' && (
                <button
                  className="line-remove"
                  aria-label="remove line"
                  onClick={() => void removeLine(l.id, l.text).catch(ui.report)}
                >
                  <Icon name="close" size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
        <div className="add-line">
          <textarea
            aria-label="add a line"
            placeholder="add a line…"
            value={line}
            onChange={(e) => setLine(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void addLine();
              }
            }}
          />
          <IconButton name="up" label="append line" disabled={!line.trim() || busy} onClick={() => void addLine()} />
        </div>
      </section>
      {chats
        .filter((c) => c.debrief)
        .map((c) => (
          <section className="debrief" key={c.id}>
            <div className="row spread">
              <h2 className="section-label">{c.agent} · debrief</h2>
              <button
                className="text-button mono"
                onClick={() => nav.open('/chats/' + c.id, c.title, { beside: true })}
              >
                chat beside <Icon name="split" size={14} />
              </button>
            </div>
            <p>{c.debrief}</p>
            <div className="row">
              <Button
                onClick={() =>
                  void store
                    .mutate('chats', 'update', { id: c.id, debrief_read_at: new Date().toISOString() })
                    .catch(ui.report)
                }
              >
                {c.debrief_read_at ? 'read' : 'read it'}
              </Button>
              <Button
                tone="live"
                onClick={() => void actions.update([brief], { state: 'done' }, 'done').catch(ui.report)}
              >
                looks good
              </Button>
              <Button tone="ghost" onClick={() => nav.open('/chats/' + c.id, c.title, { beside: true })}>
                not yet
              </Button>
            </div>
          </section>
        ))}
    </>
  );
}
