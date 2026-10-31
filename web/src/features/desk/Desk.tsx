import { useState } from 'react';
import { age, isOnline, type PC } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useNavigation } from '../../navigation/Navigation';
import { PairPC } from './PairPC';
import { ScreenView } from './ScreenView';
import { Button, IconButton } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { NameDialog } from '../projects/NameDialog';
import { CommandDialog, type HostCommand } from './CommandDialog';
export function Desk({
  screen = false,
  initialPair = false,
  commandName = '',
}: {
  screen?: boolean;
  initialPair?: boolean;
  commandName?: string;
}) {
  const store = useStore(),
    ui = useUI(),
    nav = useNavigation(),
    settings = store.data.user_settings[0],
    pc = store.data.pcs.find((p) => p.id === settings?.selected_pc_id) ?? store.data.pcs[0],
    [pairing, setPairing] = useState(initialPair);

  const pick = () =>
    ui.menu('your pcs', [
      ...store.data.pcs.map((p) => ({
        label: p.name,
        detail: isOnline(p) ? 'online' : 'offline',
        action: () =>
          store.mutate(
            'user_settings',
            settings ? 'update' : 'upsert',
            { user_id: store.userId, selected_pc_id: p.id },
            'user_id',
          ),
      })),
      { label: 'pair another pc', icon: 'plus', action: () => setPairing(true) },
    ]);
  const options = (pc: PC) =>
    ui.menu(pc.name, [
      {
        label: 'rename',
        detail: 'f2',
        action: () =>
          ui.dialog({
            title: 'rename pc',
            body: <NameDialog initial={pc.name} save={(name) => store.mutate('pcs', 'update', { id: pc.id, name })} />,
          }),
      },
      { label: 'agents', action: () => nav.open('/settings/agents', 'agents') },
      { label: 'folders', action: () => nav.open('/settings/devices', 'devices and pairing') },
      {
        label: 'forget this pc',
        danger: true,
        action: async () => {
          if (
            await ui.confirm('forget ' + pc.name + '?', 'its chats stay readable. pair again to send to it.', 'forget')
          )
            await store.mutate('pcs', 'delete', { id: pc.id });
        },
      },
    ]);
  if (!pc || pairing)
    return <PairPC onCancel={pc ? () => setPairing(false) : undefined} onPaired={() => setPairing(false)} />;
  if (screen) return <ScreenView pc={pc} />;
  const running = store.data.chats.filter((c) => c.pc_id === pc.id && c.state === 'running'),
    waiting = store.data.chats.filter((c) => c.pc_id === pc.id && c.state === 'needs_you'),
    jobs = store.data.chats.filter(
      (c) => c.pc_id === pc.id && store.data.chat_messages.some((m) => m.chat_id === c.id && m.payload.command),
    );
  const commands = Array.isArray(pc.settings.commands)
    ? (pc.settings.commands as HostCommand[]).filter(
        (c) => typeof c?.name === 'string' && typeof c.command === 'string',
      )
    : [];
  return (
    <div className="desk-page">
      <main className="desk-main">
        <header className="page-heading">
          <h1>
            <button className="text-button" onClick={pick}>
              {pc.name}
              <Icon name="down" size={18} />
            </button>
            <i className={'status-dot ' + (isOnline(pc) ? 'online' : '')} />
          </h1>
          <IconButton name="more" label="pc options" onClick={() => options(pc)} />
        </header>
        <p className="mono muted">
          {isOnline(pc) ? 'online' : 'offline'} · {pc.platform} · {pc.agents.join(', ')}
        </p>
        <div className="pc-slots">
          {Array.from({ length: pc.slots }, (_, i) => (
            <i className={i < running.length ? 'busy' : ''} key={i} />
          ))}
          <span className="mono muted">
            {running.length} of {pc.slots} slots
          </span>
        </div>
        {waiting.map((c) => (
          <button
            className="waiting-line"
            key={c.id}
            onClick={() => nav.open('/chats/' + c.id, c.title, { beside: true })}
          >
            <span>{c.title} · waits on you</span>
            <span className="mono amber">
              open <kbd>a</kbd>
            </span>
          </button>
        ))}
        <h2 className="section-label">commands</h2>
        <div className="command-grid">
          {commands.map((c) => (
            <button
              className={'command-tile ' + (commandName === c.name ? 'requested' : '')}
              key={c.name}
              onClick={() => ui.dialog({ title: '$' + c.name, body: <CommandDialog pc={pc} command={c} /> })}
            >
              <Icon name="command" size={20} />
              <span>${c.name}</span>
            </button>
          ))}
        </div>
        {!commands.length && <p className="mono muted">commands appear from your paired pc</p>}
        <h2 className="section-label">
          jobs <span>{jobs.length}</span>
        </h2>
        {jobs.map((c) => (
          <button key={c.id} className="job-row" onClick={() => nav.open('/chats/' + c.id, c.title, { beside: true })}>
            <span>
              {c.title}
              <small className="mono muted">
                {c.debrief ?? c.step ?? c.state} · {age(c.updated_at)}
              </small>
            </span>
            <span className="chip">output</span>
          </button>
        ))}
        <h2 className="section-label">folders {pc.agents[0] ?? 'the agent'} may use</h2>
        {store.data.trusted_folders
          .filter((f) => f.pc_id === pc.id)
          .map((f) => (
            <div key={String(f.id)} className="trusted-folder">
              <Icon name="folder" size={18} />
              <span>
                {String(f.path)}
                <small className="mono muted">trusted on {pc.name}</small>
              </span>
            </div>
          ))}
        <Button
          tone="ghost"
          className="trust-folder-button"
          onClick={() =>
            ui.dialog({
              title: 'trust another folder',
              body: (
                <p>
                  Open Brief on {pc.name} and choose the folder there. Trust and command permissions are approved on
                  that PC.
                </p>
              ),
            })
          }
        >
          trust another folder
        </Button>
      </main>
      <aside className="desk-aside">
        <h2 className="section-label">look at the pc</h2>
        <button
          className="screen-thumbnail"
          onClick={() => nav.open('/desk/screen', pc.name + ' · screen', { beside: true })}
        >
          <Icon name="desk" size={38} />
          <span>{isOnline(pc) ? 'open screen host on the pc' : 'offline'}</span>
        </button>
        <p className="mono muted">screen sharing needs approval on {pc.name}</p>
        <h2 className="section-label">agents</h2>
        {pc.agents.map((a) => (
          <div className="agent-line" key={a}>
            <span className="agent-letter">{a[0]}</span>
            {a}
          </div>
        ))}
      </aside>
    </div>
  );
}
