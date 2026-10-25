import { $, state, load, fragment } from './extension-model.js';
import { reconnect } from './extension-store.js';
import { render } from './extension-view.js';
import { wire } from './extension-actions.js';
await load();
try {
  Object.assign(state, JSON.parse(localStorage.getItem('brief.extension.draft') || '{}'));
} catch {
  /* Keep the empty draft if local data is invalid. */
}
state.signed = localStorage.getItem('brief.extension.signed') !== 'false';
state.offline = localStorage.getItem('brief.extension.offline') === 'true' || !navigator.onLine;
document.documentElement.dataset.motion = localStorage.getItem('brief.w001.motion') || 'system';
$('#extension-icons').replaceChildren(fragment('icons'));
$('#extension-toolbar').replaceChildren(fragment('toolbar'));
$('#extension-article').replaceChildren(fragment('article'));
$('#extension-menu').hidden = true;
if (!state.offline) reconnect();
wire();
render();
