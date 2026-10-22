import { useRef, useState } from 'react';
import type { Chat } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { Icon, Mark } from '../../ui/Icon';
import { IconButton } from '../../ui/Button';
import { useDictation } from './useDictation';
type Props = {
  text: string;
  onText: (value: string) => void;
  send: (steer?: boolean) => void;
  busy?: boolean;
  disabled?: boolean;
  running?: boolean;
  access: Chat['access'];
  onAccess: (access: Chat['access']) => void;
  agent: Chat['agent'];
  onAgent?: (agent: Chat['agent']) => void;
  model: string;
  onModel: (value: string) => void;
  effort: string;
  onEffort: (value: string) => void;
  attach?: (files: File[]) => void;
};
export function ChatComposer(p: Props) {
  const store = useStore(),
    ui = useUI(),
    file = useRef<HTMLInputElement>(null),
    [picker, setPicker] = useState(''),
    voice = useDictation(p.text, p.onText),
    [choice, setChoice] = useState(0);
  const insert = (token: string) => {
    p.onText(p.text.replace(/[$@/][^\s]*$/, token + ' '));
    setPicker('');
  };
  const needle = p.text.match(/[$@/]([^\s]*)$/)?.[1]?.toLowerCase() ?? '';
  const choices =
    picker === '$'
      ? store.data.briefs.filter((b) => !b.archived).map((b) => ({ label: b.text, token: '$' + b.text }))
      : picker === '@'
        ? store.data.projects.map((p) => ({
            label: p.name,
            token: '@' + p.name,
          }))
        : ['debug', 'review', 'test', 'plan'].map((s) => ({
            label: '/' + s,
            token: '/' + s,
          }));
  const tokens = choices.filter((choice) => choice.label.toLowerCase().includes(needle));
  const models =
    p.agent === 'claude'
      ? ['opus 5.5', 'sonnet 5', 'haiku 5']
      : p.agent === 'codex'
        ? ['gpt-6.1', 'gpt-6', 'gpt-5.6']
        : ['gemini 3 pro', 'gemini 3 flash'];
  return (
    <div className="composer-wrap">
      {picker && (
        <div
          className="token-picker"
          role="listbox"
          aria-label={picker === '@' ? 'projects' : picker === '$' ? 'briefs' : 'loads'}
        >
          {tokens.slice(0, 10).map((t, i) => (
            <button
              key={t.token}
              role="option"
              aria-selected={choice === i}
              className={choice === i ? 'active' : ''}
              onClick={() => insert(t.token)}
            >
              {t.label}
            </button>
          ))}
          <div className="mono muted">enter puts it in · esc closes</div>
        </div>
      )}
      <div
        className="chat-composer"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          p.attach?.([...e.dataTransfer.files]);
        }}
      >
        <textarea
          aria-label={'reply to ' + p.agent}
          placeholder={'reply to ' + p.agent + '…'}
          value={p.text}
          onChange={(e) => {
            p.onText(e.target.value);
            const m = e.target.value.match(/(?:^|\s)([$@/])[^\s]*$/);
            setPicker(m?.[1] ?? '');
            setChoice(0);
          }}
          onPaste={(e) => {
            if (e.clipboardData.files.length) {
              e.preventDefault();
              p.attach?.([...e.clipboardData.files]);
            }
          }}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'm') {
              e.preventDefault();
              voice.toggle();
              return;
            }
            if (picker && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
              e.preventDefault();
              setChoice(
                (i) =>
                  (i + (e.key === 'ArrowDown' ? 1 : -1) + Math.min(10, tokens.length)) %
                  Math.max(1, Math.min(10, tokens.length)),
              );
              return;
            }
            if (e.key === 'Escape') {
              if (voice.listening) {
                voice.cancel();
                e.preventDefault();
              }
              setPicker('');
              e.stopPropagation();
            }
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (picker && tokens.length) insert(tokens[choice]?.token ?? tokens[0].token);
              else if (!picker && !p.disabled && !p.busy) p.send(e.ctrlKey || e.metaKey);
            }
          }}
        />
        <div className="composer-controls">
          <IconButton name="attach" label="attach files" onClick={() => file.current?.click()} />
          <button
            className="composer-access"
            onClick={() =>
              ui.menu(
                'access',
                (['ask', 'edit', 'full'] as const).map((access) => ({
                  label: access,
                  detail:
                    access === 'full'
                      ? 'everything in the trusted folder'
                      : access === 'edit'
                        ? 'ask before commands'
                        : 'read and ask',
                  action: () => p.onAccess(access),
                })),
              )
            }
          >
            {p.access}
            <Icon name="down" size={10} />
          </button>
          <button
            className="model-word"
            onClick={() =>
              ui.menu(
                'model',
                [
                  p.onAgent
                    ? {
                        label: 'agent',
                        items: (['claude', 'codex', 'antigravity'] as const).map((agent) => ({
                          label: agent,
                          action: () => p.onAgent?.(agent),
                        })),
                      }
                    : null,
                  ...models.map((model) => ({
                    label: model,
                    action: () => p.onModel(model),
                  })),
                ].filter((x) => x !== null),
              )
            }
          >
            <Mark size={15} />
            {p.model || p.agent}
            <Icon name="down" size={10} />
          </button>
          <span className="muted">·</span>
          <button
            className="text-button mono muted"
            onClick={() =>
              ui.menu(
                'effort',
                ['low', 'medium', 'high', 'extra high'].map((effort) => ({
                  label: effort,
                  action: () => p.onEffort(effort),
                })),
              )
            }
          >
            {p.effort}
            <Icon name="down" size={10} />
          </button>
          <IconButton
            name="mic"
            label={voice.listening ? 'stop dictation, ctrl m' : 'dictate, ctrl m'}
            disabled={!voice.supported}
            aria-pressed={voice.listening}
            onClick={voice.toggle}
          />
          <button
            className="send-button"
            aria-label={p.running ? 'queue message' : 'send message'}
            disabled={p.disabled || p.busy || !p.text.trim()}
            onClick={() => p.send(false)}
          >
            <Icon name="up" size={19} />
          </button>
        </div>
        <input
          type="file"
          ref={file}
          hidden
          multiple
          onChange={(e) => {
            p.attach?.([...(e.target.files ?? [])]);
            e.target.value = '';
          }}
        />
      </div>
      <div className="composer-hint mono muted">
        {voice.listening
          ? 'listening · ctrl m stops · esc discards'
          : p.running
            ? 'enter queues · ctrl enter steers'
            : 'enter sends · shift enter a new line'}
      </div>
    </div>
  );
}
