import { useUI } from '../../ui/UI';
import { Icon } from '../../ui/Icon';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
export function ProjectView({
  view,
  change,
  boardBy,
  groupBy,
}: {
  view: string;
  change: (view: string) => void;
  boardBy: string;
  groupBy: (value: 'state' | 'kind') => void;
}) {
  const ui = useUI();
  return (
    <>
      <button
        className="chip"
        aria-label={'view: ' + view}
        onClick={() =>
          ui.menu(
            'view',
            ['state', 'kind', 'days', 'board'].map((value) => ({
              label: value === 'state' ? 'states' : value === 'kind' ? 'kinds' : value,
              detail: value === view ? '✓' : undefined,
              action: () => change(value),
            })),
          )
        }
      >
        <PrototypeIcon name={'v-' + view} size={16} />
        {view}
        <Icon name="down" size={14} />
      </button>
      {view === 'board' && (
        <div className="segments" aria-label="board grouping">
          <button
            aria-pressed={boardBy === 'state'}
            className={boardBy === 'state' ? 'active' : ''}
            onClick={() => groupBy('state')}
          >
            states
          </button>
          <button
            aria-pressed={boardBy === 'kind'}
            className={boardBy === 'kind' ? 'active' : ''}
            onClick={() => groupBy('kind')}
          >
            kinds
          </button>
        </div>
      )}
    </>
  );
}
