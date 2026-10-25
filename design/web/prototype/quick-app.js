import { $, state, loadFixtures, fragment, announce } from './quick-model.js';
import { initStore, read, allRecords, flushQueue } from './quick-store.js';
import { renderBackground } from './quick-view.js';
import { wireActions, openQuick, connection } from './quick-actions.js';
import { wireFiles, scene } from './quick-files.js';

async function init() {
  await Promise.all([loadFixtures(), initStore()]);
  Object.assign(state, (await read('draft')) || {});
  state.records = await allRecords();
  state.offline = localStorage.getItem('brief.quick.offline') === 'true' || !navigator.onLine;
  if (!state.offline) {
    await flushQueue();
    state.records = await allRecords();
  }
  document.documentElement.dataset.motion = localStorage.getItem('brief.w001.motion') || 'system';
  $('#quick-icons').append(fragment('icons'));
  renderBackground();
  await wireFiles();
  wireActions();
  $('#quick-scene').value = state.offline ? 'offline' : 'online';
  $('#quick-scene').onchange = async (event) => {
    const value = event.target.value;
    if (value === 'online' || value === 'offline') await connection(value === 'offline');
    else await scene(value);
  };
  window.addEventListener('offline', () => connection(true));
  window.addEventListener('online', () => connection(false));
  openQuick();
}
init().catch((error) => {
  console.error(error);
  announce(error.message);
});
