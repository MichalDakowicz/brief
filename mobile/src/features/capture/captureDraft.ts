import type { Kind } from '../../lib/model';
import type { DraftPhoto } from '../../lib/draftPicture';

export type CaptureDraft = { text: string; projectIds: string[]; kind: Kind; explicitKind: boolean; picture: DraftPhoto | null };

export function captureDefaults(draft: CaptureDraft, defaultKind: Kind): CaptureDraft {
  return !draft.text.trim() && !draft.picture && !draft.explicitKind && draft.kind !== defaultKind ? { ...draft, kind: defaultKind } : draft;
}

export function completeCapture(current: CaptureDraft, sent: CaptureDraft, settings: { defaultKind: Kind; keepProject: boolean; projectId?: string }): CaptureDraft {
  if (current.text !== sent.text) return current;
  const projectsChanged = current.projectIds.join('\n') !== sent.projectIds.join('\n');
  const kindChanged = current.kind !== sent.kind || current.explicitKind !== sent.explicitKind;
  return { ...current, text: '', picture: current.picture === sent.picture ? null : current.picture,
    projectIds: projectsChanged || settings.keepProject ? current.projectIds : settings.projectId ? [settings.projectId] : [],
    kind: kindChanged ? current.kind : settings.defaultKind, explicitKind: kindChanged && current.explicitKind };
}
