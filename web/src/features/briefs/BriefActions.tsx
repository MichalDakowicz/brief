import { briefLane, linkedChats, type Brief } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useNavigation } from '../../navigation/Navigation';
import { useBriefActions } from './useBriefActions';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
import { finishBriefPlan } from './threadPlan';
export function BriefActions({ brief, edit, picture }: { brief: Brief; edit: () => void; picture: () => void }) {
  const store = useStore(),
    ui = useUI(),
    nav = useNavigation(),
    actions = useBriefActions(),
    lane = store.data.questions.some(
      (question) => question.brief_id === brief.id && !question.answered_at && !question.dismissed_at,
    )
      ? 'blocked'
      : briefLane(brief, store.data),
    chats = linkedChats(brief.id, store.data),
    chat = chats.find((c) => c.state === 'running') ?? chats[0],
    waiting = store.data.questions.filter((q) => q.brief_id === brief.id && !q.answered_at && !q.dismissed_at);
  const icon = (
    { blocked: 'fail', doing: 'arcs', back: 'back', done: 'check', open: 'circ', parked: 'park' } as Record<
      string,
      string
    >
  )[lane];
  const done = () => {
    try {
      void store.transact(finishBriefPlan(store.data, brief.id, new Date().toISOString())).catch(ui.report);
    } catch (error) {
      ui.report(error);
    }
  };
  const openChat = (beside = false) => {
    if (chat) nav.open('/chats/' + chat.id, chat.title, { beside });
    else actions.send([brief]);
  };
  if (lane === 'open' || lane === 'parked')
    return (
      <div className="brief-actions-source">
        <button className="brief-send" onClick={() => actions.send([brief])}>
          <PrototypeIcon source="brief" name="desk" size={20} />
          send to agent
        </button>
        <button
          className="brief-action-circle"
          aria-label="copy a prompt"
          onClick={() => void actions.copyPrompt([brief])}
        >
          <PrototypeIcon source="brief" name="copyi" size={20} />
        </button>
        <button className="brief-action-circle" aria-label="edit the wording" onClick={edit}>
          <PrototypeIcon source="brief" name="pen" size={20} />
        </button>
        <button className="brief-action-circle" aria-label="add a picture" onClick={picture}>
          <PrototypeIcon source="brief" name="image" size={20} />
        </button>
      </div>
    );
  return (
    <div className={'brief-status-strip ' + (waiting.length ? 'amber' : lane === 'back' ? 'returned' : '')}>
      <span className="brief-strip-symbol">
        <PrototypeIcon name={icon} size={15} />
      </span>
      <span className="brief-strip-text">
        {waiting.length ? (
          `${waiting[0].agent ?? 'agent'} asks · ${waiting.length} question${waiting.length === 1 ? '' : 's'}`
        ) : lane === 'doing' ? (
          chat ? (
            <>
              <b>{chat.agent}</b> · {chat.step ?? 'on it'}
            </>
          ) : (
            <>
              <b>you</b>'re on it · no agent
            </>
          )
        ) : lane === 'back' ? (
          `a debrief back · ${chat?.agent ?? brief.agent ?? 'agent'}`
        ) : lane === 'blocked' ? (
          'needs you'
        ) : (
          'done'
        )}
      </span>
      {waiting.length ? (
        <button className="amber-button" onClick={() => actions.answer(brief)}>
          answer <kbd>a</kbd>
        </button>
      ) : lane === 'doing' ? (
        chat ? (
          <>
            <button aria-label="open chat beside" onClick={() => openChat(true)}>
              <PrototypeIcon name="v-board" size={16} />
            </button>
            <button onClick={() => openChat()}>chat</button>
          </>
        ) : (
          <>
            <button onClick={() => actions.send([brief])}>send to agent</button>
            <button className="lime-button" onClick={done}>
              done
            </button>
          </>
        )
      ) : lane === 'back' ? (
        <>
          <button
            onClick={(e) =>
              e.currentTarget.closest('.brief-detail')?.querySelector('.debrief')?.scrollIntoView({ block: 'center' })
            }
          >
            read
          </button>
          <button className="lime-button" onClick={done}>
            done
          </button>
        </>
      ) : lane === 'blocked' ? (
        <button onClick={() => actions.setState([brief])}>set state</button>
      ) : (
        <button
          onClick={() => void actions.update([brief], { state: 'open', archived: false }, 'reopened').catch(ui.report)}
        >
          reopen
        </button>
      )}
    </div>
  );
}
