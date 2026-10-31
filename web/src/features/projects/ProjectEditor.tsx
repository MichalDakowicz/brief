import { useId } from 'react';
import type { Project } from '@brief/core';
import { Button } from '../../ui/Button';
import { ProjectGlyph } from './ProjectGlyph';
import { ProjectColour } from './ProjectColour';
import { ProjectIconChoices } from './ProjectIconChoices';
import { Artwork } from './ProjectArtwork';
import { useProjectEditor, projectPalette as palette } from './useProjectEditor';
import { useProjectArtworks } from './projectArtStorage';
import { projectIconGallery } from './projectIconGallery';
export function ProjectEditor({
  project,
  shelfId,
  folderId,
  onSaved,
}: {
  project?: Project;
  shelfId?: string;
  folderId?: string;
  onSaved?: (id: string) => void;
}) {
  const {
    store,
    ui,
    draft,
    update,
    busy,
    upload,
    save,
    readFile,
    chooseArt,
    crop,
    form,
    reading,
    recovered,
    failure,
    error,
    ready,
    drop,
  } = useProjectEditor(project, shelfId, folderId, onSaved);
  const { name, color, icon, pinned, path, url, shelf, art, customColours } = draft,
    gallery = useProjectArtworks(store.data.projects.filter((p) => p.art_kind === 'svg'));
  const inputId = useId();
  return (
    <form
      className="project-editor"
      ref={form}
      data-dialog-busy={busy || reading}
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
      {recovered && (
        <span role="status" className="field-label">
          recovered unsaved changes
        </span>
      )}
      {(failure || error) && <p role="alert">{failure || error}</p>}
      <fieldset disabled={busy || !ready} className="project-editor-fields">
        <div className="project-dialog-head">
          <span className="project-dialog-preview" style={{ background: color }}>
            {art ? <Artwork art={art} /> : <ProjectGlyph name={icon} size={24} />}
          </span>
          <div>
            <b>{name.trim() || 'new project'}</b>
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
              onClick={() => update({ pinned: !pinned })}
            >
              <i />
            </button>
          </label>
        </div>
        <label className="field-label" htmlFor={inputId + '-name'}>
          name
        </label>
        <input
          id={inputId + '-name'}
          autoFocus
          value={name}
          onChange={(e) => update({ name: e.target.value })}
          required
          placeholder="what is it called?"
        />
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
                    onClick={() => update({ color: c })}
                  />
                ))}
                <ProjectColour
                  value={color}
                  change={(value) => {
                    update({
                      color: value,
                      customColours: palette.includes(value)
                        ? customColours
                        : [...customColours.filter((c) => c !== value), value].slice(-3),
                    });
                  }}
                />
              </div>
            </div>
            <div>
              <label className="field-label" htmlFor={inputId + '-shelf'}>
                shelf
              </label>
              <select
                id={inputId + '-shelf'}
                value={shelf}
                onChange={(e) => update({ shelf: e.target.value, folderId: null })}
              >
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
              update({ icon: value });
              chooseArt(null);
            }}
            art={art}
            gallery={projectIconGallery(Object.values(gallery), art)}
            chooseArt={chooseArt}
            upload={upload}
            readFile={readFile}
            recrop={() => {
              if (art?.kind === 'picture') crop(art.original, art.name, art.crop);
            }}
          />
          <span className="field-label">repo &amp; path</span>
          <div className="project-two">
            <input
              aria-label="Repository"
              placeholder="optional · repository"
              value={url}
              onChange={(e) => update({ url: e.target.value })}
            />
            <input
              aria-label="Local path"
              placeholder="where the code lives"
              value={path}
              onChange={(e) => update({ path: e.target.value })}
            />
          </div>
        </div>
        <footer>
          {project ? (
            <button type="button" className="danger project-drop" onClick={() => void drop()}>
              drop project
            </button>
          ) : (
            <span className="project-new-hint">a colour and an icon are picked for you</span>
          )}
          <button type="button" onClick={() => ui.close()}>
            cancel <kbd>esc</kbd>
          </button>
          <Button tone="live" type="submit" disabled={busy || reading || !ready || !name.trim() || !shelf}>
            {reading ? 'reading…' : busy ? 'saving…' : project ? 'save' : 'make it'}
          </Button>
        </footer>
      </fieldset>
    </form>
  );
}
