import { initAnswer } from './inbox-answer.js';
import { state, icon, update } from './inbox-state.js';
import { initFiling } from './inbox-filing.js';
import { initControls } from './inbox-controls.js';
import { initInboxList } from './inbox-list.js';
import { initInboxDrag } from './inbox-drag.js';
const symbols = document.createElement('div');
symbols.hidden = true;
symbols.innerHTML = await (await fetch('inbox-icons.svg')).text();
document.body.append(symbols);
try {
  document.body.dataset.motion = localStorage.getItem('brief.w001.motion') || 'system';
} catch {
  /* System preference. */
}
const filing = initFiling(),
  context = initControls(filing),
  picked = initInboxList(filing, context);
initInboxDrag(picked);
document.querySelector('#rail-sort-icon').innerHTML = icon('sortdn', 18);
document.querySelector('#rail-new-icon').innerHTML = icon('dump', 18);
document.querySelector('#empty-inbox-icon').innerHTML = icon('today', 34);
if (new URLSearchParams(location.search).has('filing')) {
  const button = document.querySelector('[data-file]');
  if (button) filing.open([button.dataset.file], button);
}

const answer = initAnswer();
if (new URLSearchParams(location.search).has('answer')) answer.open();
