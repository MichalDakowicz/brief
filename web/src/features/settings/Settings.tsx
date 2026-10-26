import { useState } from 'react';
import { type Row } from '@brief/core';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { useUI } from '../../ui/UI';
import { supabase } from '../../lib/supabase';
import { useDraft } from '../../lib/useDraft';
import { Icon } from '../../ui/Icon';
import { sections, schemas } from './schema';
import { Control } from './Control';
import { AppSettingsExtras } from './AppSettingsExtras';
import { AgentSettingsExtras } from './AgentSettingsExtras';
const emptyPrefs: Row = {};

export function Settings({ section = 'dump' }: { section?: string }) {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    settings = store.data.user_settings[0],
    prefs = settings?.preferences ?? emptyPrefs,
    [local, setLocal] = useDraft<Row>('brief-web:preferences', {}),
    [find, setFind] = useState(''),
    definition = schemas[section];
  const save = async (patch: Row) => {
    if (!settings) await store.mutate('user_settings', 'upsert', { user_id: store.userId }, 'user_id');
    await store.mutate('user_settings', 'update', { user_id: store.userId, ...patch }, 'user_id');
  };
  const change = async (key: string, value: unknown, isLocal = false) => {
    if (key === 'notifications' && value && !('Notification' in window)) {
      ui.toast('notifications are not available in this browser');
      value = false;
    }
    if (key === 'notifications' && value && 'Notification' in window) {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        ui.toast('this browser is blocking notifications');
        value = false;
      }
    }
    if (isLocal) {
      setLocal({ ...local, [key]: value });
    } else await save({ preferences: { ...prefs, [key]: value } });
  };
  const signout = async () => {
    if (await ui.confirm('sign out?', 'every brief stays in your account. sign back in any time.', 'sign out')) {
      if (store.preview) {
        location.assign('/');
        return;
      }
      const { error } = await supabase.auth.signOut();
      if (error) ui.report(error);
    }
  };
  return (
    <div className="settings-layout">
      <nav className="settings-nav" aria-label="settings sections">
        <div className="setting-find">
          <Icon name="search" size={15} />
          <input
            aria-label="find a setting"
            placeholder="find a setting"
            value={find}
            onChange={(e) => setFind(e.target.value)}
          />
          <kbd>/</kbd>
        </div>
        <div className="settings-user">
          <span className="avatar">m</span>
          <div>
            {String(store.data.profiles[0]?.display_name ?? 'you')}
            <small className="mono muted">your Brief account</small>
          </div>
        </div>
        {sections.map((group) => (
          <section key={group.group}>
            <h2 className="section-label">{group.group}</h2>
            {group.items
              .filter(([key, name]) =>
                (
                  name +
                  ' ' +
                  (schemas[key]?.controls.map((control) => control.label + ' ' + (control.help ?? '')).join(' ') ?? '')
                )
                  .toLowerCase()
                  .includes(find.toLowerCase()),
              )
              .map(([key, name]) => (
                <button
                  className={key === section ? 'active' : ''}
                  key={key}
                  onClick={() => nav.open('/settings/' + key, name)}
                >
                  <span>{name}</span>
                  {key === section && <Icon name="next" size={12} />}
                </button>
              ))}
          </section>
        ))}
        {find &&
          !sections.some((group) =>
            group.items.some(([key, name]) =>
              (
                name +
                ' ' +
                (schemas[key]?.controls.map((control) => control.label + ' ' + (control.help ?? '')).join(' ') ?? '')
              )
                .toLowerCase()
                .includes(find.toLowerCase()),
            ),
          ) && <p className="mono muted">no matching settings</p>}
        <p className="version mono muted">brief · web</p>
        <button className="text-button sign-out" onClick={() => void signout().catch(ui.report)}>
          sign out
        </button>
      </nav>
      <main className="settings-page">
        <header>
          <h1>
            {definition?.title ?? sections.flatMap((g) => g.items).find(([key]) => key === section)?.[1] ?? section}
          </h1>
          {definition && <p className="secondary">{definition.description}</p>}
        </header>
        {definition?.controls.map((d) => (
          <Control
            key={section + ':' + d.key}
            definition={d}
            value={(d.local ? local : prefs)[d.key]}
            onChange={(value) => void change(d.key, value, d.local).catch(ui.report)}
          />
        ))}
        <AppSettingsExtras section={section} save={save} />
        <AgentSettingsExtras section={section} save={save} />
      </main>
    </div>
  );
}
