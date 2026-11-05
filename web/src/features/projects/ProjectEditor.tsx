import { useEffect, useRef, useState } from 'react';
import type { Project, Change } from '@brief/core';
import { projectOverviewLimit } from '@brief/ui';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { Button } from '../../ui/Button';
import { ProjectGlyph } from './ProjectGlyph';
import { ProjectColour } from './ProjectColour';
import { projectInsertion } from './projectOrder';
import { ProjectIconChoices } from './ProjectIconChoices';
import { Artwork, readProjectFile, svgArtwork, type ProjectArtwork } from './ProjectArtwork';
import { noArtColumns } from './projectArtworkValue';
import { loadArtwork, uploadArtwork, useProjectArtworks } from './projectArtStorage';
import { ProjectPictureCrop } from './ProjectPictureCrop';
import { projectIconGallery } from './projectIconGallery';
const palette = ['#A3E635', '#8B5CF6', '#3B82F6', '#10B981', '#22D3EE', '#F59E0B', '#F43F5E', '#F97316', '#64748B'];
export function ProjectEditor({
  project,
  shelfId,
  folderId,
}: {
  project?: Project;
  shelfId?: string;
  folderId?: string;
}) {
  const store = useStore(),
    ui = useUI(),
    [name, setName] = useState(project?.name ?? ''),
    [overview, setOverview] = useState(project?.overview ?? ''),
    [color, setColor] = useState(project?.color ?? '#22D3EE'),
    [icon, setIcon] = useState(project?.icon ?? 'spark'),
    [pinned, setPinned] = useState(project?.pinned ?? false),
    [path, setPath] = useState(project?.repo_path ?? ''),
    [url, setUrl] = useState(project?.repo_url ?? ''),
    [shelf, setShelf] = useState(project?.shelf_id ?? shelfId ?? store.data.shelves[0]?.id ?? ''),
    [busy, setBusy] = useState(false),
    [customColours, setCustomColours] = useState<string[]>(() =>
      (store.data.user_settings[0]?.project_colours ?? []).filter((value) => /^#[0-9a-f]{6}$/i.test(value)).slice(-3),
    ),
    [art, setArt] = useState<ProjectArtwork | null>(null),
    [baseArt, setBaseArt] = useState<ProjectArtwork | null>(null),
    gallery = useProjectArtworks(store.data.projects.filter((p) => p.art_kind === 'svg')),
    upload = useRef<HTMLInputElement>(null),
    saving = useRef(false);
  useEffect(() => {
    if (!project?.art_path) return;
    let active = true;
    void loadArtwork(project, true).then(
      (loaded) => {
        if (active && loaded) {
          setArt(loaded);
          setBaseArt(loaded);
        }
      },
      () => {},
    );
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id, project?.art_path]);
  const readFile = async (file?: File) => {
    if (!file) return;
    try {
      const original = await readProjectFile(file);
      if (file.type === 'image/svg+xml') setArt(await svgArtwork(file, original));
      else
        ui.dialog({
          title: 'crop the picture',
          body: <ProjectPictureCrop source={original} name={file.name} pick={setArt} />,
        });
    } catch (error) {
      ui.report(error);
    }
  };
  const save = async () => {
    if (!name.trim() || !shelf || saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      const destinationFolder =
        store.data.folders.find((f) => f.id === (project?.folder_id ?? folderId) && f.shelf_id === shelf)?.id ?? null;
      const id = project?.id ?? crypto.randomUUID();
      const insertion = projectInsertion(
        store.data.projects.filter((p) => p.shelf_id === shelf && p.folder_id === destinationFolder),
      );
      const changes: Change[] = [
        {
          table: 'projects',
          verb: project ? 'update' : 'upsert',
          row: {
            id,
            name: name.trim(),
            ...(overview.trim() !== (project?.overview ?? '') ? { overview: overview.trim() || null } : {}),
            color,
            icon,
            pinned,
            shelf_id: shelf,
            folder_id: destinationFolder,
            repo_path: path.trim() || null,
            repo_url: url.trim() || null,
            ...(art === baseArt
              ? project
                ? {}
                : noArtColumns
              : art
                ? await uploadArtwork(store.userId, id, art)
                : noArtColumns),
            ...(!project
              ? {
                  position: insertion.position,
                  view: 'state',
                  folded_sections: [],
                }
              : {}),
          },
        },
      ];
      if (!project)
        changes.push(...insertion.updates.map((row) => ({ table: 'projects' as const, verb: 'update' as const, row })));
      const settings = store.data.user_settings[0];
      const added = customColours.filter((c) => !(settings?.project_colours ?? []).includes(c.toUpperCase()));
      if (added.length)
        changes.push({
          table: 'user_settings',
          verb: settings ? 'update' : 'upsert',
          key: 'user_id',
          row: {
            user_id: store.userId,
            project_colours: [...(settings?.project_colours ?? []), ...added.map((c) => c.toUpperCase())].slice(-12),
          },
        });
      await store.transact(changes);
      if (!project) document.dispatchEvent(new CustomEvent('brief:project-created', { detail: id }));
      ui.close();
      ui.toast(project ? 'project saved' : 'project made');
    } catch (e) {
      ui.report(e);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };
  return (
    <form
      className="project-editor"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) e.preventDefault();
      }}
      onDrop={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          void readFile(e.dataTransfer.files[0]);
        }
      }}
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div className="project-dialog-head">
        <span className="project-dialog-preview" style={{ background: color }}>
          {art ? <Artwork art={art} /> : <ProjectGlyph name={icon} size={24} />}
        </span>
        <div>
          <b>{project ? project.name : 'new project'}</b>
          <span className="mono muted">
            {project
              ? `${store.data.shelves.find((s) => s.id === shelf)?.name} · ${store.data.briefs.filter((b) => b.project_id === project.id && !b.archived).length} briefs`
              : `on ${store.data.shelves.find((s) => s.id === shelf)?.name} · after the pinned ones`}
          </span>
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
      <label className="field-label" htmlFor="project-name">
        name
      </label>
      <input
        id="project-name"
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
        placeholder="what is it called?"
      />
      <label className="field-label" htmlFor="project-overview-field">overview</label>
      <textarea id="project-overview-field" rows={2} maxLength={projectOverviewLimit}
        value={overview} onChange={(event) => setOverview(event.target.value)}
        placeholder="a short summary of what this project is" />
      <div className="project-look">
        <div className="project-two">
          <div>
            <span className="field-label">colour</span>
            <div className="project-colours">
              {[...palette, ...customColours.filter((c) => !palette.includes(c))].map((c) => (
                <button
                  type="button"
                  key={c}
                  aria-label={c}
                  aria-pressed={color === c}
                  style={{ background: c }}
                  onClick={() => setColor(c)}
                />
              ))}
              <ProjectColour
                value={color}
                change={(value) => {
                  setColor(value);
                  if (!palette.includes(value))
                    setCustomColours((old) => [...old.filter((c) => c !== value), value].slice(-3));
                }}
              />
            </div>
          </div>
          <div>
            <label className="field-label" htmlFor="project-shelf">
              shelf
            </label>
            <select id="project-shelf" value={shelf} onChange={(e) => setShelf(e.target.value)}>
              {store.data.shelves.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="field-label project-icon-label">
          icon <span>an svg is drawn in one colour like these · a png or jpg becomes a picture, cropped</span>
        </div>
        <ProjectIconChoices
          icon={icon}
          choose={(value) => {
            setIcon(value);
            setArt(null);
          }}
          art={art}
          gallery={projectIconGallery(Object.values(gallery), art)}
          chooseArt={setArt}
          upload={upload}
          readFile={readFile}
          recrop={() => {
            if (art?.kind === 'picture')
              ui.dialog({
                title: 'crop the picture',
                body: <ProjectPictureCrop source={art.original} name={art.name} initial={art.crop} pick={setArt} />,
              });
          }}
        />
        <span className="field-label">repo &amp; path</span>
        <div className="project-two">
          <input
            aria-label="Repository"
            placeholder="optional · repository"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <input
            aria-label="Local path"
            placeholder="where the code lives"
            value={path}
            onChange={(e) => setPath(e.target.value)}
          />
        </div>
      </div>
      <footer>
        {project ? (
          <button
            type="button"
            className="danger project-drop"
            onClick={async () => {
              if (await ui.confirm('drop ' + project.name + '?', 'its briefs return to the inbox.')) {
                const undo = await store.defer([{ table: 'projects', verb: 'delete', row: { id: project.id } }]);
                ui.close();
                ui.toast('project dropped', undo);
              }
            }}
          >
            drop project
          </button>
        ) : (
          <span className="project-new-hint">a colour and an icon are picked for you</span>
        )}
        <button type="button" onClick={() => ui.close()}>
          cancel <kbd>esc</kbd>
        </button>
        <Button tone="live" type="submit" disabled={busy || !name.trim() || !shelf}>
          {busy ? 'saving…' : project ? 'save' : 'make it'}
        </Button>
      </footer>
    </form>
  );
}
