import { UI } from './ui/UI';
import { useStore } from './data/Store';
import { Navigation } from './navigation/Navigation';
import { Preferences } from './data/preferences';
import { Notifications } from './data/Notifications';
import { Shell } from './navigation/Shell';
import { Mark } from './ui/Icon';
export function Workspace({ userId }: { userId: string }) {
  const store = useStore();
  if (!store.ready)
    return (
      <main className="loading">
        <Mark size={36} />
      </main>
    );
  return (
    <Navigation userId={userId}>
      <UI>
        <Preferences />
        <Notifications />
        <Shell />
      </UI>
    </Navigation>
  );
}
