import { state, icon } from './W003-model.js';

const statuses = [
  { label: 'needs you', count: 1, color: '#FBBF24', width: 4.2 },
  { label: 'on it', count: 2, color: '#A3E635', width: 8.3 },
  { label: 'back', count: 1, color: '#7FB52A', width: 4.2 },
  { label: 'up next', count: 6, color: '#4A4F57', width: 25 },
  { label: 'done', count: 12, color: '#2E3238', width: 50 },
  { label: 'parked', count: 2, color: '#23262B', width: 8.3 },
];
const kinds = [
  { name: 'glitch', count: 9, width: 100 },
  { name: 'idea', count: 6, width: 67 },
  { name: 'removal', count: 3, width: 33 },
  { name: 'question', count: 3, width: 33 },
  { name: 'research', count: 2, width: 22 },
  { name: 'copy', count: 1, width: 11 },
];
const desk = [
  { title: 'rail-icons', meta: 'worktree · 3 files changed', color: '#A3E635' },
  { title: 'localhost:3000', meta: 'next dev · running', color: '#A3E635' },
  { title: 'brief web 1.4.0', meta: 'shipped · 2 d ago', color: '#9B9FA6' },
  { title: '$test', meta: '42 passed · 12 m ago', color: '#9B9FA6' },
  { title: '$deploy', meta: 'waits for the redirect fix', color: '#FBBF24' },
];

export function figuresHtml() {
  return `
    <aside class="figures" aria-label="Project figures">
      <div class="figure-edge" role="slider" tabindex="0" aria-label="Figures width"
        aria-valuemin="260" aria-valuemax="440" aria-valuenow="${state.figureWidth}">
        <span class="figure-grip" aria-hidden="true"></span>
      </div>
      <div class="figure-content">
        <div class="figure-head">
          <h2>figures</h2><span class="figure-project">brief · 27</span>
          <button class="figure-close" data-action="figures" aria-label="close the figures"
            title="close the figures">${icon('x', 14)}</button>
        </div>
        <div class="figure-section">where it stands</div>
        <div class="status-bar" aria-hidden="true">
          ${statuses
            .map(
              (status) => `
            <span style="width:${status.width}%;background:${status.color}"></span>
          `,
            )
            .join('')}
        </div>
        <div class="status-legend">
          ${statuses
            .map(
              (status) => `
            <div class="status-item">
              <i style="background:${status.color}" aria-hidden="true"></i>
              <span>${status.label}</span><span class="figure-count">${status.count}</span>
            </div>
          `,
            )
            .join('')}
        </div>
        <div class="figure-spacer" aria-hidden="true"></div>
        <div class="figure-section">by kind</div>
        ${kinds
          .map(
            (kind) => `
          <div class="kind-row">
            ${icon('k-' + kind.name, 15)}
            <span class="kind-copy">${kind.name}
              <span class="kind-track" aria-hidden="true">
                <span style="width:${kind.width}%"></span>
              </span>
            </span>
            <span class="kind-count">${kind.count}</span>
          </div>
        `,
          )
          .join('')}
        <div class="figure-spacer" aria-hidden="true"></div>
        <div class="figure-section">its desk<span>michu-pc</span></div>
        ${desk
          .map(
            (item) => `
          <div class="figure-desk-item">
            <i style="background:${item.color}" aria-hidden="true"></i>
            <span><b>${item.title}</b><span>${item.meta}</span></span>
          </div>
        `,
          )
          .join('')}
      </div>
      <output class="figure-width" hidden></output>
    </aside>
  `;
}
