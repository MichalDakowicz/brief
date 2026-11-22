import { dumpSettings } from '@brief/ui';
import { kinds, type Row } from '@brief/core';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { useUI } from '../../ui/UI';
import { Icon } from '../../ui/Icon';
import { Button } from '../../ui/Button';
import { Account } from './Account';
const keys = [
  ['1–5', 'dump, projects, inbox, chats, desk'],
  ['n', 'new brief; in chats, new chat'],
  ['shift n', 'quick dump'],
  ['/', 'search'],
  ['ctrl k', 'jump to anything'],
  ['ctrl b', 'widen the rail'],
  ['ctrl \\', 'split view'],
  ['ctrl enter', 'open beside'],
  ['ctrl z', 'undo'],
  ['esc', 'close the top layer'],
];
export function AppSettingsExtras({ section, save }: { section: string; save: (patch: Row) => Promise<void> }) {
  const store = useStore(),
    ui = useUI(),
    nav = useNavigation(),
    settings = store.data.user_settings[0];
  return (
    <>
      {' '}
      {section === 'dump' && (
        <>
          <h2 className="section-label">{dumpSettings.defaultKind}</h2>
          <div className="chips">
            {kinds.map((kind) => (
              <button
                className={'chip ' + ((settings?.default_kind ?? 'idea') === kind ? 'picked' : '')}
                key={kind}
                aria-pressed={(settings?.default_kind ?? 'idea') === kind}
                onClick={() => void save({ default_kind: kind }).catch(ui.report)}
              >
                {kind}
              </button>
            ))}
          </div>
          <h2 className="section-label">outside the app</h2>
          <Button onClick={() => ui.toast('install brief from your browser’s address bar')}>install brief</Button>
          <p className="secondary">paste or drop from anywhere · shift n opens a quick dump</p>
          <h2 className="section-label">browser extension</h2>
          <p className="secondary">
            Chrome and Edge · capture a selected quote, link or picture from the current page.
          </p>
          <p className="mono muted">
            Load the Brief extension package from your browser’s extensions page. Keep a signed-in Brief tab open to
            receive captures.
          </p>
        </>
      )}
      {section === 'display' && (
        <>
          <h2 className="section-label">kind order</h2>
          <div className="kind-order">
            {(settings?.kind_order ?? [...kinds]).map((kind, i) => (
              <button
                key={kind}
                draggable
                onDragStart={(e) => e.dataTransfer.setData('application/kind', kind)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const source = e.dataTransfer.getData('application/kind');
                  if (!kinds.includes(source as typeof kind)) return;
                  const order = [...(settings?.kind_order ?? kinds)].filter((k) => k !== source);
                  order.splice(i, 0, source as typeof kind);
                  void save({ kind_order: order }).catch(ui.report);
                }}
                onClick={() =>
                  void save({ kind_order: [kind, ...(settings?.kind_order ?? kinds).filter((k) => k !== kind)] }).catch(
                    ui.report,
                  )
                }
                onKeyDown={(e) => {
                  if (e.altKey && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
                    e.preventDefault();
                    const order = [...(settings?.kind_order ?? kinds)],
                      next = Math.max(0, Math.min(order.length - 1, i + (e.key === 'ArrowUp' ? -1 : 1)));
                    [order[i], order[next]] = [order[next], order[i]];
                    void save({ kind_order: order }).catch(ui.report);
                  }
                }}
              >
                <span className="mono muted">{i + 1}</span>
                {kind}
                <Icon name="grip" size={14} />
              </button>
            ))}
          </div>
        </>
      )}
      {section === 'keyboard' && (
        <div className="key-list">
          {keys.map(([key, action]) => (
            <div key={key}>
              <kbd>{key}</kbd>
              <span>{action}</span>
            </div>
          ))}
        </div>
      )}
      {section === 'notifications' && (
        <Button icon="next" onClick={() => nav.open('/settings/digest', 'a digest')}>
          a digest
        </Button>
      )}
      {section === 'digest' && (
        <>
          <h2 className="section-label">what it reads</h2>
          <p className="secondary">titles · kinds · states · how long each has waited · each debrief’s first lines</p>
          <p className="mono muted">never code, diffs, files or chats</p>
          <p className="mono muted">notes are written by the desktop host; the plain list costs nothing</p>
        </>
      )}
      {section === 'devices' && (
        <>
          <h2 className="section-label">your pcs</h2>
          {store.data.pcs.map((pc) => (
            <div className="account-link-row" key={pc.id}>
              <span>
                {pc.name}
                <small className="mono muted">{pc.platform}</small>
              </span>
              <Button
                onClick={() =>
                  void save({ selected_pc_id: pc.id })
                    .then(() => nav.open('/desk', pc.name))
                    .catch(ui.report)
                }
              >
                open desk
              </Button>
            </div>
          ))}
          <Button tone="live" onClick={() => nav.open('/desk?pair=1', 'pair a pc')}>
            pair with your pc
          </Button>
        </>
      )}
      {section === 'keys' && (
        <>
          <h2 className="section-label">@ files · $ commands · / loads</h2>
          <p className="secondary">set on the pc · read here</p>
          {store.data.trusted_folders.map((f) => (
            <p className="mono" key={String(f.id)}>
              @{String(f.path)}
            </p>
          ))}
        </>
      )}
      {section === 'usage' &&
        ['claude', 'codex', 'antigravity'].map((agent) => (
          <div className="usage-card" key={agent}>
            <h2>{agent} · your plan</h2>
            <p className="mono muted">numbers appear when {agent} reports them on your paired pc</p>
          </div>
        ))}
      {section === 'account' && <Account />}
    </>
  );
}
