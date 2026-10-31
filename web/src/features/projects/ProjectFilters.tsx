import { kinds, stateLabels } from '@brief/core';
import { useUI } from '../../ui/UI';
import { Icon } from '../../ui/Icon';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
import type { ProjectFilters as Filters } from './projectGroups';
export function ProjectFilters({
  value,
  change,
  agents,
}: {
  value: Filters;
  change: (next: Filters) => void;
  agents: string[];
}) {
  const ui = useUI();
  const toggle = (key: keyof Filters, item: string) =>
    change({
      ...value,
      [key]: value[key].includes(item) ? value[key].filter((v) => v !== item) : [...value[key], item],
    });
  const label = (key: keyof Filters, item: string) =>
    key === 'states' ? (item === 'back' ? 'back' : stateLabels[item as keyof typeof stateLabels]) : item;
  const options = {
    kinds: [...kinds],
    states: ['blocked', 'doing', 'back', 'open', 'done', 'parked'],
    agents: [...new Set(['you', ...agents])],
  };
  return (
    <div className="chips project-filters">
      <button
        className="chip"
        aria-label="filter briefs"
        onClick={() =>
          ui.menu(
            'filter',
            (['kinds', 'states', 'agents'] as const).map((key) => ({
              label: key,
              items: options[key].map((item) => ({
                label: label(key, item),
                detail: value[key].includes(item) ? '✓' : undefined,
                action: () => toggle(key, item),
              })),
            })),
          )
        }
      >
        <PrototypeIcon name="funnel" size={16} />
      </button>
      {(['kinds', 'states', 'agents'] as const).flatMap((key) =>
        value[key].map((item) => (
          <button
            key={key + item}
            className="chip picked"
            aria-label={'remove ' + label(key, item) + ' filter'}
            onClick={() => toggle(key, item)}
          >
            {label(key, item)}
            <Icon name="close" size={12} />
          </button>
        )),
      )}
    </div>
  );
}
