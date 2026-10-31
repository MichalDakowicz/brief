import { type Row } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { Recipes } from './Recipes';
import { AgentAccess } from './AgentAccess';
export function AgentSettingsExtras({ section, save }: { section: string; save: (patch: Row) => Promise<void> }) {
  const store = useStore(),
    ui = useUI(),
    settings = store.data.user_settings[0],
    prefs = settings?.preferences ?? {};
  return (
    <>
      {' '}
      {section === 'agents' && (
        <>
          <AgentAccess />
          <h2 className="section-label">agent</h2>
          <div className="segments">
            {['claude', 'codex', 'antigravity'].map((agent) => (
              <button
                key={agent}
                className={(settings?.default_agent ?? 'claude') === agent ? 'active' : ''}
                onClick={() => void save({ default_agent: agent }).catch(ui.report)}
              >
                {agent}
              </button>
            ))}
          </div>
          <h2 className="section-label">may</h2>
          <div className="segments">
            {['ask', 'edit', 'full'].map((access) => (
              <button
                key={access}
                className={(settings?.default_access ?? 'edit') === access ? 'active' : ''}
                onClick={() => void save({ default_access: access }).catch(ui.report)}
              >
                {access}
              </button>
            ))}
          </div>
        </>
      )}
      {section === 'questions' && (
        <section className="settings-preview">
          <h2 className="section-label">a preview</h2>
          <p>which provider should sign-in support first?</p>
          <div className="chips">
            <span className="chip picked">
              google <small>claude’s pick</small>
            </span>
            <span className="chip">github</span>
            <span className="chip">both</span>
          </div>
          <small className="mono muted">your pick never answers an approval</small>
        </section>
      )}
      {section === 'replies' && (
        <section className="debrief">
          <h2 className="section-label">a reply · fix the redirect loop</h2>
          <p>
            {prefs.replyStyle === 'terse'
              ? 'Fixed: the guard refreshed the session on the callback. It skips it now; test added.'
              : prefs.replyStyle === 'explains as it goes'
                ? 'Found it. The callback checks the session twice: once in useSession and again in the route guard. The guard runs before the cookie is set, sees no session and sends you back to google. The guard skips its refresh on /auth/callback now. To check: sign in with google twice in a row.'
                : 'Found it. The callback checks the session twice: once in useSession and again in the route guard. The guard skips its refresh on the callback now, and a test covers it.'}
          </p>
        </section>
      )}
      {section === 'branches' && (
        <div className="branch-preview mono">
          <span className="muted">a new chat makes</span>
          <p>
            {String(prefs.branchPattern ?? 'brief/{kind}/{slug}')
              .replace('{kind}', 'glitch')
              .replace('{slug}', 'fix-the-redirect-loop')
              .replace('{project}', 'brief')
              .replace('{date}', new Date().toISOString().slice(0, 10))
              .replace('{agent}', 'claude')}
          </p>
        </div>
      )}
      {section === 'recipes' && <Recipes />}
    </>
  );
}
