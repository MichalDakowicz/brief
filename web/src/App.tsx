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
export function App() {
  const auth = useAuth(),
    preview = import.meta.env.DEV && new URLSearchParams(location.search).get('preview') === 'design';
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
  const userId = preview
    ? new URLSearchParams(location.search).get('fixture') === 'inbox'
      ? 'design-preview-inbox'
      : new URLSearchParams(location.search).get('fixture') === 'inbox-empty'
        ? 'design-preview-inbox-empty'
        : new URLSearchParams(location.search).get('fixture') === 'brief'
          ? 'design-preview-brief'
          : new URLSearchParams(location.search).get('fixture') === 'chat'
            ? 'design-preview-chat'
            : new URLSearchParams(location.search).get('fixture') === 'capture'
              ? 'design-preview-capture'
              : 'design-preview'
    : auth.session!.user.id;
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
