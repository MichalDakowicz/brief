import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useDraft } from '../../lib/useDraft';
import { NameDialog } from './NameDialog';
export function useShelf() {
  const store = useStore(),
    ui = useUI(),
    [picked, setPicked] = useDraft('brief-web:' + store.userId + ':shelf', '');
  const shelf = store.data.shelves.find((s) => s.id === picked) ?? store.data.shelves[0],
    all = picked === '__every_shelf__';
  const menu = () =>
    ui.menu('shelves', [
      {
        label: 'every shelf',
        icon: 'folder',
        checked: all,
        detail: String(store.data.projects.length),
        action: () => setPicked('__every_shelf__'),
      },
      ...store.data.shelves
        .slice()
        .sort((a, b) => a.position - b.position)
        .map((s, index) => ({
          label: s.name,
          icon: 'folder',
          checked: !all && s.id === shelf?.id,
          separatorBefore: index === 0,
          detail: String(store.data.projects.filter((p) => p.shelf_id === s.id).length),
          action: () => setPicked(s.id),
        })),
    ]);
  const manage = () =>
    ui.menu('shelves', [
      {
        label: 'rename this shelf',
        disabled: !shelf || all,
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
                    position: Math.max(-1, ...store.data.shelves.map((s) => s.position)) + 1,
                  })
                }
              />
            ),
          }),
      },
    ]);
  const step = (direction: number) => {
    const ids = [
        '__every_shelf__',
        ...store.data.shelves
          .slice()
          .sort((a, b) => a.position - b.position)
          .map((s) => s.id),
      ],
      at = ids.indexOf(all ? '__every_shelf__' : (shelf?.id ?? ''));
    setPicked(ids[(at + direction + ids.length) % ids.length]);
  };
  return {
    id: all ? undefined : shelf?.id,
    all,
    name: all ? 'every shelf' : (shelf?.name ?? 'shelves'),
    menu,
    manage,
    step,
    pick: setPicked,
  };
}
