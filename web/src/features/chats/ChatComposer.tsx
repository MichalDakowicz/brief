import { useLayoutEffect, useRef, useState } from 'react';
import { Icon } from '../../ui/Icon';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
import { useDictation } from './useDictation';
import { ComposerOptions } from './ComposerOptions';
import { ComposerFiles } from './ComposerFiles';
import { useComposerTokens } from './useComposerTokens';
import type { ComposerProps } from './composerTypes';

export function ChatComposer(p: ComposerProps) {
  const file = useRef<HTMLInputElement>(null),
    field = useRef<HTMLTextAreaElement>(null),
    voice = useDictation(p.text, p.onText),
    tokens = useComposerTokens(p, field),
    [drag, setDrag] = useState(false);
  useLayoutEffect(() => {
    if (!field.current) return;
    field.current.style.height = 'auto';
    field.current.style.height = Math.min(140, Math.max(22, field.current.scrollHeight)) + 'px';
  }, [p.text]);
  const blocked = p.busy || p.disabled;
  const hint = voice.listening
    ? 'listening · ctrl m stops · esc discards'
    : p.running
      ? 'enter queues · ctrl enter steers'
      : 'enter sends · shift enter a new line';
  return (
    <div className="composer-wrap">
      {tokens.match && (
        <div className="token-picker">
          <header>
            {tokens.match.kind === '$' ? '$ briefs' : tokens.match.kind === '@' ? '@ saved paths' : '/ commands'}
            {tokens.match.kind === '$' && p.projectId && (
              <button onMouseDown={(event) => event.preventDefault()} onClick={() => tokens.setOther(!tokens.other)}>
                {tokens.other ? 'this project' : 'other projects'}
              </button>
            )}
          </header>
          <div
            id={tokens.listId}
            role="listbox"
            aria-label={tokens.match.kind === '$' ? 'briefs' : tokens.match.kind === '@' ? 'files' : 'commands'}
          >
            {tokens.rows.map((row, index) => (
              <button
                key={row.id}
                role="option"
                id={tokens.listId + '-' + index}
                aria-selected={tokens.choice === index}
                className={tokens.choice === index ? 'active' : ''}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => tokens.choose(index)}
              >
                <Icon name={row.kind === 'brief' ? 'doc' : row.kind === 'file' ? 'attach' : 'terminal'} size={14} />
                {row.label}
              </button>
            ))}
            {!tokens.rows.length && (
              <p>
                no matching{' '}
                {tokens.match.kind === '$' ? 'briefs' : tokens.match.kind === '@' ? 'saved paths' : 'commands'}
              </p>
            )}
          </div>
          <footer>
            ↑ ↓ move · enter inserts ·{' '}
            {tokens.match.kind === '$'
              ? 'tab other projects · '
              : tokens.match.kind === '@'
                ? 'ctrl enter opens beside · '
                : ''}
            esc closes
          </footer>
        </div>
      )}
      <div
        className={'chat-composer' + (drag ? ' dragging' : '')}
        onDragOver={(event) => {
          if ([...event.dataTransfer.types].includes('Files') && !blocked) {
            event.preventDefault();
            setDrag(true);
          }
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDrag(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDrag(false);
          if (!blocked) p.attach?.([...event.dataTransfer.files]);
        }}
      >
        <ComposerFiles files={p.files ?? []} remove={(file) => p.removeFile?.(file)} />
        {voice.listening && (
          <p className="voice-status" role="status">
            listening · ctrl m stops · esc discards
          </p>
        )}
        <textarea
          ref={field}
          rows={1}
          aria-label={'reply to ' + p.agent}
          placeholder={'reply to ' + p.agent + '…'}
          disabled={blocked}
          value={p.text}
          aria-expanded={!!tokens.match}
          aria-haspopup="listbox"
          aria-controls={tokens.match ? tokens.listId : undefined}
          aria-activedescendant={tokens.match && tokens.rows.length ? tokens.listId + '-' + tokens.choice : undefined}
          onChange={(event) => {
            p.onText(event.target.value);
            tokens.inspect(event.target.value, event.target.selectionStart);
          }}
          onClick={() => tokens.inspect()}
          onSelect={() => {
            if (tokens.match) tokens.inspect();
          }}
          onBlur={() => tokens.close()}
          onPaste={(event) => {
            if (event.clipboardData.files.length && p.attach) {
              event.preventDefault();
              p.attach([...event.clipboardData.files]);
            }
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'm') {
              event.preventDefault();
              tokens.close();
              voice.toggle();
              return;
            }
            if (event.key === 'Escape') {
              if (voice.listening) {
                voice.cancel();
                event.preventDefault();
              }
              if (tokens.match) {
                tokens.close();
                event.preventDefault();
              }
              event.stopPropagation();
              return;
            }
            if (tokens.match) {
              if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
                event.preventDefault();
                tokens.setChoice(
                  (old) =>
                    (old + (event.key === 'ArrowDown' ? 1 : -1) + tokens.rows.length) % Math.max(1, tokens.rows.length),
                );
                return;
              }
              if (event.key === 'Tab' && tokens.match.kind === '$') {
                event.preventDefault();
                tokens.setOther(!tokens.other);
                tokens.setChoice(0);
                return;
              }
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                if ((event.ctrlKey || event.metaKey) && tokens.match.kind === '@') tokens.openFile();
                else tokens.choose(tokens.choice);
                return;
              }
              if (event.key === 'Tab') tokens.close();
            }
            if (event.key === 'ArrowUp' && !p.text && !voice.listening && p.editLastQueued) {
              event.preventDefault();
              p.editLastQueued();
              return;
            }
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              if (!blocked && !voice.listening) p.send(event.ctrlKey || event.metaKey);
            }
          }}
        />
        {!!p.references?.length && (
          <div className="composer-references">
            {p.references.map((ref) => (
              <span key={ref.start + ':' + ref.id}>{ref.token}</span>
            ))}
          </div>
        )}
        <div className="composer-controls">
          <button
            className="composer-tool"
            aria-label="attach files"
            disabled={blocked}
            onClick={() => file.current?.click()}
          >
            <PrototypeIcon source="chat" name="plus" size={17} />
          </button>
          <ComposerOptions p={p} />
          <span className="composer-spacer" />
          <button
            className="composer-tool"
            aria-label={voice.listening ? 'stop dictation, ctrl m' : 'dictate, ctrl m'}
            disabled={!voice.supported || blocked}
            aria-pressed={voice.listening}
            onClick={() => {
              tokens.close();
              voice.toggle();
            }}
          >
            <PrototypeIcon source="chat" name="mic" size={17} />
          </button>
          <button
            className="send-button"
            aria-label={p.running ? 'queue message' : 'send message'}
            disabled={blocked || voice.listening || (!p.text.trim() && !p.allowEmpty)}
            onClick={() => p.send(false)}
          >
            <PrototypeIcon source="chat" name="send" size={18} />
          </button>
        </div>
        <input
          ref={file}
          type="file"
          hidden
          multiple
          onChange={(event) => {
            if (!blocked) p.attach?.([...(event.target.files ?? [])]);
            event.target.value = '';
          }}
        />
        {drag && (
          <div className="composer-drop">
            <b>drop files here</b>
            <span>kept with this message</span>
          </div>
        )}
      </div>
      <div className="composer-hint mono muted">{hint}</div>
    </div>
  );
}
