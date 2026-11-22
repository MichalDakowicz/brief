import { useEffect, useState } from 'react';
import { InboxEmptyState, inboxSorts, visual } from '@brief/ui';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useNavigation } from '../../navigation/Navigation';
import { BriefList } from './BriefList';
import { BriefSelection } from './BriefSelection';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
import { useDraft } from '../../lib/useDraft';
import { inboxGroups } from './inboxGroups';
import { useInboxActions } from './useInboxActions';
import { useInboxDrag } from './useInboxDrag';
import { useProjectMotion } from '../projects/useProjectMotion';
import { useInboxFocus } from './useInboxFocus';

export function Inbox() {
  const store = useStore(),
    ui = useUI(),
    nav = useNavigation(),
    actions = useInboxActions();
  const [sort, setSort] = useDraft('brief-web:' + store.userId + ':inbox-sort', 'newest first');
  const [today, setToday] = useState(() => new Date());
  const { waiting, unfiled, groups, approvals } = inboxGroups(store.data, sort, today);
  const rows = [...waiting, ...groups.flatMap((g) => g.briefs)];
  const count = waiting.length + unfiled.length + approvals.length;
  const drag = useInboxDrag();
  const motion = useProjectMotion('inbox', sort);
  useInboxFocus(motion);
  useEffect(() => {
    const timer = setInterval(
      () => setToday((old) => (old.toDateString() === new Date().toDateString() ? old : new Date())),
      60000,
    );
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="reading-page inbox-page" ref={motion}>
      <header className="inbox-head">
        <h1>inbox</h1>
        <span className="inbox-count">{count}</span>
        <InboxSortButton
          sort={sort}
          onPress={() =>
            ui.menu(
              'sort to brief · needs you stays on top',
              inboxSorts.map((value) => ({
                label: value,
                checked: value === sort,
                action: () => setSort(value),
              })),
            )
          }
        />
      </header>
      {(store.pending > 0 || store.error) && (
        <p className="inbox-sync mono" role="status">
          {store.error ? 'saved changes waiting for sync' : store.pending + ' changes saved in this browser'}
          {store.error && <button onClick={() => void store.retry().catch(ui.report)}>retry</button>}
        </p>
      )}
      <BriefSelection briefs={rows} inbox>
        <div
          className="inbox-list"
          {...drag}
          onKeyDownCapture={(e) => {
            const target = e.target as HTMLElement;
            if (target.closest('input,textarea,[contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return;
            const row = target.closest<HTMLElement>('[data-brief-id]');
            if (!row) return;
            if (e.key.toLowerCase() === 's' && target === row) {
              e.preventDefault();
              e.stopPropagation();
              const list = e.currentTarget,
                id = row.dataset.briefId!;
              setSort(inboxSorts[(inboxSorts.indexOf(sort as (typeof inboxSorts)[number]) + 1) % inboxSorts.length]);
              requestAnimationFrame(() =>
                list.querySelector<HTMLElement>('[data-brief-id="' + CSS.escape(id) + '"]')?.focus(),
              );
            }
            if (e.key.toLowerCase() === 'f' && target === row) {
              e.preventDefault();
              e.stopPropagation();
              const ids =
                row.getAttribute('aria-selected') === 'true'
                  ? [...e.currentTarget.querySelectorAll<HTMLElement>('[data-brief-id][aria-selected="true"]')].map(
                      (r) => r.dataset.briefId!,
                    )
                  : [row.dataset.briefId!];
              actions.file(rows.filter((b) => ids.includes(b.id)));
            }
          }}
        >
          {(waiting.length > 0 || approvals.length > 0) && (
            <section aria-label="needs you" data-group="waiting">
              <h2 className="inbox-section amber">
                <PrototypeIcon source="inbox" name="fail" size={15} />
                needs you <span>{waiting.length + approvals.length}</span>
              </h2>
              <BriefList briefs={waiting} inbox menu={actions.menu} onFile={actions.file} label="needs you" />
              {approvals.map((approval) => {
                const chat = store.data.chats.find((c) => c.id === approval.chat_id)!;
                return (
                  <div key={approval.id} className="inbox-approval">
                    <PrototypeIcon source="inbox" name="fail" />
                    <div>
                      <b>{chat.agent} needs approval</b>
                      <p>{approval.command}</p>
                      <small className="mono muted">{chat.title}</small>
                    </div>
                    <button
                      className="file-pill"
                      onClick={() => nav.open('/chats/' + chat.id, chat.title, { beside: true })}
                    >
                      review
                    </button>
                  </div>
                );
              })}
            </section>
          )}
          {unfiled.length > 0 && (
            <section aria-label="to brief">
              <h2 className="inbox-section">
                <PrototypeIcon source="inbox" name="today" size={15} />
                to brief <span>{unfiled.length}</span>
              </h2>
              {groups.map((group) => (
                <section className="inbox-group" data-group={group.id} key={group.id}>
                  <h3>
                    {group.label}
                    {sort === 'by type' && <span> {group.briefs.length}</span>}
                  </h3>
                  <BriefList
                    briefs={group.briefs}
                    inbox
                    menu={actions.menu}
                    onFile={actions.file}
                    label={group.label}
                  />
                </section>
              ))}
            </section>
          )}
        </div>
        <InboxEmptyState count={count} render={(copy) => <InboxClear {...copy} />} />
      </BriefSelection>
    </div>
  );
}

export function InboxSortButton({ sort, onPress }: { sort: string; onPress: () => void }) {
  return <button aria-label={'sort to brief: ' + sort} aria-haspopup="menu" onClick={onPress}>{sort}</button>;
}

export function InboxClear({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="inbox-empty">
      <PrototypeIcon source="inbox" name="check" size={visual.emptyIcon} />
      <b>{title}</b>
      <span>{detail} · <kbd>n</kbd> when the next one lands</span>
    </div>
  );
}
