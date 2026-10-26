import { isOnline, type PC } from '@brief/core';
import { useUI } from '../../ui/UI';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
export function ScreenView({ pc }: { pc: PC }) {
  const ui = useUI();
  return (
    <div className="screen-page">
      <header className="page-heading">
        <div>
          <h1>{pc.name} · screen</h1>
          <p className="mono muted">{isOnline(pc) ? 'online · not connected' : 'offline'}</p>
        </div>
        <Button onClick={() => document.documentElement.requestFullscreen().catch(ui.report)} icon="fullscreen">
          full window
        </Button>
      </header>
      <div className="screen-offline">
        <Icon name="desk" size={48} />
        <h2>{isOnline(pc) ? 'waiting for the screen host' : pc.name + ' is offline'}</h2>
        <p className="secondary">open screen sharing in brief on the pc. control asks on {pc.name} every time.</p>
      </div>
    </div>
  );
}
