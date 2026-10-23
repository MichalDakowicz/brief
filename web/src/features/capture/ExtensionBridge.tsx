import { useEffect, useEffectEvent } from 'react';
import { guessKind, type Change } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
type CaptureRequest = {
  id: string;
  accountId?: string;
  lineId: string;
  text: string;
  url?: string;
  projectId?: string | null;
  kind?: string;
};
export function ExtensionBridge() {
  const store = useStore(),
    ui = useUI();
  const context = useEffectEvent((id: string) =>
    window.dispatchEvent(
      new CustomEvent('brief:extension-context-result', {
        detail: {
          id,
          signedIn: !store.preview,
          accountId: store.preview ? null : store.userId,
          projects: store.data.projects.map((p) => ({ id: p.id, name: p.name, color: p.color })),
          kinds: store.data.user_settings[0]?.kind_order ?? [
            'glitch',
            'removal',
            'idea',
            'question',
            'research',
            'copy',
            'design',
          ],
        },
      }),
    ),
  );
  const capture = useEffectEvent(async (request: CaptureRequest) => {
    try {
      if (store.preview) throw new Error('sign in to Brief to send this drop');
      if (request.accountId && request.accountId !== store.userId) {
        window.dispatchEvent(
          new CustomEvent('brief:extension-capture-result', {
            detail: {
              id: request.id,
              ok: false,
              code: 'account-mismatch',
              error: 'this drop belongs to another Brief account',
            },
          }),
        );
        return;
      }
      if (!/^[a-f0-9-]{36}$/i.test(request.id) || !request.text?.trim() || request.text.length > 100000)
        throw new Error('this capture is not valid');
      const kind = ['glitch', 'removal', 'idea', 'question', 'research', 'copy', 'design'].includes(request.kind ?? '')
          ? request.kind
          : guessKind(request.text),
        now = new Date().toISOString(),
        projectId = store.data.projects.some((p) => p.id === request.projectId) ? request.projectId : null,
        lines = request.text.trim().split('\n'),
        changes: Change[] = [
          {
            table: 'briefs',
            verb: 'upsert',
            row: {
              id: request.id,
              text: lines[0],
              kind,
              project_id: projectId,
              state: 'open',
              importance: 'normal',
              archived: false,
              position: 0,
              agent: null,
              created_at: now,
              updated_at: now,
            },
          },
        ];
      const note = [...lines.slice(1), request.url].filter(Boolean).join('\n');
      if (note && !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(request.lineId))
        throw new Error('this note is not valid');
      if (note)
        changes.push({
          table: 'brief_lines',
          verb: 'upsert',
          row: { id: request.lineId, brief_id: request.id, text: note, source: 'user', position: 0, created_at: now },
        });
      await store.transact(changes);
      window.dispatchEvent(new CustomEvent('brief:extension-capture-result', { detail: { id: request.id, ok: true } }));
      ui.toast('dropped from the browser');
    } catch (e) {
      window.dispatchEvent(
        new CustomEvent('brief:extension-capture-result', {
          detail: { id: request.id, ok: false, error: e instanceof Error ? e.message : String(e) },
        }),
      );
    }
  });
  useEffect(() => {
    if (store.preview) return;
    const onContext = (event: Event) => context((event as CustomEvent<{ id: string }>).detail.id);
    const onCapture = (event: Event) => {
      void capture((event as CustomEvent<CaptureRequest>).detail);
    };
    document.documentElement.dataset.briefSignedIn = 'true';
    window.addEventListener('brief:extension-context', onContext);
    window.addEventListener('brief:extension-capture', onCapture);
    return () => {
      delete document.documentElement.dataset.briefSignedIn;
      window.removeEventListener('brief:extension-context', onContext);
      window.removeEventListener('brief:extension-capture', onCapture);
    };
  }, [store.preview]);
  return null;
}
