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
      <section>
        <h2>Project tile indicators</h2>
        <div className="catalog-tiles">
          {tiles.map(({ label, pinned, glitches }) => (
            <div key={label} className="shelf-grid">
              <div className="project-art catalog-art"><WebProjectTileIndicators pinned={pinned} glitches={glitches} /></div>
              <p>{label}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="brief-detail">
        <h2>Brief status</h2>
        <div className="chips properties">
          {states.map((state) => (
            <BriefStateButton key={state} state={state} amber={state === 'blocked'} onPress={() => setMessage('Status activated: ' + state)} />
          ))}
        </div>
      </section>
      <section className="capture-kinds">
        <h2>Capture kind choices</h2>
        <ChipGroup className="chips" aria-label="Sample brief kind" onKeyDown={(event) => {
          if (event.key !== 'Enter') filingKeys(event, () => {}, () => {});
        }}>
          <CaptureKindChoices order={kinds} selected={kind} guessed={guessed}
            onChoose={(value) => { setKind(value); setGuessed(false); }}
            render={(choice) => <CaptureKindButton {...choice} tabIndex={choice.index === 0 ? 0 : -1} />}
          />
        </ChipGroup>
        <button className="catalog-reset" onClick={() => { setKind('idea'); setGuessed(true); }}>Reset guessed choice</button>
      </section>
      <section className="project-page catalog-debrief">
        <h2>Project debrief</h2>
        <div className="brief-copy">
          <span>Unread result</span>
          <ProjectDebriefAction available render={(copy) => <ProjectDebriefButton {...copy} onClick={() => setMessage('Debrief activated.')} />} />
        </div>
        <div className="brief-copy">
          <span>No unread result</span>
          <ProjectDebriefAction available={false} render={(copy) => <ProjectDebriefButton {...copy} onClick={() => setMessage('Debrief activated.')} />} />
        </div>
        <p role="status">{message}</p>
      </section>
      <section className="project-page">
        <h2>Project capture and answers</h2>
        <ProjectOverview project={overview.project} shelfName="Sample shelf" briefs={overview.briefs}
          openBrief={(brief) => setMessage('Brief activated: ' + brief.text)} />
        <ProjectCaptureButton name="Sample project" onPress={() => setMessage('Project capture activated.')} />
        <div className="chips">
          {[0, 1, 3].map((optionCount) => (
            <BriefAnswerButton key={optionCount} optionCount={optionCount} onPress={() => setMessage('Answer activated with ' + optionCount + ' options.')} />
          ))}
        </div>
      </section>
      <section>
        <h2>Inbox empty state</h2>
        <div className="inbox-head">
          <InboxSortButton sort={sort} onPress={() => setSortOpen(!sortOpen)} />
        </div>
        {sortOpen && <div className="chips" aria-label="Inbox sort choices" role="group">
          {inboxSorts.map((option) => (
            <button key={option} className="chip" aria-pressed={sort === option} onClick={() => {
              setSort(option);
              setSortOpen(false);
            }}>{option}</button>
          ))}
        </div>}
        <InboxEmptyState count={0} render={(copy) => <InboxClear {...copy} />} />
        <p>With 2 items, the empty state is hidden.</p>
        <InboxEmptyState count={2} render={(copy) => <InboxClear {...copy} />} />
      </section>
    </main>
  );
}
