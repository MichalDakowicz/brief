import { useEffect, useRef, useState } from 'react';
import type { Project } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { readProjectFile, svgArtwork, type ProjectArtwork } from './ProjectArtwork';
import { loadArtwork, uploadArtwork } from './projectArtStorage';
import { ProjectPictureCrop } from './ProjectPictureCrop';
import { projectColours, projectSavePlan, validProjectDraft } from './projectEditorPlan';
import { useEditorDraft } from './useEditorDraft';
import { useShelfMutations } from './useShelfMutations';
export const projectPalette = [
  '#A3E635',
  '#8B5CF6',
  '#3B82F6',
  '#10B981',
  '#22D3EE',
  '#F59E0B',
  '#F43F5E',
  '#F97316',
  '#64748B',
];
export function useProjectEditor(
  project?: Project,
  shelfId?: string,
  folderId?: string,
  onSaved?: (id: string) => void,
) {
  const store = useStore(),
    ui = useUI(),
    mutations = useShelfMutations();
  const form = useRef<HTMLFormElement>(null),
    upload = useRef<HTMLInputElement>(null),
    saving = useRef(false),
    generation = useRef(0);
  const [busy, setBusy] = useState(false),
    [reading, setReading] = useState(false),
    [failure, setFailure] = useState('');
  useEffect(
    () => () => {
      generation.current++;
    },
    [],
  );
  const recovery = useEditorDraft(
    `project-editor:${store.userId}:${project?.id ?? `new:${shelfId ?? ''}:${folderId ?? ''}`}`,
    () => {
      const colours = projectColours(store.data.user_settings[0]?.project_colours);
      return {
        id: project?.id ?? crypto.randomUUID(),
        base: project ?? null,
        baseArt: null,
        baseColours: colours,
        name: project?.name ?? '',
        color: project?.color ?? '#22D3EE',
        icon: project?.icon ?? 'spark',
        pinned: project?.pinned ?? false,
        path: project?.repo_path ?? '',
        url: project?.repo_url ?? '',
        shelf: project?.shelf_id ?? shelfId ?? store.data.shelves[0]?.id ?? '',
        folderId: project?.folder_id ?? folderId ?? null,
        art: null,
        customColours: colours,
      };
    },
    validProjectDraft,
    form,
  );
  const { draft, update } = recovery;
  const savedPath = project?.art_path;
  useEffect(() => {
    if (!project || !savedPath || !recovery.ready || draft.baseArt || draft.art) return;
    let active = true;
    void loadArtwork(project, true).then(
      (art) => {
        if (active && art) update({ baseArt: art, art });
      },
      () => {},
    );
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedPath, recovery.ready]);
  const chooseArt = (art: ProjectArtwork | null) => {
    generation.current++;
    setReading(false);
    update({ art });
  };
  const crop = (source: string, name: string, initial?: ProjectArtwork['crop']) => {
    const token = ++generation.current;
    ui.dialog({
      title: 'crop the picture',
      body: (
        <ProjectPictureCrop
          source={source}
          name={name}
          initial={initial}
          pick={(art) => {
            if (generation.current === token) update({ art });
          }}
        />
      ),
    });
  };
  const readFile = async (file?: File) => {
    if (!file || busy || !recovery.ready) return;
    const token = ++generation.current;
    setReading(true);
    setFailure('');
    try {
      const original = await readProjectFile(file);
      if (generation.current !== token) return;
      if (file.type === 'image/svg+xml') {
        const art = await svgArtwork(file, original);
        if (generation.current === token) update({ art });
      } else {
        setReading(false);
        crop(original, file.name);
      }
    } catch (error) {
      if (generation.current === token)
        setFailure(error instanceof Error ? error.message : 'picture could not be read');
    } finally {
      if (generation.current === token) setReading(false);
    }
  };
  const save = async () => {
    if (saving.current || !recovery.ready || reading) return;
    saving.current = true;
    setBusy(true);
    setFailure('');
    try {
      await recovery.flush();
      const uploaded =
        draft.art && JSON.stringify(draft.art) !== JSON.stringify(draft.baseArt)
          ? await uploadArtwork(store.userId, draft.id, draft.art)
          : undefined;
      const undo = await mutations.run(projectSavePlan(store.getSnapshot(), store.userId, draft, uploaded));
      await recovery.clear();
      if (!project) document.dispatchEvent(new CustomEvent('brief:project-created', { detail: draft.id }));
      ui.close();
      onSaved?.(draft.id);
      ui.toast(project ? 'project saved' : 'project made', undo);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'project could not be saved');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };
  return {
    ...recovery,
    store,
    ui,
    form,
    upload,
    busy,
    reading,
    failure,
    save,
    readFile,
    chooseArt,
    crop,
    drop: () => mutations.drop('projects', draft.id, true).catch(ui.report),
  };
}
