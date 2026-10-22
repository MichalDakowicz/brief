import { useState } from 'react';
import { age, stateLabels } from '@brief/core';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { useUI } from '../../ui/UI';
import { Button, IconButton } from '../../ui/Button';
import { Icon, KindGlyph } from '../../ui/Icon';
import { useBriefActions } from './useBriefActions';
import { Media } from './Media';
import { BriefThread } from './BriefThread';
import { BriefAside } from './BriefAside';
export function BriefPage({ id }: { id: string }) {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    actions = useBriefActions(),
    brief = store.data.briefs.find((b) => b.id === id),
    [editing, setEditing] = useState(false),
    [text, setText] = useState(brief?.text ?? '');
  if (!brief)
    return (
      <div className="empty-state">
        <h2>brief not here</h2>
        <Button onClick={() => nav.open('/dump')}>back to dump</Button>
      </div>
    );
  const project = store.data.projects.find((p) => p.id === brief.project_id),
    waiting = store.data.questions.filter((q) => q.brief_id === id && !q.answered_at && !q.dismissed_at);
  const save = async () => {
    if (!text.trim()) {
      setText(brief.text);
      setEditing(false);
      return;
    }
    await store.mutate('briefs', 'update', { id, text: text.trim() });
    setEditing(false);
  };
  return (
    <div className="brief-detail">
      <main className="brief-main">
        <header className="brief-top">
          <div className="row spread">
            <button
              className="text-button mono muted"
              onClick={() => (project ? nav.open('/projects/' + project.id, project.name) : nav.open('/inbox'))}
            >
              {project?.name ?? 'to brief'} <Icon name="next" size={12} />
            </button>
            <IconButton name="more" label="brief options" onClick={() => actions.menu([brief])} />
          </div>
          {editing ? (
            <textarea
              className="thought-edit"
              aria-label="edit thought"
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              onBlur={() => void save().catch(ui.report)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void save().catch(ui.report);
                }
                if (e.key === 'Escape') {
                  setText(brief.text);
                  setEditing(false);
                }
              }}
            />
          ) : (
            <h1
              className="thought"
              tabIndex={0}
              onClick={() => setEditing(true)}
              onKeyDown={(e) => {
                if (e.key === 'e' || e.key === 'Enter') setEditing(true);
              }}
            >
              {brief.text}
            </h1>
          )}
          <div className="chips properties">
            <button
              className={'chip ' + (brief.state === 'blocked' ? 'amber' : '')}
              onClick={() => actions.setState([brief])}
            >
              {stateLabels[brief.state]}
              <Icon name="down" size={12} />
            </button>
            <button
              className="chip"
              onClick={() =>
                ui.menu(
                  'kind',
                  ['glitch', 'removal', 'idea', 'question', 'research', 'copy', 'design'].map((kind) => ({
                    label: kind,
                    action: () => actions.update([brief], { kind }),
                  })),
                )
              }
            >
              <KindGlyph kind={brief.kind} />
              {brief.kind}
            </button>
            <button
              className={'chip ' + (brief.importance === 'high' ? 'amber' : '')}
              onClick={() =>
                ui.menu(
                  'importance',
                  ['low', 'normal', 'high'].map((importance) => ({
                    label: importance,
                    action: () => actions.update([brief], { importance }),
                  })),
                )
              }
            >
              {brief.importance}
            </button>
            <button className="chip" onClick={() => actions.file([brief])}>
              {project?.name ?? 'to brief'}
              <Icon name="down" size={12} />
            </button>
          </div>
          <Media brief={brief} />
          {waiting.length > 0 ? (
            <div className="waiting-line">
              <span className="amber">
                {waiting[0].agent ?? 'agent'} asks · {waiting.length} question{waiting.length === 1 ? '' : 's'}
              </span>
              <Button onClick={() => actions.answer(brief)}>
                answer <kbd>a</kbd>
              </Button>
            </div>
          ) : (
            <div className="brief-action">
              <Button tone="live" icon="send" onClick={() => actions.send([brief])}>
                send to agent
              </Button>
              <span className="mono muted">
                {brief.agent ?? 'you'} · {age(brief.created_at)}
              </span>
            </div>
          )}
        </header>
        <BriefThread brief={brief} />
      </main>
      <BriefAside brief={brief} />
    </div>
  );
}
