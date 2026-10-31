import { useRef, useState } from 'react';
import type { Folder } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { ProjectGlyph } from './ProjectGlyph';
import { Button } from '../../ui/Button';
export function FolderEditor({ folder, drop }: { folder: Folder; drop: () => Promise<void> }) {
  const store = useStore(),
    ui = useUI(),
    [name, setName] = useState(folder.name),
    [pinned, setPinned] = useState(folder.pinned),
    [busy, setBusy] = useState(false),
    saving = useRef(false);
  return (
    <form
      className="project-editor"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim() || saving.current) return;
        saving.current = true;
        setBusy(true);
        try {
          await store.mutate('folders', 'update', { id: folder.id, name: name.trim(), pinned });
          ui.close();
          ui.toast('folder saved');
        } catch (error) {
          ui.report(error);
        } finally {
          saving.current = false;
          setBusy(false);
        }
      }}
    >
      <div className="project-dialog-head">
        <span className="project-dialog-preview">
          <ProjectGlyph name="proj" size={24} />
        </span>
        <div>
          <b>{folder.name}</b>
          <span className="mono muted">{store.data.shelves.find((s) => s.id === folder.shelf_id)?.name} · folder</span>
        </div>
        <label className="project-pin-label">
          pinned
          <button
            type="button"
            role="switch"
            aria-label="Pinned"
            aria-checked={pinned}
            onClick={() => setPinned(!pinned)}
          >
            <i />
          </button>
        </label>
      </div>
      <label className="field-label" htmlFor="folder-name">
        name
      </label>
      <input id="folder-name" autoFocus required value={name} onChange={(e) => setName(e.target.value)} />
      <footer>
        <button type="button" className="danger project-drop" onClick={() => void drop().catch(ui.report)}>
          drop folder
        </button>
        <button type="button" onClick={() => ui.close()}>
          cancel <kbd>esc</kbd>
        </button>
        <Button tone="live" type="submit" disabled={busy || !name.trim()}>
          save
        </Button>
      </footer>
    </form>
  );
}
