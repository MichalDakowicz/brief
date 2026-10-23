import { kinds } from '@brief/core';
import { Icon, KindGlyph } from '../../ui/Icon';
import type { useCapture } from './useCapture';
export function CaptureFiling({ capture }: { capture: ReturnType<typeof useCapture> }) {
  const { shelves, draft, projects, kind, update } = capture;
  return (
    <>
      <div className="filing-block">
        <div className="row spread section-label">
          <span>file it {draft.projects.length > 1 && <b className="count live">{draft.projects.length}</b>}</span>
          <button className="text-button" onClick={shelves.menu}>
            {shelves.name}
            <Icon name="down" size={12} />
          </button>
        </div>
        <div className="chips" role="group" aria-label="file it">
          <button
            className={'chip ' + (!draft.projects.length ? 'picked' : '')}
            aria-pressed={!draft.projects.length}
            onClick={() => update({ projects: [] })}
          >
            to brief
          </button>
          {projects
            .sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.position - b.position)
            .map((p) => (
              <button
                key={p.id}
                className={'chip ' + (draft.projects.includes(p.id) ? 'picked' : '')}
                aria-pressed={draft.projects.includes(p.id)}
                onClick={(e) =>
                  update({
                    projects:
                      e.ctrlKey || e.metaKey || e.shiftKey
                        ? draft.projects.includes(p.id)
                          ? draft.projects.filter((id) => id !== p.id)
                          : [...draft.projects, p.id]
                        : draft.projects.length === 1 && draft.projects[0] === p.id
                          ? []
                          : [p.id],
                  })
                }
              >
                <span style={{ color: p.color }}>
                  <Icon name={p.icon} size={14} />
                </span>
                {p.name}
              </button>
            ))}
        </div>
      </div>
      <div className="filing-block">
        <div className="section-label">kind it</div>
        <div className="chips" role="group" aria-label="kind it">
          {kinds.map((k) => (
            <button
              key={k}
              className={'chip ' + (kind === k ? 'picked' : '')}
              aria-pressed={kind === k}
              onClick={() => update({ kind: k })}
            >
              <KindGlyph kind={k} />
              {k}
            </button>
          ))}
        </div>
      </div>
      <button className="mode-toggle mono muted" aria-pressed={draft.raw} onClick={() => update({ raw: !draft.raw })}>
        {draft.raw ? 'raw list · one brief per line' : 'one thought'} <Icon name="down" size={12} />
      </button>
    </>
  );
}
