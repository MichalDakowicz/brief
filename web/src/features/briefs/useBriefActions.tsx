import { kinds, stateLabels, type Brief, type Change, type State } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useNavigation } from '../../navigation/Navigation';
import { FileDialog } from './FileDialog';
import { AnswerDialog } from './AnswerDialog';
export function useBriefActions() {
  const store = useStore(),
    ui = useUI(),
    nav = useNavigation();
  const update = async (briefs: Brief[], patch: Record<string, unknown>, text?: string) => {
    await store.transact(
      briefs.map((b) => ({
        table: 'briefs',
        verb: 'update',
        row: { id: b.id, ...patch },
      })),
    );
    if (text) ui.toast(text);
  };
  const file = (briefs: Brief[]) =>
    ui.dialog({
      title: 'file it',
      wide: true,
      body: <FileDialog briefs={briefs} />,
    });
  const answer = (brief: Brief) =>
    ui.dialog({
      title: 'answer',
      wide: true,
      body: <AnswerDialog brief={brief} />,
    });
  const copy = async (briefs: Brief[]) => {
    await navigator.clipboard.writeText(
      briefs
        .map((b) =>
          [
            b.text,
            ...store.data.brief_lines
              .filter((l) => l.brief_id === b.id)
              .sort((a, b) => a.position - b.position)
              .map((l) => '  ' + l.text),
          ].join('\n'),
        )
        .join('\n\n'),
    );
    ui.toast('copied');
  };
  const drop = async (briefs: Brief[]) => {
    if (
      !(await ui.confirm(
        briefs.length === 1 ? 'drop this brief?' : 'drop ' + briefs.length + ' briefs?',
        briefs.length === 1
          ? '“' + briefs[0].text + '” goes for good once the undo runs out.'
          : 'these briefs go for good once the undo runs out.',
      ))
    )
      return;
    const undo = await store.defer(
      briefs.map((b) => ({
        table: 'briefs',
        verb: 'delete',
        row: { id: b.id },
      })),
    );
    ui.toast('dropped ' + briefs.length + (briefs.length === 1 ? ' brief' : ' briefs'), undo);
  };
  const setState = (briefs: Brief[]) => {
    const waiting = store.data.questions.some(
      (q) => briefs.some((b) => b.id === q.brief_id) && !q.answered_at && !q.dismissed_at,
    );
    ui.menu(
      'set state',
      (['open', 'doing', 'done', 'parked'] as State[]).map((state) => ({
        label: stateLabels[state],
        disabled: waiting,
        detail: waiting ? 'answer questions first' : undefined,
        action: () => update(briefs, { state, agent: null }),
      })),
    );
  };
  const menu = (briefs: Brief[], point?: { x: number; y: number }) => {
    const first = briefs[0];
    ui.menu(
      briefs.length === 1 ? first.text : briefs.length + ' briefs',
      [
        {
          label: 'open',
          detail: 'enter',
          icon: 'arrow',
          action: () => nav.open('/brief/' + first.id, first.text),
        },
        {
          label: 'open beside',
          detail: 'ctrl enter',
          icon: 'split',
          action: () => nav.open('/brief/' + first.id, first.text, { beside: true }),
        },
        {
          label: 'send to agent',
          icon: 'send',
          action: () =>
            nav.open('/chats/new?briefs=' + briefs.map((b) => b.id).join(','), 'new chat', { beside: true }),
        },
        {
          label: 'move to a project',
          icon: 'projects',
          action: () => file(briefs),
        },
        {
          label: 'set kind',
          items: kinds.map((kind) => ({
            label: kind,
            action: () => update(briefs, { kind }),
          })),
        },
        { label: 'set state', action: () => setState(briefs) },
        {
          label: 'importance',
          items: ['low', 'normal', 'high'].map((importance) => ({
            label: importance,
            action: () => update(briefs, { importance }),
          })),
        },
        { label: 'copy with notes', icon: 'copy', action: () => copy(briefs) },
        {
          label: 'copy a link',
          detail: 'ctrl shift c',
          icon: 'link',
          action: async () => {
            await navigator.clipboard.writeText(location.origin + '/brief/' + first.id);
            ui.toast('link copied');
          },
        },
        {
          label: first.archived ? 'bring back' : 'archive',
          icon: 'archive',
          action: async () => {
            await update(briefs, { archived: !first.archived });
            ui.toast(
              first.archived ? 'brought back' : 'archived',
              () => void update(briefs, { archived: first.archived }),
            );
          },
        },
        {
          label: 'drop',
          detail: 'del',
          icon: 'drop',
          danger: true,
          action: () => drop(briefs),
        },
      ],
      point,
    );
  };
  return {
    update,
    file,
    answer,
    copy,
    drop,
    setState,
    menu,
    send: (briefs: Brief[]) =>
      nav.open('/chats/new?briefs=' + briefs.map((b) => b.id).join(','), 'new chat', { beside: true }),
    changes: (changes: Change[]) => store.transact(changes),
  };
}
