import { briefLane, stateLabels, type State, type Brief } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { Icon, KindGlyph } from '../../ui/Icon';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
import { useBriefActions } from './useBriefActions';
export function BriefProperties({ brief }: { brief: Brief }) {
  const store = useStore(),
    ui = useUI(),
    actions = useBriefActions();
  const lane = store.data.questions.some(
    (question) => question.brief_id === brief.id && !question.answered_at && !question.dismissed_at,
  )
    ? 'blocked'
    : briefLane(brief, store.data);
  return (
    <div className="chips properties">
      <button
        className={'chip ' + (brief.state === 'blocked' ? 'amber' : '')}
        onClick={() => actions.setState([brief])}
      >
        <PrototypeIcon
          name={
            (
              {
                blocked: 'fail',
                doing: 'arcs',
                back: 'back',
                open: 'circ',
                done: 'check',
                parked: 'park',
              } as Record<string, string>
            )[lane]
          }
          size={15}
        />
        {lane === 'back' ? 'back' : stateLabels[lane as State]}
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
        {brief.importance !== 'normal' && (
          <PrototypeIcon source="brief" name={brief.importance === 'high' ? 'imp-hi' : 'imp-lo'} size={15} />
        )}
        {brief.importance}
        <Icon name="down" size={12} />
      </button>
    </div>
  );
}
