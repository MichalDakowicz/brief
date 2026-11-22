import { age, briefLane, briefStateLabel, linkedChats, waitingBriefQuestions, type Brief } from '@brief/core';
import { BriefAnswerAction, noteCountLabel, ProjectDebriefAction } from '@brief/ui';
import type { MouseEvent, MouseEventHandler } from 'react';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { Icon, KindGlyph } from '../../ui/Icon';
import { useBriefActions } from './useBriefActions';
import { useBriefArrival } from './useBriefArrival';
import { PrototypeIcon } from '../../ui/PrototypeIcon';

export function ProjectDebriefButton({ label, accessibleLabel, onClick }: {
  label: string; accessibleLabel: string; onClick: MouseEventHandler<HTMLButtonElement>;
}) {
  return <button className="project-debrief" aria-label={accessibleLabel} onClick={onClick}>{label}</button>;
}

export function BriefAnswerButton({ optionCount, questionCount, onPress }: { optionCount: number; questionCount?: number; onPress: () => void }) {
  return <BriefAnswerAction optionCount={optionCount} questionCount={questionCount} onPress={onPress} render={({ label, accessibleLabel, onPress: press }) => (
    <button className="text-button amber" aria-label={accessibleLabel} onClick={(event) => {
      event.stopPropagation();
      press();
    }}>{label} <kbd>a</kbd></button>
  )} />;
}

