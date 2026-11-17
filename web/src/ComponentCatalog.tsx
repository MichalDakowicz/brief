import { useState } from 'react';
import { kinds, type Kind, type State } from '@brief/core';
import { CaptureKindChoices, InboxEmptyState, ProjectDebriefAction } from '@brief/ui';
import { CaptureKindButton } from './features/capture/CaptureKinds';
import { ChipGroup } from './features/capture/ChipGroup';
import { filingKeys } from './features/capture/filingKeys';
import { BriefStateButton } from './features/briefs/BriefProperties';
import { ProjectDebriefButton } from './features/briefs/BriefRow';
import { InboxClear } from './features/briefs/Inbox';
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
      <section>
        <h2>Inbox empty state</h2>
        <InboxEmptyState count={0} render={(copy) => <InboxClear {...copy} />} />
        <p>With 2 items, the empty state is hidden.</p>
        <InboxEmptyState count={2} render={(copy) => <InboxClear {...copy} />} />
      </section>
    </main>
  );
}
