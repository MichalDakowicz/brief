import { useState } from 'react';
import { Button } from '../../ui/Button';
import { useUI } from '../../ui/UI';
export function NameDialog({ initial = '', save }: { initial?: string; save: (name: string) => Promise<void> }) {
  const [name, setName] = useState(initial),
    [busy, setBusy] = useState(false),
    ui = useUI();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setBusy(true);
        void save(name.trim())
          .then(ui.close)
          .catch(ui.report)
          .finally(() => setBusy(false));
      }}
    >
      <label className="field-label">
        name
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      <div className="dialog-actions">
        <Button tone="live" type="submit" disabled={busy || !name.trim()}>
          save
        </Button>
      </div>
    </form>
  );
}
