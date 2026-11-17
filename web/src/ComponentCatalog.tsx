import { useState } from 'react';
import { kinds, type Kind, type State } from '@brief/core';
import { CaptureKindChoices, InboxEmptyState, ProjectDebriefAction, inboxSorts } from '@brief/ui';
import { CaptureKindButton } from './features/capture/CaptureKinds';
import { ChipGroup } from './features/capture/ChipGroup';
import { filingKeys } from './features/capture/filingKeys';
import { BriefStateButton } from './features/briefs/BriefProperties';
import { BriefAnswerButton, ProjectDebriefButton } from './features/briefs/BriefRow';
import { InboxClear, InboxSortButton } from './features/briefs/Inbox';
import { ProjectCaptureButton } from './features/projects/ProjectCapture';
import { ProjectOverview } from './features/projects/ProjectOverview';
import { designFixture } from './data/fixture';
import { WebProjectTileIndicators } from './features/projects/ProjectTile';
import { ProjectGlyph } from './features/projects/ProjectGlyph';
import { FolderArt } from './features/projects/FolderArt';
import './styles/component-catalog.css';

const states: (State | 'back')[] = ['open', 'doing', 'blocked', 'back', 'done', 'parked'];
const tiles = [
  { label: 'No indicators', pinned: false, glitches: 0 },
  { label: 'Pinned', pinned: true, glitches: 0 },
  { label: 'Glitches', pinned: false, glitches: 3 },
  { label: 'Pinned with glitches', pinned: true, glitches: 3 },
];

export default function ComponentCatalog() {
  const [kind, setKind] = useState<Kind>('idea');
  const [guessed, setGuessed] = useState(true);
  const [message, setMessage] = useState('Try a status or debrief button.');
  const [sort, setSort] = useState<(typeof inboxSorts)[number]>('newest first');
  const [sortOpen, setSortOpen] = useState(false);
  const [folderOpen, setFolderOpen] = useState(false);
  const [overview] = useState(() => {
    const data = designFixture();
    const project = data.projects[0];
    return { project, briefs: data.briefs.filter((brief) => brief.project_id === project.id) };
  });

  return (
    <main className="component-catalog">
      <header>
        <a href="/">← Brief</a>
        <h1>Shared UI catalog</h1>
        <p>Live web components with sample data. Use Tab and Enter to check focus and activation.</p>
      </header>
      <section className="catalog-card">
        <h2>Project tile indicators</h2>
        <div className="shelf-grid catalog-tiles">
          {tiles.map(({ label, pinned, glitches }) => (
            <div key={label} className="project-tile">
              <div className="tile-main">
                <div className="project-art catalog-art">
                  <ProjectGlyph name={overview.project.icon} />
                  <WebProjectTileIndicators pinned={pinned} glitches={glitches} />
                </div>
                <strong>{label}</strong>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="catalog-card">
        <h2>Folder corner</h2>
        <div className="shelf-grid catalog-tiles">
          <div className={'folder-group' + (folderOpen ? ' open' : '')}>
            <div className="project-tile folder-tile">
              <button className="tile-main" aria-expanded={folderOpen} onClick={() => setFolderOpen(!folderOpen)}>
                <FolderArt id="sample-folder" opened={folderOpen} projects={[{ ...overview.project, folder_id: 'sample-folder' }]} />
                <strong>Sample folder</strong>
              </button>
            </div>
          </div>
        </div>
      </section>
      <section className="catalog-card">
        <h2>Brief status</h2>
        <div className="brief-detail catalog-brief">
          <div className="brief-content">
            <div className="chips properties">
              {states.map((state) => (
                <BriefStateButton
                  key={state}
                  state={state}
                  amber={state === 'blocked'}
                  onPress={() => setMessage('Status activated: ' + state)}
                />
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="catalog-card">
        <h2>Capture kind choices</h2>
        <div className="catalog-content">
          <div className="filing-block capture-kinds">
            <div className="section-label">kind it</div>
            <ChipGroup
              className="chips"
              aria-label="Sample brief kind"
              onKeyDown={(event) => {
                if (event.key !== 'Enter')
                  filingKeys(
                    event,
                    () => {},
                    () => {},
                  );
              }}
            >
              <CaptureKindChoices
                order={kinds}
                selected={kind}
                guessed={guessed}
                onChoose={(value) => {
                  setKind(value);
                  setGuessed(false);
                }}
                render={(choice) => <CaptureKindButton {...choice} tabIndex={choice.index === 0 ? 0 : -1} />}
              />
            </ChipGroup>
          </div>
          <button
            className="catalog-reset"
            onClick={() => {
              setKind('idea');
              setGuessed(true);
            }}
          >
            Reset guessed choice
          </button>
        </div>
      </section>
      <section className="catalog-card">
        <h2>Project debrief</h2>
        <div className="project-page catalog-project">
          <div className="project-main">
            <div className="project-groups">
              <div className="brief-row">
                <div />
                <div className="brief-copy">
                  <span className="brief-title">Unread result</span>
                  <ProjectDebriefAction
                    available
                    render={(copy) => (
                      <ProjectDebriefButton {...copy} onClick={() => setMessage('Debrief activated.')} />
                    )}
                  />
                </div>
              </div>
              <div className="brief-row">
                <div />
                <div className="brief-copy">
                  <span className="brief-title">No unread result</span>
                  <ProjectDebriefAction
                    available={false}
                    render={(copy) => (
                      <ProjectDebriefButton {...copy} onClick={() => setMessage('Debrief activated.')} />
                    )}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="catalog-card">
        <h2>Project capture and answers</h2>
        <div className="project-page catalog-project">
          <div className="project-main">
            <ProjectOverview
                project={{ ...overview.project, overview: 'A workspace for capturing and organizing ideas, questions, and fixes.' }}
              briefs={overview.briefs}
              openBrief={(brief) => setMessage('Brief activated: ' + brief.text)}
                editOverview={() => setMessage('Overview edit activated.')}
            />
            <ProjectCaptureButton name="Sample project" onPress={() => setMessage('Project capture activated.')} />
            <div className="project-groups">
              {[0, 1, 3].map((optionCount) => (
                <div key={optionCount} className="brief-row">
                  <div />
                  <div className="brief-copy">
                    <p className="question-preview">Which approach should we use?</p>
                    <BriefAnswerButton
                      optionCount={optionCount}
                      onPress={() => setMessage('Answer activated with ' + optionCount + ' options.')}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p role="status">{message}</p>
          </div>
        </div>
      </section>
      <section className="catalog-card">
        <h2>Inbox empty state</h2>
        <div className="reading-page inbox-page catalog-inbox">
          <header className="inbox-head">
            <h1>inbox</h1>
            <span className="inbox-count">0</span>
            <InboxSortButton sort={sort} onPress={() => setSortOpen(!sortOpen)} />
          </header>
          {sortOpen && (
            <div className="chips" aria-label="Inbox sort choices" role="group">
              {inboxSorts.map((option) => (
                <button
                  key={option}
                  className="chip"
                  aria-pressed={sort === option}
                  onClick={() => {
                    setSort(option);
                    setSortOpen(false);
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
          )}
          <InboxEmptyState count={0} render={(copy) => <InboxClear {...copy} />} />
        </div>
        <p>With 2 items, the empty state is hidden.</p>
        <InboxEmptyState count={2} render={(copy) => <InboxClear {...copy} />} />
      </section>
    </main>
  );
}
