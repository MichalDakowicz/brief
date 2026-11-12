import { briefAgentPrompt, kinds, stateLabels, type Brief, type Change, type State } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useNavigation } from '../../navigation/Navigation';
import { FileDialog } from './FileDialog';
import { AnswerDialog } from './AnswerDialog';
import { briefCopyText } from './briefCopyText';
import { acknowledgeBriefDebriefs } from './briefStateChanges';
import { useExport } from './useExport';
export function useBriefActions() {
  const exportFiles = useExport();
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
      variant: 'filing',
      body: <FileDialog briefs={briefs} />,
    });
  const answer = (brief: Brief, questionId?: string) =>
    ui.dialog({
      title: brief.text,
      variant: 'answer',
      body: <AnswerDialog brief={brief} initialQuestionId={questionId} />,
    });
  const copy = async (briefs: Brief[]) => {
    await navigator.clipboard.writeText(briefCopyText(briefs, store.data));
    ui.toast('copied');
  };
  const copyPrompt = async (briefs: Brief[]) => {
    const prompt = briefAgentPrompt(briefs, store.data.projects);
    if (!prompt) return;
    try {
      await navigator.clipboard.writeText(prompt);
      ui.toast('prompt copied · paste it into an agent with Brief MCP');
    } catch (error) {
      ui.report(error);
    }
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
        action: async () => {
          const changes: Change[] = [
            ...briefs.map((brief): Change => ({
              table: 'briefs',
              verb: 'update',
              row: { id: brief.id, state, agent: null },
            })),
            ...acknowledgeBriefDebriefs(
              store.data,
              briefs.map((b) => b.id),
              new Date().toISOString(),
            ),
          ];
          const restore: Change[] = changes.map((change) => {
            const before = store.data[change.table].find((row) => row.id === change.row.id)!;
            return {
              ...change,
              row: Object.fromEntries(Object.keys(change.row).map((key) => [key, before[key as keyof typeof before]])),
            };
          });
          await store.transact(changes);
          ui.toast(stateLabels[state], () => void store.transact(restore));
        },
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
        { label: 'copy a prompt', icon: 'copy', action: () => copyPrompt(briefs) },
        { label: 'copy with notes', icon: 'copy', action: () => copy(briefs) },
        { label: 'export…', icon: 'doc', action: () => exportFiles({ type: 'briefs', ids: briefs.map(brief => brief.id) }) },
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
    copyPrompt,
    drop,
    setState,
    menu,
    send: (briefs: Brief[]) =>
      nav.open('/chats/new?briefs=' + briefs.map((b) => b.id).join(','), 'new chat', { beside: true }),
    changes: (changes: Change[]) => store.transact(changes),
  };
}
