import { UI } from './ui/UI';
import { Store } from './data/Store';
import { Workspace } from './Workspace';
import { useAuth } from './auth/useAuth';
import { Login } from './auth/Login';
import { Mark } from './ui/Icon';
import { lazy, Suspense } from 'react';
const CaptureFixture = import.meta.env.DEV
  ? lazy(() => import('./data/CaptureFixture').then(module => ({ default: module.CaptureFixture })))
  : null;
const previewFixtures = new Set(['inbox', 'inbox-empty', 'brief', 'chat', 'capture', 'visual-parity', 'visual-parity-empty']);
export function App() {
  const auth = useAuth(),
    params = new URLSearchParams(location.search),
    preview = import.meta.env.DEV && params.get('preview') === 'design';
  if (!auth.ready && !preview)
    return (
      <main className="loading">
        <Mark size={50} />
      </main>
    );
  if ((!auth.session && !preview) || location.pathname === '/reset')
    return (
      <UI>
        <Login />
      </UI>
    );
  const fixture = params.get('fixture') ?? '';
  const userId = preview ? 'design-preview' + (previewFixtures.has(fixture) ? '-' + fixture : '') : auth.session!.user.id;
  return (
    <Store key={userId} userId={userId} preview={preview}>
      {CaptureFixture && preview && userId === 'design-preview-capture' ? (
        <Suspense>
          <CaptureFixture>
            <Workspace userId={userId} />
          </CaptureFixture>
        </Suspense>
      ) : (
        <Workspace userId={userId} />
      )}
    </Store>
  );
}
