import { UI } from './ui/UI';
import { Store } from './data/Store';
import { Workspace } from './Workspace';
import { useAuth } from './auth/useAuth';
import { Login } from './auth/Login';
import { Mark } from './ui/Icon';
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
            : 'design-preview'
    : auth.session!.user.id;
  return (
    <Store key={userId} userId={userId} preview={preview}>
      <Workspace userId={userId} />
    </Store>
  );
}
