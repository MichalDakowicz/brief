import { useState } from 'react';
import { useData } from '../data/DataProvider';
import { useUI } from '../../ui/UIProvider';
import { Sheet } from '../../ui/Sheet';
import { Button } from '../../ui/Button';
import { FilingChips } from '../capture/FilingChips';

export function ProjectMoveSheet({ ids, close }: { ids: string[]; close: (moved: boolean) => void }) {
  const store = useData(); const ui = useUI(); const [target, setTarget] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const name = store.data.projects.find(project => project.id === target)?.name ?? 'to brief';
  const move = async () => {
    if (busy) return;
    setBusy(true);
    try { await store.defer(ids.map(id => ({ table: 'briefs', verb: 'update', row: { id, project_id: target } })), target ? `moved to ${name}` : 'moved to brief'); close(true); }
    catch (error) { ui.toast({ text: String(error), tone: 'error' }); }
    finally { setBusy(false); }
  };
  return <Sheet title={`move ${ids.length} briefs to`} onClose={() => close(false)}><FilingChips projectIds={target ? [target] : []} onProjects={ids => setTarget(ids[0] ?? null)} multiple={false} onlyProjects /><Button label={target ? `move to ${name}` : 'move to brief'} tone="live" busy={busy} onPress={() => { void move(); }} /></Sheet>;
}
