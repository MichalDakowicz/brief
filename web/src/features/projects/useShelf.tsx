import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useDraft } from '../../lib/useDraft';
import { NameDialog } from './NameDialog';
export function useShelf() {
  const store = useStore(),
    ui = useUI(),
    [picked, setPicked] = useDraft('brief-web:' + store.userId + ':shelf', '');
  const shelf = store.data.shelves.find((s) => s.id === picked) ?? store.data.shelves[0];
  const menu = () =>
    ui.menu('shelves', [
      ...store.data.shelves.map((s) => ({
        label: s.name,
        detail: String(store.data.projects.filter((p) => p.shelf_id === s.id).length),
        action: () => setPicked(s.id),
      })),
      {
        label: 'rename this shelf',
        disabled: !shelf,
        action: () =>
          ui.dialog({
            title: 'rename shelf',
            body: (
              <NameDialog
                initial={shelf?.name ?? ''}
                save={(name) => store.mutate('shelves', 'update', { id: shelf?.id, name })}
              />
            ),
          }),
      },
      {
        label: 'new shelf',
        icon: 'plus',
        action: () =>
          ui.dialog({
            title: 'new shelf',
            body: (
              <NameDialog
                save={(name) =>
                  store.mutate('shelves', 'upsert', {
                    id: crypto.randomUUID(),
                    name,
                    position: store.data.shelves.length,
                  })
                }
              />
            ),
          }),
      },
    ]);
  return { id: shelf?.id, name: shelf?.name ?? 'shelves', menu };
}
