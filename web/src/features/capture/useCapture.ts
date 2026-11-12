import { useRef, useState, useEffect, useEffectEvent, type ClipboardEvent, type KeyboardEvent } from 'react';
import { guessKind, parseDump, type Change, type Kind } from '@brief/core';
import { useDraftFiles } from './useDraftFiles';
import { readCaptureFiles, type CaptureFile } from './captureFileState';
import { useStore } from '../../data/Store';
import { useDraft } from '../../lib/useDraft';
import { useUI } from '../../ui/UI';
import { useShelf } from '../projects/useShelf';
import { readLocal } from '../../lib/storage';
import { briefInsertion } from './briefInsertion';
export type Draft = { text: string; raw: boolean; kind: Kind | null; projects: string[] };
type Props = {
  projectId?: string;
  compact?: boolean;
  quick?: boolean;
  initial?: string;
  initialFiles?: File[];
  onDone?: () => void;
};
export function useCapture({ projectId, initial = '', initialFiles = [], onDone }: Props) {
  const store = useStore(),
    ui = useUI(),
    shelves = useShelf(),
    [draft, setDraft] = useDraft<Draft>('brief-web:' + store.userId + ':draft:' + (projectId ?? 'dump'), {
      text: initial,
      raw: Boolean(store.data.user_settings[0]?.preferences.raw),
      kind: null,
      projects: projectId ? [projectId] : [],
    }),
    [busy, setBusy] = useState(false),
    submitting = useRef(false),
    [firstFiles] = useState<CaptureFile[]>(() => initialFiles.map((file) => ({ file }))),
    [files, setFiles, filesReady, restoreFiles, settleFiles, replaceFile, removeFiles, filesMatch] =
      useDraftFiles<CaptureFile>(
        'brief-web:' + store.userId + ':draft-files:' + (projectId ?? 'dump'),
        firstFiles,
        readCaptureFiles,
      ),
    [crop, setCrop] = useState<CaptureFile | null>(
      firstFiles.find((entry) => entry.file.type.startsWith('image/')) ?? null,
    ),
    [splitPaste, setSplitPaste] = useState(false);
  const toggleMode = useEffectEvent(() => {
    if (input.current?.closest('.pane.focused')) setDraft({ ...draft, raw: !draft.raw });
  });
  useEffect(() => {
    const toggle = () => toggleMode();
    document.addEventListener('brief:toggle-mode', toggle);
    return () => document.removeEventListener('brief:toggle-mode', toggle);
  }, []);
  const receive = useEffectEvent(() => {
    if (initial && !draft.text.includes(initial))
      setDraft({ ...draft, text: draft.text ? draft.text + '\n' + initial : initial });
  });
  useEffect(() => {
    if (initial) receive();
  }, [initial]);
  const input = useRef<HTMLElement>(null),
    fileInput = useRef<HTMLInputElement>(null),
    kind =
      draft.kind ??
      (guessKind(draft.text) === 'idea'
        ? (store.data.user_settings[0]?.default_kind ?? 'idea')
        : guessKind(draft.text)),
    projects = store.data.projects.filter((p) => shelves.all || p.shelf_id === shelves.id),
    parsed = parseDump(draft.text, draft.raw);
  const update = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });
  const submit = async () => {
    if (!filesReady) {
      void restoreFiles().catch(ui.report);
      ui.toast('restoring attached files · try dropping again when ready');
      return;
    }
    if (submitting.current || (!parsed.length && !files.length)) return;
    submitting.current = true;
    setBusy(true);
    try {
      await navigator.locks.request('brief-web:' + store.userId + ':capture:' + (projectId ?? 'dump'), async () => {
        await restoreFiles();
        const draftKey = 'brief-web:' + store.userId + ':draft:' + (projectId ?? 'dump');
        const currentDraft = () => readLocal<Draft>(draftKey, draft);
        if (JSON.stringify(currentDraft()) !== JSON.stringify(draft) || !(await filesMatch(files))) {
          ui.toast('draft changed in another view · review it before dropping');
          return;
        }
        const changes: Change[] = [],
          ids: string[] = [],
          now = new Date().toISOString();
        const thoughts = parsed.length ? parsed : [{ text: files[0].file.name, notes: [] }];
        for (const target of draft.projects.length ? draft.projects : [null]) {
          changes.push(
            ...briefInsertion(
              store.data.briefs.filter((brief) => brief.project_id === target),
              thoughts.length,
            ).map((row): Change => ({ table: 'briefs', verb: 'update', row })),
          );
          for (const [position, thought] of thoughts.entries()) {
            const id = crypto.randomUUID();
            ids.push(id);
            changes.push({
              table: 'briefs',
              verb: 'upsert',
              row: {
                id,
                project_id: target,
                text: thought.text,
                kind,
                state: 'open',
                importance: 'normal',
                archived: false,
                position,
                agent: null,
                created_at: now,
                updated_at: now,
              },
            });
            thought.notes.forEach((text, position) =>
              changes.push({
                table: 'brief_lines',
                verb: 'upsert',
                row: {
                  id: crypto.randomUUID(),
                  brief_id: id,
                  text,
                  position,
                  source: 'user',
                  agent: null,
                  created_at: now,
                },
              }),
            );
          }
        }
        await store.saveWithFiles(
          changes,
          ids.flatMap((id) => files.map((entry) => ({ ...entry, parent: { brief_id: id } }))),
        );
        const undo = async () => {
          await store.transact(ids.map((id) => ({ table: 'briefs', verb: 'delete', row: { id } })));
          update({ ...draft, text: draft.text });
          setFiles((current) => [...current, ...files]);
        };
        if (JSON.stringify(currentDraft()) === JSON.stringify(draft))
          setDraft({
            ...draft,
            text: '',
            kind: null,
            projects: projectId
              ? [projectId]
              : store.data.user_settings[0]?.preferences.keepProject === false
                ? []
                : draft.projects,
          });
        await removeFiles(files);
        await settleFiles();
        setSplitPaste(false);
        ui.toast(
          ids.length === 1 ? 'dropped' : 'dropped ' + ids.length + ' briefs',
          () => void undo().catch(ui.report),
        );
        if (onDone) onDone();
        else input.current?.focus({ preventScroll: true });
      });
    } catch (e) {
      ui.report(e);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };
  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (splitPaste) {
        setSplitPaste(false);
        return;
      }
      input.current?.blur();
    }
    if (e.key === 'Tab' && splitPaste && !e.shiftKey) {
      e.preventDefault();
      update({ raw: true });
      setSplitPaste(false);
      return;
    }
    if (e.key === 'Tab' && !e.shiftKey) {
      const next = e.currentTarget
        .closest('.dump-layout')
        ?.querySelector<HTMLElement>('[aria-label="file it"] [tabindex="0"]');
      if (next) {
        e.preventDefault();
        next.focus();
      }
    }
    if (e.key === 'Enter' && !e.shiftKey && (!draft.raw || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void submit();
    }
    if ((e.ctrlKey || e.metaKey) && ['b', 'i'].includes(e.key)) {
      e.preventDefault();
      const field = e.currentTarget as HTMLTextAreaElement;
      if (!(field instanceof HTMLTextAreaElement)) return;
      const start = field.selectionStart,
        end = field.selectionEnd,
        mark = e.key === 'b' ? '**' : '*';
      update({ text: draft.text.slice(0, start) + mark + draft.text.slice(start, end) + mark + draft.text.slice(end) });
      requestAnimationFrame(() => field.setSelectionRange(start + mark.length, end + mark.length));
    }
  };
  const attach = (incoming: File[]) => {
    const accepted = incoming.filter((f) => f.size <= 50 * 1024 * 1024);
    if (accepted.length !== incoming.length) ui.toast('files can be up to 50 MB', undefined, true);
    const entries = accepted.map((file) => ({ file }));
    setFiles((old) => [...old, ...entries]);
    const picture = entries.find((entry) => entry.file.type.startsWith('image/'));
    if (picture) setCrop(picture);
  };
  const paste = (e: ClipboardEvent) => {
    const incoming = [...e.clipboardData.files];
    if (incoming.length) {
      e.preventDefault();
      attach(incoming);
    } else if (e.clipboardData.getData('text').split('\n').filter(Boolean).length > 1 && !draft.raw)
      setSplitPaste(true);
  };

  return {
    crop,
    setCrop,
    store,
    ui,
    shelves,
    draft,
    setDraft,
    busy,
    files,
    setFiles,
    replaceFile,
    removeFiles,
    splitPaste,
    setSplitPaste,
    input,
    fileInput,
    kind,
    projects,
    parsed,
    update,
    submit,
    onKey,
    attach,
    paste,
  };
}
