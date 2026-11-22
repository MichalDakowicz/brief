import { useState } from 'react';
import { accountBriefCounts } from '@brief/core';
import { briefCountLabel } from '@brief/ui';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { Button } from '../../ui/Button';
import { supabase } from '../../lib/supabase';
import { download } from '../../lib/storage';
import { exportMarkdown } from './exportMarkdown';
export function Account() {
  const store = useStore(),
    ui = useUI(),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState('');
  const counts = accountBriefCounts(store.data.briefs);
  const reset = async () => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: location.origin + '/reset',
    });
    if (error) throw error;
    ui.toast('if this email has an account, a reset link is on its way');
  };
  return (
    <>
      <h2 className="section-label">signed in with</h2>
      <p>{String(store.data.profiles[0]?.display_name ?? 'your Brief account')}</p>
      <div className="account-link-row">
        <span>google</span>
        <Button
          tone="ghost"
          disabled={store.preview}
          onClick={() =>
            void supabase.auth
              .linkIdentity({
                provider: 'google',
                options: { redirectTo: location.origin + '/auth/callback' },
              })
              .then(({ error }) => {
                if (error) ui.report(error);
              })
          }
        >
          link
        </Button>
      </div>
      <div className="account-link-row">
        <span>github</span>
        <Button
          tone="ghost"
          disabled={store.preview}
          onClick={() =>
            void supabase.auth
              .linkIdentity({
                provider: 'github',
                options: { redirectTo: location.origin + '/auth/callback' },
              })
              .then(({ error }) => {
                if (error) ui.report(error);
              })
          }
        >
          link
        </Button>
      </div>
      <details>
        <summary>email and password</summary>
        <label className="field-label">
          email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <Button disabled={!email || store.preview} onClick={() => void reset().catch(ui.report)}>
          send reset link
        </Button>
        <label className="field-label">
          new password
          <input
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <Button
          disabled={password.length < 8 || store.preview}
          onClick={() =>
            void supabase.auth.updateUser({ password }).then(({ error }) => {
              if (error) ui.report(error);
              else {
                setPassword('');
                ui.toast('password changed');
              }
            })
          }
        >
          save password
        </Button>
      </details>
      <h2 className="section-label">your briefs</h2>
      <p>
        {briefCountLabel(counts.total)} · {counts.open} open
      </p>
      <p className="mono muted">
        {store.data.projects.length} projects · {store.data.folders.length} folders ·{' '}
        {counts.archived} archived
      </p>
      <h2 className="section-label">export everything</h2>
      <p className="secondary">briefs, their lines and debriefs · one download</p>
      <div className="row">
        <Button
          onClick={() => {
            download('brief-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(store.data, null, 2));
            ui.toast('json downloaded');
          }}
        >
          json
        </Button>
        <Button
          onClick={() => {
            const md = exportMarkdown(store.data);
            download('brief-' + new Date().toISOString().slice(0, 10) + '.md', md, 'text/markdown');
            ui.toast('markdown downloaded');
          }}
        >
          markdown
        </Button>
      </div>
    </>
  );
}