export function BriefRow({
  brief,
  picked = false,
  onPick,
  file = false,
  recent = false,
  dragIds,
  onReorder,
  onMenu,
  actionBriefs,
  projectContext = false,
  showState = false,
  inbox = false,
  onFile,
  tabIndex = 0,
}: {
  brief: Brief;
  picked?: boolean;
  onPick?: (event: MouseEvent) => void;
  file?: boolean;
  recent?: boolean;
  dragIds?: string[];
  onReorder?: (ids: string[]) => void;
  onMenu?: (point?: { x: number; y: number }) => void;
  actionBriefs?: Brief[];
  projectContext?: boolean;
  showState?: boolean;
  inbox?: boolean;
  onFile?: (briefs: Brief[]) => void;
  tabIndex?: number;
}) {
  const store = useStore(),
    fresh = useBriefArrival(recent || inbox, brief.created_at),
    nav = useNavigation(),
    actions = useBriefActions(),
    project = store.data.projects.find((p) => p.id === brief.project_id),
    notes = store.data.brief_lines.filter((l) => l.brief_id === brief.id).length,
    questions = waitingBriefQuestions(store.data.questions, brief.id),
    question = questions[0];
  const laneLabel = briefStateLabel(brief, briefLane(brief, store.data));
  const chat = linkedChats(brief.id, store.data)[0],
    targets = actionBriefs ?? [brief];
  const open = (beside = false, newTab = false) =>
    nav.open('/brief/' + brief.id, brief.text, {
      beside,
      newTab,
      follow: chat ? { path: '/chats/' + chat.id, label: chat.title } : undefined,
    });
  return (
    <div
      className={
        'brief-row ' +
        (picked ? 'picked ' : '') +
        (question && !recent ? 'waiting ' : '') +
        (chat?.state === 'running' ? 'working ' : '') +
        (recent ? ' recent' + (fresh ? ' fresh' : '') : '') +
        (inbox ? ' inbox-row' + (fresh ? ' fresh' : '') : '')
      }
      data-brief-id={brief.id}
      role="option"
      aria-selected={picked}
      aria-label={brief.text + ', ' + brief.kind + ', ' + (project?.name ?? 'to brief') + ', ' + laneLabel}
      tabIndex={tabIndex}
      draggable={!(inbox && question)}
      data-needs-answer={(inbox && !!question) || undefined}
      onDragStart={(e) => {
        e.dataTransfer.setData('application/brief', JSON.stringify(dragIds ?? [brief.id]));
        e.dataTransfer.effectAllowed = 'move';
        e.currentTarget.classList.add('dragging');
      }}
      onDragEnd={(e) => e.currentTarget.classList.remove('dragging')}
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
          try {
            const parsed: unknown = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.every((id) => typeof id === 'string')) onReorder(parsed);
          } catch {
            /* Ignore foreign or malformed drag payloads. */
          }
        }
      }}
      onClick={(e) => {
        if (inbox && (e.ctrlKey || e.metaKey) && !e.shiftKey) {
          open(false, true);
          return;
        }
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
        if (onMenu) onMenu({ x: e.clientX, y: e.clientY });
        else actions.menu([brief], { x: e.clientX, y: e.clientY });
      }}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter') {
          e.preventDefault();
          open(e.ctrlKey || e.metaKey);
        }
        if (e.key === 'Delete') {
          e.preventDefault();
          void actions.drop(targets);
        }
        if (e.key.toLowerCase() === 'x' && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          onPick?.(e as unknown as MouseEvent);
        }
        if (e.key.toLowerCase() === 's' && !e.ctrlKey && !e.metaKey) actions.setState(targets);
        if (e.key.toLowerCase() === 'a' && !e.ctrlKey && !e.metaKey && question) actions.answer(brief);
        if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) {
          e.preventDefault();
          const r = e.currentTarget.getBoundingClientRect();
          if (onMenu) onMenu({ x: r.left, y: r.bottom + 6 });
          else actions.menu([brief], { x: r.left, y: r.bottom + 6 });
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
        {projectContext && !recent && chat?.state === 'done' && (
          <ProjectDebriefAction available={Boolean(chat.debrief && !chat.debrief_read_at)} render={(copy) => (
            <ProjectDebriefButton {...copy} onClick={(event) => {
              event.stopPropagation();
              nav.open('/chats/' + chat.id, chat.title, { beside: true });
            }} />
          )} />
        )}
        {question && !recent ? (
          <p className="question-preview">
            {question.agent ?? 'agent'} asks: {question.question}
          </p>
        ) : null}
        <div className="brief-meta">
          {inbox && question ? (project?.name ?? 'to brief') : null}
          {!(inbox && question) && (
            <>
              {showState && (
                <span className="card-state">
                  {laneLabel} ·{' '}
                </span>
              )}
              {!recent && brief.importance !== 'normal' && <span className={brief.importance === 'high' ? 'amber' : undefined}>{brief.importance} · </span>}
              {!projectContext && !inbox && <>{project?.name ?? 'to brief'} · </>}
              {!recent && (brief.agent ? brief.agent + ' · ' : brief.state === 'doing' ? 'you · ' : '')}
              {age(brief.created_at)}
              {!recent && notes > 0 && ' · ' + noteCountLabel(notes)}
            </>
          )}
        </div>
        {!recent && chat?.state === 'running' && chat.step && <div className="run-step">› {chat.step}</div>}
        {question && !recent && (
          <BriefAnswerButton optionCount={question.options.length} questionCount={questions.length} onPress={() => actions.answer(brief)} />
        )}
      </div>
      {!inbox && (
        <div className="row-actions">
          <button
            title="send to agent"
            aria-label="send to agent"
            onClick={(e) => {
              e.stopPropagation();
              actions.send(targets);
            }}
          >
            {recent ? <PrototypeIcon source="capture" name="desk" size={16} /> : <Icon name="send" size={16} />}
          </button>
          <button
            title={recent ? 'copy with notes' : 'set state'}
            aria-label={recent ? 'copy with notes' : 'set state'}
            onClick={(e) => {
              e.stopPropagation();
              if (recent) void actions.copy(targets);
              else actions.setState(targets);
            }}
          >
            <Icon name={recent ? 'copy' : 'down'} size={16} />
          </button>
          <button
            aria-label="brief options"
            onClick={(e) => {
              e.stopPropagation();
              if (onMenu) onMenu({ x: e.clientX, y: e.clientY });
              else actions.menu(targets, { x: e.clientX, y: e.clientY });
            }}
          >
            <Icon name="more" size={18} />
          </button>
        </div>
      )}
      {inbox && !question && (
        <div className="inbox-row-actions">
          <div className="inbox-hover-actions">
            <button
              aria-label="open brief"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                open();
              }}
            >
              <PrototypeIcon source="inbox" name="ext" size={14} />
            </button>
            <button
              aria-label="brief options"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onMenu?.({ x: e.clientX, y: e.clientY });
              }}
            >
              <PrototypeIcon source="inbox" name="more" size={15} />
            </button>
          </div>
          <button
            className="file-pill"
            onClick={(e) => {
              e.stopPropagation();
              (onFile ?? actions.file)(targets);
            }}
          >
            <PrototypeIcon source="inbox" name="fileto" size={15} />
            file
          </button>
        </div>
      )}
      {file && !inbox && (
        <button
          className="chip file-pill"
          onClick={(e) => {
            e.stopPropagation();
            actions.file(targets);
          }}
        >
          file
        </button>
      )}
    </div>
  );
}
