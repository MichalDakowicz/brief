import { CaptureEditor } from './CaptureEditor';
import { CropDialog } from './CropDialog';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { BriefList } from '../briefs/BriefList';
import { useCapture } from './useCapture';
import { CaptureFiling } from './CaptureFiling';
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
  const {
    crop,
    setCrop,
    store,
    draft,
    busy,
    files,
    setFiles,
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
        className="capture-column"
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('Files')) e.preventDefault();
        }}
        onDrop={(e) => {
          if (e.dataTransfer.files.length) {
            e.preventDefault();
            e.stopPropagation();
            attach([...e.dataTransfer.files]);
          }
        }}
      >
        <div className="capture-field">
          {draft.raw ? (
            <textarea
              ref={(node) => {
                inputRef.current = node;
              }}
              data-capture
              autoFocus={!compact}
              aria-label="raw list, one brief per line"
              aria-describedby="capture-hint"
              placeholder={
                projectId
                  ? 'drop into ' + (store.data.projects.find((p) => p.id === projectId)?.name ?? 'project') + '…'
                  : draft.raw
                    ? 'one thought per line…'
                    : 'what just hit you?'
              }
              rows={compact ? 1 : Math.max(3, Math.min(9, draft.text.split('\n').length + 1))}
              value={draft.text}
              onChange={(e) => update({ text: e.target.value })}
              onKeyDown={onKey}
              onPaste={paste}
            />
          ) : (
            <CaptureEditor
              value={draft.text}
              inputRef={inputRef}
              onText={(text) => update({ text })}
              onKey={onKey}
              onPaste={paste}
              autoFocus={!compact}
              placeholder={
                projectId
                  ? 'drop into ' + (store.data.projects.find((p) => p.id === projectId)?.name ?? 'project') + '…'
                  : 'what just hit you?'
              }
            />
          )}
          {files.length > 0 && (
            <div className="attachment-tray">
              {files.map((file, i) => (
                <span className="chip" key={i}>
                  <Icon name={file.type.startsWith('image/') ? 'image' : 'doc'} size={16} />
                  {file.name}
                  <button
                    aria-label={'remove ' + file.name}
                    onClick={() => setFiles((old) => old.filter((_, n) => n !== i))}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="capture-hint-row">
          <button
            className="round"
            title="add a picture or file"
            aria-label="add a picture or file"
            onClick={() => fileInput.current?.click()}
          >
            <Icon name="image" size={18} />
          </button>
          <span className="mono muted" id="capture-hint">
            {!navigator.onLine ? (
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
                · keep as notes <kbd>esc</kbd>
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
            disabled={busy || (!parsed.length && !files.length)}
            onClick={() => void submit()}
          >
            {draft.raw && parsed.length > 1 ? 'drop ' + parsed.length : 'drop'}
            <Icon name="downArrow" size={16} />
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
      </div>
      {!compact && !quick && (
        <aside className="lately">
          <h2 className="section-label">lately</h2>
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
          file={crop}
          close={() => setCrop(null)}
          use={(file) => setFiles((old) => old.map((f) => (f === crop ? file : f)))}
        />
      )}{' '}
    </div>
  );
}
