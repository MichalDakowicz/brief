import { useEffect, useState } from 'react';
import type { Project } from '@brief/core';
import { supabase, checked } from '../../lib/supabase';
import type { ArtColumns, ProjectArtwork } from './projectArtworkValue';
import { svgArtwork } from './ProjectArtwork';
import { getRecord, putRecord } from '../../data/persistence';

const bucket = () => supabase.storage.from('brief-files');
const cache = new Map<string, Promise<string>>();

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('The picture could not be read.'));
    reader.readAsDataURL(blob);
  });
}

function download(path: string): Promise<string> {
  if (import.meta.env.DEV && path.startsWith('design-preview')) return getRecord<string>('preview-art:' + path).then(value => { if (!value) throw new Error('preview artwork missing'); return value; });
  let hit = cache.get(path);
  if (!hit) {
    hit = checked(bucket().download(path)).then((blob) => toDataUrl(blob as Blob));
    hit.catch(() => cache.delete(path));
    cache.set(path, hit);
  }
  return hit;
}

export async function loadArtwork(project: Project, withOriginal = false): Promise<ProjectArtwork | null> {
  if (!project.art_kind || !project.art_path) return null;
  let source = await download(project.art_path);
  if (project.art_kind === 'svg') {
    const blob = await (await fetch(source)).blob();
    source = (await svgArtwork(new File([blob], project.art_name ?? 'icon.svg', { type: 'image/svg+xml' }), source)).source;
  }
  const original = withOriginal && project.art_original_path ? await download(project.art_original_path) : source;
  return {
    kind: project.art_kind,
    source,
    original,
    name: project.art_name ?? 'icon',
    crop: project.art_crop ?? undefined,
    path: project.art_path,
    originalPath: project.art_original_path ?? undefined,
  };
}

export function useProjectArtworks(projects: Project[]): Record<string, ProjectArtwork> {
  const key = projects.map((p) => p.id + ':' + (p.art_path ?? '')).join('|');
  const [loaded, setLoaded] = useState<Record<string, ProjectArtwork>>({});
  useEffect(() => {
    let active = true;
    void Promise.all(
      projects.map((p) =>
        loadArtwork(p).then(
          (art) => [p.id, art] as const,
          () => [p.id, null] as const,
        ),
      ),
    ).then((entries) => {
      if (active) setLoaded(Object.fromEntries(entries.filter((e): e is [string, ProjectArtwork] => !!e[1])));
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return loaded;
}

export function useProjectArtwork(project: Project | undefined): ProjectArtwork | null {
  const list = useProjectArtworks(project ? [project] : []);
  return project ? (list[project.id] ?? null) : null;
}

async function put(path: string, dataUrl: string) {
  if (import.meta.env.DEV && path.startsWith('design-preview')) { await putRecord('preview-art:' + path, dataUrl); return path; }
  const blob = await (await fetch(dataUrl)).blob();
  await checked(bucket().upload(path, blob, { contentType: blob.type, upsert: false }));
  return path;
}

// A fresh path per save, so cached copies and undo never see changed bytes.
export async function uploadArtwork(userId: string, projectId: string, art: ProjectArtwork): Promise<ArtColumns> {
  const base = `${userId}/project-art/${projectId}/${crypto.randomUUID()}`;
  const art_path = art.path ?? (await put(base, art.source));
  const art_original_path =
    art.originalPath ?? (art.kind === 'picture' ? await put(base + '-original', art.original) : null);
  return { art_kind: art.kind, art_path, art_original_path, art_name: art.name, art_crop: art.crop ?? null };
}
