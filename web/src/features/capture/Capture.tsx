import { CaptureEditor } from './CaptureEditor';
import { captureDropLabel } from '@brief/ui';
import { CropDialog } from './CropDialog';
import { cropCaptureFile } from './captureFileState';
import { Button } from '../../ui/Button';
import { BriefList } from '../briefs/BriefList';
import { useCapture } from './useCapture';
import { CaptureFiling } from './CaptureFiling';
import { CaptureFiles } from './CaptureFiles';
import { CaptureKinds } from './CaptureKinds';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
import { useEffect, useId, useRef, useState } from 'react';
type Props = {
  projectId?: string;
  compact?: boolean;
  quick?: boolean;
  initial?: string;
  initialFiles?: File[];
  onDone?: () => void;
};
export function Capture({ projectId, compact = false, quick = false, initial = '', initialFiles = [], onDone }: Props) {
  const capture = useCapture({ projectId, compact, quick, initial, initialFiles, onDone });
  const hintId = useId(),
    [focused, setFocused] = useState(!compact),
    [online, setOnline] = useState(navigator.onLine),
    [dragging, setDragging] = useState(false),
    dragDepth = useRef(0);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  const {
    crop,
    setCrop,
    store,
    draft,
    busy,
    files,
    replaceFile,
    removeFiles,
    ui,
    splitPaste,
    setSplitPaste,
    input: inputRef,
    fileInput,
    parsed,
    update,
    submit,
    onKey,
    attach,
    paste,
  } = capture;
  return (
    <div className={'dump-layout ' + (compact ? 'compact ' : '') + (quick ? 'quick' : '')}>
      <div
        className={'capture-column ' + (dragging ? 'file-landing' : '')}
        onDragEnter={(e) => {
          if (e.dataTransfer.types.includes('Files')) {
            e.preventDefault();
            dragDepth.current++;
            setDragging(true);
          }
        }}
        onDragLeave={() => {
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (!dragDepth.current) setDragging(false);
        }}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('Files')) e.preventDefault();
        }}
        onDrop={(e) => {
          if (e.dataTransfer.files.length) {
            e.preventDefault();
            e.stopPropagation();
            dragDepth.current = 0;
            setDragging(false);
            attach([...e.dataTransfer.files]);
          }
        }}
      >
        <div className="capture-field">
          <CaptureEditor
            raw={draft.raw}
            value={draft.text}
            inputRef={inputRef}
            onText={(text) => update({ text })}
            onKey={onKey}
            onPaste={paste}
            autoFocus={!compact}
            hintId={hintId}
            onFocusChange={setFocused}
            placeholder={
              projectId
                ? 'drop into ' + (store.data.projects.find((p) => p.id === projectId)?.name ?? 'project') + '…'
                : draft.raw
                  ? 'one thought per line…'
                  : 'what just hit you?'
            }
          />
          {files.length > 0 && (
            <CaptureFiles
              files={files.map((entry) => entry.file)}
              remove={(index) => void removeFiles([files[index]]).catch(ui.report)}
              crop={(file) => setCrop(files.find((entry) => entry.file === file) ?? null)}
            />
          )}
        </div>
        <div className="capture-hint-row">
          <button
            className="round"
            title="add a picture or file"
            aria-label="add a picture or file"
            onClick={() => fileInput.current?.click()}
          >
            <PrototypeIcon source="capture" name="image" size={18} />
          </button>
          <span className="mono muted" id={hintId}>
            {!online ? (
              'saved in this browser · syncs when you’re back'
            ) : splitPaste ? (
              <>
                <button
                  className="text-button live"
                  onClick={() => {
                    update({ raw: true });
                    setSplitPaste(false);
                  }}
                >
                  split into briefs <kbd>tab</kbd>
                </button>{' '}
                ·{' '}
                <button
                  className="text-button"
                  onClick={() => {
                    setSplitPaste(false);
                    inputRef.current?.focus();
                  }}
                >
                  keep as notes <kbd>esc</kbd>
                </button>
              </>
            ) : !focused ? (
              <>
                <kbd>n</kbd> or click to start
              </>
            ) : draft.raw ? (
              <>
                <kbd>enter</kbd> a line · <kbd>ctrl enter</kbd> drops {parsed.length || ''}
              </>
            ) : (
              <>
                <kbd>enter</kbd> drops · <kbd>shift enter</kbd> a note
              </>
            )}
          </span>
          <Button
            tone={parsed.length || files.length ? 'live' : 'normal'}
            className="drop-button"
            aria-busy={busy}
            disabled={busy || (!parsed.length && !files.length)}
            onClick={() => void submit()}
          >
            <PrototypeIcon source="capture" name="dump" size={18} />
            {captureDropLabel(draft.raw ? parsed.length : 1, busy)}
          </Button>
        </div>
        <input
          ref={fileInput}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            attach([...(e.target.files ?? [])]);
            e.target.value = '';
          }}
        />
        {!compact && <CaptureFiling capture={capture} />}
        {compact && <CaptureKinds capture={capture} />}
      </div>
      {!compact && !quick && (
        <aside className="lately">
          <h2 className="section-label">lately</h2>
          {!store.data.briefs.some((brief) => !brief.archived) && (
            <div className="lately-empty">
              <strong>nothing dropped yet</strong>
              <p>Your latest twenty briefs will appear here.</p>
            </div>
          )}
          <BriefList
            briefs={[...store.data.briefs]
              .filter((b) => !b.archived)
              .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
              .slice(0, 20)}
            label="lately"
            recent
          />
        </aside>
      )}
      {crop && (
        <CropDialog
          file={crop.original ?? crop.file}
          initial={crop.crop}
          close={() => setCrop(null)}
          onUse={(file, coordinates) => replaceFile(crop, cropCaptureFile(crop, file, coordinates))}
        />
      )}{' '}
    </div>
  );
}
