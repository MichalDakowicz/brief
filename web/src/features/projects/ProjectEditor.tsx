import { useState } from 'react';
import type { Project } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
const palette = ['#3B69CA', '#C46B39', '#7762C6', '#6D9670', '#407F8C', '#845DA2', '#B89B55', '#C96B83'];
export function ProjectEditor({ project, shelfId }: { project?: Project; shelfId?: string }) {
  const store = useStore(),
    ui = useUI(),
    [name, setName] = useState(project?.name ?? ''),
    [color, setColor] = useState(project?.color ?? palette[0]),
    [icon, setIcon] = useState(project?.icon ?? 'projects'),
    [path, setPath] = useState(project?.repo_path ?? ''),
    [url, setUrl] = useState(project?.repo_url ?? ''),
    [shelf, setShelf] = useState(project?.shelf_id ?? shelfId ?? store.data.shelves[0]?.id ?? ''),
    [busy, setBusy] = useState(false);
  const save = async () => {
    if (!name.trim() || !shelf) return;
    setBusy(true);
    try {
      await store.mutate('projects', project ? 'update' : 'upsert', {
        id: project?.id ?? crypto.randomUUID(),
        name: name.trim(),
        color,
        icon,
        shelf_id: shelf,
        repo_path: path.trim() || null,
        repo_url: url.trim() || null,
        ...(!project
          ? {
              folder_id: null,
              pinned: false,
              position: store.data.projects.length,
              view: 'state',
              folded_sections: [],
            }
          : {}),
      });
      ui.close();
      ui.toast(project ? 'project saved' : 'project made');
    } catch (e) {
      ui.report(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      className="project-editor"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <label className="field-label">
        name
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} required placeholder="project name" />
      </label>
      <div className="row">
        <div className="project-art small" style={{ background: color }}>
          <Icon name={icon} size={40} />
        </div>
        <div>
          <div className="color-picks">
            {palette.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={c}
                aria-pressed={color === c}
                className="color-pick"
                style={{ background: c }}
                onClick={() => setColor(c)}
              />
            ))}
          </div>
          <label className="mono muted">
            your colour{' '}
            <input className="color-input" type="color" value={color} onChange={(e) => setColor(e.target.value)} />
          </label>
        </div>
      </div>
      <div className="chips">
        {['projects', 'sun', 'sigma', 'folder', 'radar', 'map', 'audio', 'doc', 'command'].map((value) => (
          <button
            type="button"
            className={'chip ' + (icon === value ? 'picked' : '')}
            aria-label={value}
            key={value}
            onClick={() => setIcon(value)}
          >
            <Icon name={value} />
          </button>
        ))}
      </div>
      <label className="field-label">
        shelf
        <select value={shelf} onChange={(e) => setShelf(e.target.value)}>
          {store.data.shelves.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field-label">
        repo path
        <input placeholder="~/dev/brief" value={path} onChange={(e) => setPath(e.target.value)} />
      </label>
      <label className="field-label">
        repo link
        <input type="url" placeholder="https://github.com/…" value={url} onChange={(e) => setUrl(e.target.value)} />
      </label>
      <Button tone="live" type="submit" disabled={busy || !name.trim() || !shelf}>
        {project ? 'save' : 'make project'}
      </Button>
    </form>
  );
}
