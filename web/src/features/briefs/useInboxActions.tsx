import type { Brief } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useNavigation } from '../../navigation/Navigation';
import { useBriefActions } from './useBriefActions';
import { inboxFileTargets, pendingQuestion } from './inboxGroups';
export function useInboxActions() {
  const store = useStore(),
    ui = useUI(),
    nav = useNavigation(),
    actions = useBriefActions();
  const file = (briefs: Brief[]) => {
    const eligible = inboxFileTargets(store.data, briefs);
    if (!eligible.length) {
      ui.toast('answer these briefs first');
      return;
    }
    actions.file(eligible);
    if (eligible.length < briefs.length) ui.toast('questions stay waiting · filing ' + eligible.length);
  };
  const menu = (briefs: Brief[], point?: { x: number; y: number }) => {
    const brief = briefs[0];
    if (!brief) return;
    ui.menu(
      briefs.length === 1 ? brief.text : briefs.length + ' briefs',
      [
        { label: 'open', detail: 'enter', action: () => nav.open('/brief/' + brief.id, brief.text) },
        { label: 'open in a new tab', action: () => nav.open('/brief/' + brief.id, brief.text, { newTab: true }) },
        {
          label: 'open beside',
          detail: 'ctrl enter',
          action: () => nav.open('/brief/' + brief.id, brief.text, { beside: true }),
        },
        ...(pendingQuestion(store.data, brief.id) && briefs.length === 1
          ? [{ label: 'answer', detail: 'a', action: () => actions.answer(brief) }]
          : [{ label: 'file', detail: 'f', action: () => file(briefs) }]),
        { label: 'drop', detail: 'del', danger: true, separatorBefore: true, action: () => actions.drop(briefs) },
      ],
      point,
    );
  };
  return { ...actions, file, menu };
}
