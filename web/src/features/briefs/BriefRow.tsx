import { age, linkedChats, type Brief } from '@brief/core';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { Icon, KindGlyph } from '../../ui/Icon';
import { useBriefActions } from './useBriefActions';
import type { MouseEvent } from 'react';
export function BriefRow({
  brief,
  picked = false,
  onPick,
  file = false,
  recent = false,
  dragIds,
  onReorder,
}: {
  brief: Brief;
  picked?: boolean;
  onPick?: (event: MouseEvent) => void;
  file?: boolean;
  recent?: boolean;
  dragIds?: string[];
  onReorder?: (ids: string[]) => void;
}) {
  const store = useStore(),
    nav = useNavigation(),
    actions = useBriefActions(),
    project = store.data.projects.find((p) => p.id === brief.project_id),
    notes = store.data.brief_lines.filter((l) => l.brief_id === brief.id).length,
    question = store.data.questions.find((q) => q.brief_id === brief.id && !q.answered_at && !q.dismissed_at);
  const chat = linkedChats(brief.id, store.data)[0];
  const open = (beside = false, newTab = false) =>
    nav.open('/brief/' + brief.id, brief.text, {
      beside,
      newTab,
      follow: chat ? { path: '/chats/' + chat.id, label: chat.title } : undefined,
    });
  return (
    <div
      className={
        'brief-row ' + (picked ? 'picked ' : '') + (question && !recent ? 'waiting' : '') + (recent ? ' recent' : '')
      }
      data-brief-id={brief.id}
      role="option"
      aria-selected={picked}
      aria-label={brief.text + ', ' + brief.state + ', ' + (project?.name ?? 'to brief')}
      tabIndex={0}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('application/brief', JSON.stringify(dragIds ?? [brief.id]));
        e.dataTransfer.effectAllowed = 'move';
      }}
      onDragOver={(e) => {
        if (onReorder && e.dataTransfer.types.includes('application/brief')) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onDrop={(e) => {
        const raw = e.dataTransfer.getData('application/brief');
        if (onReorder && raw) {
          e.preventDefault();
          e.stopPropagation();
          onReorder(JSON.parse(raw));
        }
      }}
      onClick={(e) => {
        if (e.shiftKey || e.ctrlKey || e.metaKey) {
          onPick?.(e);
          return;
        }
        open();
      }}
      onAuxClick={(e) => {
        if (e.button === 1) {
          e.preventDefault();
          open(false, true);
        }
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        actions.menu([brief], { x: e.clientX, y: e.clientY });
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          open(e.ctrlKey || e.metaKey);
        }
        if (e.key === 'Delete') {
          e.preventDefault();
          void actions.drop([brief]);
        }
        if (e.key === 'x') {
          e.preventDefault();
          onPick?.(e as unknown as MouseEvent);
        }
        if (e.key === 's') actions.setState([brief]);
        if (e.key === 'a' && question) actions.answer(brief);
        if (e.key === 'F10' && e.shiftKey) {
          e.preventDefault();
          const r = e.currentTarget.getBoundingClientRect();
          actions.menu([brief], { x: r.left, y: r.bottom + 6 });
        }
      }}
    >
      <div className="brief-gutter">
        <span className="kind-glyph">
          <KindGlyph kind={brief.kind} />
        </span>
        <button
          className="pick-box"
          tabIndex={-1}
          aria-label={picked ? 'unpick brief' : 'pick brief'}
          onClick={(e) => {
            e.stopPropagation();
            onPick?.(e);
          }}
        >
          {picked && <Icon name="check" size={12} />}
        </button>
      </div>
      <div className="brief-copy">
        <span className="brief-title">{brief.text}</span>
        {question && !recent ? (
          <p className="question-preview">
            {question.agent ?? 'agent'} asks: {question.question}
          </p>
        ) : null}
        <div className="brief-meta">
          {!recent && brief.importance === 'high' && <span className="amber">high · </span>}
          {project?.name ?? 'to brief'} · {!recent && brief.agent && brief.agent + ' · '}
          {age(brief.created_at)}
          {!recent && notes > 0 && ' · ' + notes + ' notes'}
        </div>
        {!recent && chat?.state === 'running' && chat.step && <div className="run-step">› {chat.step}</div>}
        {question && !recent && (
          <button
            className="text-button amber"
            onClick={(e) => {
              e.stopPropagation();
              actions.answer(brief);
            }}
          >
            {question.options.length} choices <kbd>a</kbd>
          </button>
        )}
      </div>
      <div className="row-actions">
        <button
          title="send to agent"
          aria-label="send to agent"
          onClick={(e) => {
            e.stopPropagation();
            actions.send([brief]);
          }}
        >
          <Icon name="send" size={16} />
        </button>
        <button
          title={recent ? 'copy with notes' : 'set state'}
          aria-label={recent ? 'copy with notes' : 'set state'}
          onClick={(e) => {
            e.stopPropagation();
            if (recent) void actions.copy([brief]);
            else actions.setState([brief]);
          }}
        >
          <Icon name={recent ? 'copy' : 'down'} size={16} />
        </button>
        <button
          aria-label="brief options"
          onClick={(e) => {
            e.stopPropagation();
            actions.menu([brief], { x: e.clientX, y: e.clientY });
          }}
        >
          <Icon name="more" size={18} />
        </button>
      </div>
      {file && (
        <button
          className="chip file-pill"
          onClick={(e) => {
            e.stopPropagation();
            actions.file([brief]);
          }}
        >
          file
        </button>
      )}
    </div>
  );
}
