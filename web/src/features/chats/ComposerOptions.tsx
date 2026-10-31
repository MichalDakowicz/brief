import { useUI } from '../../ui/UI';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
import type { ComposerProps } from './composerTypes';
export function ComposerOptions({ p }: { p: ComposerProps }) {
  const ui = useUI(),
    models =
      p.agent === 'claude'
        ? ['opus 5.5', 'sonnet 5', 'haiku 5']
        : p.agent === 'codex'
          ? ['gpt-6.1', 'gpt-6', 'gpt-5.6']
          : ['gemini 3 pro', 'gemini 3 flash'];
  return (
    <>
      <button
        className="composer-access"
        aria-label={'access: ' + p.access}
        disabled={p.busy || p.disabled}
        onClick={() =>
          ui.menu(
            'access',
            (['ask', 'edit', 'full'] as const).map((access) => ({
              label: access,
              checked: p.access === access,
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
        <PrototypeIcon source="chat" name="shield" size={12} />
        {p.access}
      </button>
      <button
        className="model-word"
        aria-label={'model: ' + (p.model || p.agent)}
        disabled={p.busy || p.disabled}
        onClick={() =>
          ui.menu('model', [
            {
              label: 'agent · ' + p.agent,
              disabled: !p.onAgent,
              detail: p.onAgent ? 'choose an agent' : 'locked after first send',
              ...(p.onAgent
                ? {
                    items: (['claude', 'codex', 'antigravity'] as const).map((agent) => ({
                      label: agent,
                      checked: p.agent === agent,
                      action: () => p.onAgent?.(agent),
                    })),
                  }
                : {}),
            },
            ...models.map((model) => ({ label: model, checked: p.model === model, action: () => p.onModel(model) })),
          ])
        }
      >
        {p.model || p.agent}
        <PrototypeIcon source="chat" name="chevd" size={11} />
      </button>
      <button
        className="composer-effort"
        aria-label={'effort: ' + p.effort}
        disabled={p.busy || p.disabled}
        onClick={() =>
          ui.menu(
            'effort',
            ['low', 'medium', 'high', 'extra high'].map((effort) => ({
              label: effort,
              checked: p.effort === effort,
              action: () => p.onEffort(effort),
            })),
          )
        }
      >
        {p.effort}
        <PrototypeIcon source="chat" name="chevd" size={11} />
      </button>
    </>
  );
}
