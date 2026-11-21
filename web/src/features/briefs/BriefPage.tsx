import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { useUI } from '../../ui/UI';
import { Button, IconButton } from '../../ui/Button';
import { KindGlyph } from '../../ui/Icon';
import { useBriefActions } from './useBriefActions';
import { Media } from './Media';
import { BriefThread } from './BriefThread';
import { BriefAside } from './BriefAside';
import { BriefActions } from './BriefActions';
import { BriefProperties } from './BriefProperties';
import { useBriefKeys } from './useBriefKeys';
import { BriefText } from './BriefText';
import { wordingPlan } from './threadPlan';
import { pictureNotes } from './pictureNotes';
export function BriefPage({ id, highlight = '' }: { id: string; highlight?: string }) {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    actions = useBriefActions(),
    brief = store.data.briefs.find((b) => b.id === id),
    [editing, setEditing] = useState(false),
    [text, setText] = useState(brief?.text ?? ''),
    root = useRef<HTMLDivElement>(null),
    fileInput = useRef<HTMLInputElement>(null),
    cancelled = useRef(false),
    saving = useRef(false),
    latest = useRef(store),
    before = useRef(brief?.text ?? ''),
    editor = useRef<HTMLTextAreaElement>(null),
    [compact, setCompact] = useState(false),
    [dropZone, setDropZone] = useState(false),
    uploading = useRef(false);
  useLayoutEffect(() => {
    latest.current = store;
  }, [store]);
  useLayoutEffect(() => {
    if (!editing || !editor.current) return;
    editor.current.style.height = 'auto';
    editor.current.style.height = editor.current.scrollHeight + 'px';
  }, [text, editing]);
  const edit = () => {
    if (!brief) return;
    before.current = brief.text;
    setText(brief.text);
    cancelled.current = false;
    setEditing(true);
  };
  useBriefKeys(brief, root, edit, () => fileInput.current?.click());
  useLayoutEffect(() => {
    if (highlight) root.current?.querySelector('.thread-line mark, .thought mark')?.scrollIntoView({ block: 'center' });
  }, [id, highlight]);
  useEffect(() => {
    const thought = root.current?.querySelector('.thought,.thought-edit');
    if (!thought) return;
    const observer = new IntersectionObserver(([entry]) => setCompact(!entry.isIntersecting), {
      root: root.current?.closest('.pane-content'),
      rootMargin: '-40px 0px 0px 0px',
    });
    observer.observe(thought);
    return () => observer.disconnect();
  }, [id, editing]);
  if (!brief)
    return (
      <div className="empty-state">
        <h2>brief not here</h2>
        <Button onClick={() => nav.open('/dump')}>back to dump</Button>
      </div>
    );
  const project = store.data.projects.find((p) => p.id === brief.project_id);
  const save = async () => {
    if (cancelled.current) {
      cancelled.current = false;
      return;
    }
    if (!text.trim()) {
      setText(brief.text);
      setEditing(false);
      return;
    }
    if (saving.current) return;
    saving.current = true;
    try {
      await store.transact(wordingPlan(latest.current.data, id, before.current, text));
      setEditing(false);
      requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('.thought')?.focus());
    } finally {
      saving.current = false;
    }
  };
  const addPictures = async (files: File[], notes = false) => {
    if (uploading.current) return;
    const images = files.filter((file) => file.type.startsWith('image/'));
    if (!images.length) return;
    uploading.current = true;
    try {
      if (!latest.current.data.briefs.some((brief) => brief.id === id)) throw new Error('this brief is gone');
      if (notes) {
        const plan = pictureNotes(
          latest.current.data,
          id,
          images,
          '',
          () => crypto.randomUUID(),
          new Date().toISOString(),
        );
        await store.saveWithFiles(plan.changes, plan.notes);
      } else
        await store.saveWithFiles(
          [],
          images.map((file) => ({ file, parent: { brief_id: id } })),
        );
      ui.toast(notes ? 'picture added to your lines' : 'picture added to the cover');
    } finally {
      uploading.current = false;
    }
  };
  return (
    <div
      className={'brief-detail' + (dropZone ? ' picture-drop' : '')}
      ref={root}
      onDragOver={(event) => {
        if (![...event.dataTransfer.types].includes('Files')) return;
        event.preventDefault();
        setDropZone(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropZone(false);
      }}
      onDropCapture={() => setDropZone(false)}
      onDrop={(event) => {
        if (![...event.dataTransfer.types].includes('Files')) return;
        event.preventDefault();
        setDropZone(false);
        void addPictures(
          [...event.dataTransfer.files],
          !!(event.target as HTMLElement).closest('[aria-label="your lines"]'),
        ).catch(ui.report);
      }}
      onPaste={(event) => {
        if ((event.target as HTMLElement).closest('input,textarea,[contenteditable]')) return;
        const files = [...event.clipboardData.files];
        if (files.some((file) => file.type.startsWith('image/'))) {
          event.preventDefault();
          void addPictures(files).catch(ui.report);
        }
      }}
    >
      {brief.archived && (
        <p className="brief-archive-note">
          archived{' '}
          <button onClick={() => void actions.update([brief], { archived: false }, 'brought back').catch(ui.report)}>
            bring back
          </button>
        </p>
      )}
      <header className={'brief-page-head' + (compact ? ' compact' : '')}>
        <span className="head-kind">
          <KindGlyph kind={brief.kind} />
          {brief.kind}
        </span>
        <span className="head-project">
          ·{' '}
          <button onClick={() => (project ? nav.open('/projects/' + project.id, project.name) : nav.open('/inbox'))}>
            <i style={{ background: project?.color ?? '#9b9fa6' }} />
            {project?.name ?? 'to brief'}
          </button>
        </span>
        <span className="brief-compact-title">{brief.text}</span>
        <IconButton name="more" label="brief options" onClick={() => actions.menu([brief])} />
      </header>
      <main className="brief-main">
        <div className="brief-content">
          <header className="brief-top">
            <Media brief={brief} />
            {editing ? (
              <textarea
                ref={editor}
                className="thought-edit"
                aria-label="edit thought"
                autoFocus
                value={text}
                onChange={(e) => setText(e.target.value)}
                onBlur={() => void save().catch(ui.report)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void save().catch(ui.report);
                  }
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    cancelled.current = true;
                    setText(brief.text);
                    setEditing(false);
                    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('.thought')?.focus());
                  }
                }}
              />
            ) : (
              <h1
                className="thought"
                tabIndex={0}
                onClick={(event) => {
                  if (!(event.target as HTMLElement).closest('a')) edit();
                }}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget || e.ctrlKey || e.metaKey || e.altKey) return;
                  if (e.key === 'e' || e.key === 'Enter') {
                    e.preventDefault();
                    edit();
                  }
                }}
              >
                <BriefText text={brief.text} query={highlight} />
              </h1>
            )}
            {editing && (
              <p className="thread-hint thought-hint">
                enter saves · shift enter for a new line · esc keeps the old words
              </p>
            )}
            <BriefProperties brief={brief} />
            <BriefActions brief={brief} edit={edit} picture={() => fileInput.current?.click()} />
            <input
              ref={fileInput}
              type="file"
              hidden
              multiple
              accept="image/*"
              onChange={(e) => {
                const files = [...(e.target.files ?? [])].filter((file) => file.type.startsWith('image/'));
                e.target.value = '';
                if (files.length) void addPictures(files).catch(ui.report);
              }}
            />
          </header>
          <BriefThread brief={brief} highlight={highlight} />
        </div>
      </main>
      <BriefAside brief={brief} />
    </div>
  );
}
