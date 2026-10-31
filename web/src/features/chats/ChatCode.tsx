import { useUI } from '../../ui/UI';
import { useNavigation } from '../../navigation/Navigation';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
export function ChatCode({ fenced }: { fenced: string }) {
  const ui = useUI(),
    nav = useNavigation(),
    language = fenced.slice(3).split('\n')[0],
    code = fenced.replace(/^```[^\n]*\n/, '').replace(/```$/, ''),
    path = code.split('\n')[0].match(/^\/\/\s+([\w./\\-]+\.[\w]+)\s*$/)?.[1];
  return (
    <div className="code-block">
      <header>
        <span>{path ?? (language || 'code')}</span>
        <div className="code-actions">
          <button
            aria-label="copy code"
            onClick={() =>
              void navigator.clipboard
                .writeText(code)
                .then(() => ui.toast('code copied'))
                .catch(ui.report)
            }
          >
            <PrototypeIcon source="chat" name="copyi" size={12} />
            copy
          </button>
          <button
            aria-label="view code"
            onClick={() =>
              ui.dialog({
                title: path ?? 'code from this message',
                wide: true,
                body: <pre className="chat-code-review">{code}</pre>,
              })
            }
          >
            view
          </button>
          {path && (
            <button
              aria-label="open code path beside"
              onClick={() => nav.open('/desk?path=' + encodeURIComponent(path), 'desk', { beside: true })}
            >
              path beside
            </button>
          )}
        </div>
      </header>
      <pre>
        {code.split('\n').map((line, index) => (
          <div
            key={index}
            className={
              language === 'diff' && line.startsWith('+')
                ? 'addition'
                : language === 'diff' && line.startsWith('-')
                  ? 'deletion'
                  : line.startsWith('//')
                    ? 'comment'
                    : ''
            }
          >
            {line || ' '}
          </div>
        ))}
      </pre>
    </div>
  );
}
