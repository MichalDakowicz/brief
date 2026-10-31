import { $, state, draft } from './quick-model.js';
import { save } from './quick-store.js';
import { renderDialog } from './quick-view.js';
let previousFocus, pendingSave;
export function cancelDraftSave() {
  clearTimeout(pendingSave);
}
export function saveDraft() {
  clearTimeout(pendingSave);
  pendingSave = setTimeout(() => save('draft', draft()).catch(console.error), 100);
}
export function openQuick() {
  previousFocus = document.activeElement;
  renderDialog(true);
  if (!$('#quick').open) $('#quick').showModal();
  $('#quick-editor').focus();
}
export async function closeQuick(keep = true) {
  if (state.busy) return;
  clearTimeout(pendingSave);
  if (keep) await save('draft', draft());
  $('#quick').close();
  if (previousFocus?.isConnected) previousFocus.focus();
}
