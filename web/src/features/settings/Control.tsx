import { useRef, useState } from 'react';
import type { Control as Definition } from './schema';
export function Control({
  definition: d,
  value,
  onChange,
}: {
  definition: Definition;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const source = String(value ?? d.value ?? ''),
    [draft, setDraft] = useState({ source, text: source }),
    cancel = useRef(false);
  const text = draft.source === source ? draft.text : source;
  return (
    <div className={'setting-control ' + d.type}>
      <div className="setting-copy">
        <label htmlFor={'setting-' + d.key}>{d.label}</label>
        {d.help && <p>{d.help}</p>}
      </div>
      {d.type === 'toggle' ? (
        <button
          id={'setting-' + d.key}
          className="switch"
          role="switch"
          aria-label={d.label}
          aria-checked={Boolean(value ?? d.value)}
          onClick={() => onChange(!Boolean(value ?? d.value))}
        >
          <span />
        </button>
      ) : d.type === 'segment' ? (
        <div className="segments" role="group" aria-label={d.label}>
          {d.options?.map((option) => (
            <button
              key={option}
              aria-pressed={(value ?? d.value) === option}
              className={(value ?? d.value) === option ? 'active' : ''}
              onClick={() => onChange(option)}
            >
              {option}
            </button>
          ))}
        </div>
      ) : (
        <input
          id={'setting-' + d.key}
          type={d.type === 'time' ? 'time' : 'text'}
          aria-label={d.label}
          value={text}
          onChange={(e) => setDraft({ source, text: e.target.value })}
          onBlur={() => {
            if (!cancel.current && text !== source) onChange(text);
            cancel.current = false;
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.currentTarget.blur();
            }
            if (e.key === 'Escape') {
              cancel.current = true;
              setDraft({ source, text: source });
              e.currentTarget.blur();
            }
          }}
        />
      )}
    </div>
  );
}
