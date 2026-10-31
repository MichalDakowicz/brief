import { useRef, useState } from 'react';
import { isOnline, type Chat, type Change } from '@brief/core';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { useUI } from '../../ui/UI';
import { useDraft } from '../../lib/useDraft';
import { useDraftFiles } from '../capture/useDraftFiles';
import { Mark, Icon } from '../../ui/Icon';
import { ChatComposer } from './ChatComposer';
import { readChatDraft, rebaseReferences, type ChatDraft, type ComposerReference } from './composerReferences';
export function NewChat({ briefIds }: { briefIds: string[] }) {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    settings = store.data.user_settings[0],
    first = store.data.briefs.find((b) => briefIds.includes(b.id));
  const [projectId, setProject] = useState(first?.project_id ?? store.data.projects[0]?.id ?? ''),
    [folder, setFolder] = useState(''),
    [agent, setAgent] = useState<Chat['agent']>(settings?.default_agent ?? 'claude'),
    [access, setAccess] = useState<Chat['access']>(settings?.default_access ?? 'edit'),
    [model, setModel] = useState(''),
    [effort, setEffort] = useState('high'),
    [files, setFiles, filesReady, restoreFiles, , , removeFiles] = useDraftFiles(
      'brief-web:' + store.userId + ':new-chat-files',
    ),
    [busy, setBusy] = useState(false),
    sending = useRef(false);
  const [savedDraft, setSavedDraft] = useDraft<string | ChatDraft>('brief-web:' + store.userId + ':new-chat', ''),
    draft = readChatDraft(savedDraft),
    text = draft.text,
    pc = store.data.pcs.find((p) => p.id === settings?.selected_pc_id) ?? store.data.pcs[0],
    project = store.data.projects.find((p) => p.id === projectId),
    path = folder || project?.repo_path;
  const setText = (text: string, references?: ComposerReference[]) =>
    setSavedDraft({ text, references: references ?? rebaseReferences(draft.text, text, draft.references) });
  const start = async () => {
    if (!filesReady) return;
    if (sending.current || !pc || !path || (!text.trim() && !briefIds.length && !files.length)) return;
    sending.current = true;
    setBusy(true);
    try {
      await restoreFiles();
      const id = crypto.randomUUID(),
        uploads = files.map((file) => ({ id: crypto.randomUUID(), file, parent: { chat_id: id } })),
        now = new Date().toISOString(),
        changes: Change[] = [
          {
            table: 'chats',
            verb: 'upsert',
            row: {
              id,
              pc_id: pc.id,
              project_id: project?.id ?? null,
              folder_path: path,
              title: first?.text ?? (text.trim().split('\n')[0] || files[0]?.name || 'new chat').slice(0, 120),
              agent,
              access,
              model: model || null,
              effort,
              state: 'queued',
              created_at: now,
              updated_at: now,
            },
          },
          {
            table: 'chat_messages',
            verb: 'upsert',
            row: {
              id: crypto.randomUUID(),
              chat_id: id,
              role: 'user',
              text:
                text.trim() ||
                briefIds
                  .map((id) => store.data.briefs.find((b) => b.id === id)?.text)
                  .filter(Boolean)
                  .join('\n') ||
                files.map((f) => f.name).join('\n'),
              payload: {
                brief_ids: [
                  ...new Set([
                    ...briefIds,
                    ...draft.references.filter((ref) => ref.kind === 'brief').map((ref) => ref.id),
                  ]),
                ],
                references: draft.references,
                attachment_ids: uploads.map((file) => file.id),
              },
              created_at: now,
            },
          },
        ];
      await store.saveWithFiles(changes, uploads);
      setText('');
      await removeFiles(files);
      nav.open('/chats/' + id, first?.text ?? text.trim().split('\n')[0]);
      ui.toast(isOnline(pc) ? 'queued on ' + pc.name : 'saved · starts when ' + pc.name + ' is back');
    } catch (e) {
      ui.report(e);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };
  return (
    <div className="new-chat">
      <header className="chat-header">
        <h1>new chat</h1>
        <span className="mono muted">
          {pc ? pc.name + ' · ' + (isOnline(pc) ? 'ready' : 'offline') : 'no pc paired'}
        </span>
      </header>
      <div className="new-chat-greeting">
        <Mark size={48} />
        <h2>
          what should we work on{project ? ' in ' : ''}
          {project && (
            <button onClick={() => document.querySelector<HTMLSelectElement>('[data-project-picker]')?.focus()}>
              {project.name}
            </button>
          )}
          ?
        </h2>
        {!pc && (
          <button className="button live" onClick={() => nav.open('/desk')}>
            pair with your pc
          </button>
        )}
      </div>
      <div className="new-chat-bottom">
        <div className="chat-context">
          <label className="chip project-picker-chip">
            <Icon name="projects" size={15} />
            <span className="project-picker-label" aria-hidden="true">
              {project?.name ?? 'no project'}
            </span>
            <Icon name="down" size={12} />
            <select
              data-project-picker
              aria-label="project"
              value={projectId}
              onChange={(e) => {
                setProject(e.target.value);
                setFolder('');
              }}
            >
              <option value="">no project</option>
              {store.data.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="chip">
            <Icon name="folder" size={15} />
            <select aria-label="working folder" value={folder} onChange={(e) => setFolder(e.target.value)}>
              <option value="">{project?.repo_path ?? 'pick a folder'}</option>
              {store.data.trusted_folders
                .filter((f) => f.pc_id === pc?.id)
                .map((f) => (
                  <option key={String(f.id)} value={String(f.path)}>
                    {String(f.path)}
                  </option>
                ))}
            </select>
          </label>
          <span className="mono muted">runs on {pc?.name ?? 'your pc'}</span>
        </div>
        {briefIds.length > 0 && (
          <div className="chips attached-briefs">
            {briefIds.map((id) => (
              <span key={id} className="chip picked">
                {store.data.briefs.find((b) => b.id === id)?.text}
              </span>
            ))}
          </div>
        )}
        <ChatComposer
          text={text}
          references={draft.references}
          onText={setText}
          send={() => void start()}
          busy={busy || !filesReady}
          allowEmpty={files.length > 0 || briefIds.length > 0}
          projectId={project?.id}
          pcId={pc?.id}
          disabled={!pc || !path}
          access={access}
          onAccess={setAccess}
          agent={agent}
          onAgent={setAgent}
          model={model}
          onModel={setModel}
          effort={effort}
          onEffort={setEffort}
          files={files}
          removeFile={(file) => setFiles((files) => files.filter((item) => item !== file))}
          attach={(incoming) => setFiles((files) => [...files, ...incoming])}
        />
      </div>
    </div>
  );
}
