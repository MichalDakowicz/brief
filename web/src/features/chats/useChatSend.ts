import { useLayoutEffect, useRef, useState } from 'react';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useDraft } from '../../lib/useDraft';
import { readLocal } from '../../lib/storage';
import { useDraftFiles } from '../capture/useDraftFiles';
import { messagePlan } from './chatPlan';
import type { Message } from '@brief/core';
import { readChatDraft, rebaseReferences, type ChatDraft, type ComposerReference } from './composerReferences';

export function useChatSend(id: string) {
  const store = useStore(),
    ui = useUI(),
    key = 'brief-web:' + store.userId + ':chat:' + id,
    [saved, setSaved] = useDraft<string | ChatDraft>(key, ''),
    draft = readChatDraft(saved),
    [files, setFiles, filesReady, restoreFiles, settled, , removeFiles, matches] = useDraftFiles(
      'brief-web:' + store.userId + ':chat-files:' + id,
    ),
    [busy, setBusy] = useState(false),
    sending = useRef(false),
    latest = useRef(store);
  useLayoutEffect(() => {
    latest.current = store;
  }, [store]);
  const onText = (text: string, references?: ComposerReference[]) => {
    const before = readChatDraft(readLocal<string | ChatDraft>(key, ''));
    setSaved({ ...before, text, references: references ?? rebaseReferences(before.text, text, before.references) });
  };
  const editing = draft.editingId;
  const useAsDraft = (message: Message) =>
    setSaved({
      text: message.text,
      references: Array.isArray(message.payload.references) ? (message.payload.references as ComposerReference[]) : [],
      retainedAttachments: Array.isArray(message.payload.attachment_ids)
        ? message.payload.attachment_ids.filter((id): id is string => typeof id === 'string')
        : [],
    });
  const setEditing = (editingId?: string) =>
    setSaved({ ...readChatDraft(readLocal<string | ChatDraft>(key, '')), editingId });
  const send = async (steer = false) => {
    if (
      !filesReady ||
      sending.current ||
      (!draft.text.trim() && !files.length && !draft.retainedAttachments?.length && !editing)
    )
      return false;
    sending.current = true;
    setBusy(true);
    const captured = draft,
      capturedFiles = [...files];
    try {
      return await navigator.locks.request(key + ':send', async () => {
        await restoreFiles();
        await settled();
        if (
          JSON.stringify(readChatDraft(readLocal<string | ChatDraft>(key, ''))) !== JSON.stringify(captured) ||
          !(await matches(capturedFiles))
        )
          throw new Error('draft changed elsewhere · review before sending');
        const uploads = capturedFiles.map((file) => ({ file, id: crypto.randomUUID(), parent: { chat_id: id } }));
        const retained = captured.retainedAttachments ?? [];
        if (
          retained.some(
            (fileId) => !latest.current.data.attachments.some((file) => file.id === fileId && file.chat_id === id),
          )
        )
          throw new Error('an attached file was removed · review the draft');
        const changes = messagePlan(
          latest.current.data,
          id,
          captured.text,
          captured.references,
          [...retained, ...uploads.map((file) => file.id!)],
          crypto.randomUUID(),
          new Date().toISOString(),
          steer,
          editing,
        );
        await store.saveWithFiles(changes, uploads);
        if (JSON.stringify(readChatDraft(readLocal<string | ChatDraft>(key, ''))) === JSON.stringify(captured))
          setSaved({ text: '', references: [] });
        await removeFiles(capturedFiles);
        setEditing(undefined);
        ui.toast(
          !navigator.onLine
            ? 'saved in this browser · waiting for connection'
            : steer
              ? 'steer request saved · waiting for host'
              : 'message saved · waiting for host',
        );
        return true;
      });
    } catch (error) {
      ui.report(error);
      return false;
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };
  const clearRetainedFiles = () =>
    setSaved({ ...readChatDraft(readLocal<string | ChatDraft>(key, '')), retainedAttachments: [] });
  return {
    draft,
    onText,
    files,
    setFiles,
    busy,
    filesReady,
    send,
    editing,
    setEditing,
    useAsDraft,
    clearRetainedFiles,
  };
}
