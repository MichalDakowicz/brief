import { rows, state, render, status } from './W004-core.js';
const container = document.querySelector('#toasts');
const active = [];
let sequence = 0;
function position() {
  active.forEach((toast, index) => {
    toast.node.style.bottom = `${(active.length - index - 1) * 58}px`;
    toast.node.style.opacity =
      index === active.length - 1 ? '1' : index === active.length - 2 ? '.65' : '.4';
  });
}
function remove(toast) {
  clearTimeout(toast.timer);
  const index = active.indexOf(toast);
  if (index >= 0) active.splice(index, 1);
  toast.node.remove();
  position();
}
function resume(toast) {
  clearTimeout(toast.timer);
  toast.started = performance.now();
  toast.timer = setTimeout(() => remove(toast), toast.remaining);
}
export function notify(message, undo) {
  const node = document.createElement('div');
  node.className = 'toast';
  node.setAttribute('role', 'status');
  node.setAttribute('aria-live', 'polite');
  const text = document.createElement('span');
  text.textContent = message;
  const button = document.createElement('button');
  button.className = 'undo';
  button.setAttribute('aria-label', `undo: ${message}`);
  button.innerHTML = 'undo<kbd>ctrl z</kbd>';
  const progress = document.createElement('span');
  progress.className = 'countdown';
  progress.setAttribute('aria-hidden', 'true');
  node.append(text, button, progress);
  container.append(node);
  const toast = {
    id: ++sequence,
    node,
    undo,
    timer: null,
    remaining: 6000,
    started: 0,
    pauses: new Set(),
  };
  active.push(toast);
  if (active.length > 3) remove(active[0]);
  button.addEventListener('click', () => undoToast(toast));
  for (const event of ['pointerenter', 'focusin'])
    node.addEventListener(event, () => {
      if (!toast.pauses.size) toast.remaining -= performance.now() - toast.started;
      toast.pauses.add(event === 'pointerenter' ? 'pointer' : 'focus');
      clearTimeout(toast.timer);
      node.classList.add('paused');
    });
  for (const event of ['pointerleave', 'focusout'])
    node.addEventListener(event, () => {
      toast.pauses.delete(event === 'pointerleave' ? 'pointer' : 'focus');
      if (!toast.pauses.size) {
        node.classList.remove('paused');
        resume(toast);
      }
    });
  position();
  resume(toast);
}
function undoToast(toast) {
  toast.undo();
  remove(toast);
  render();
  status.textContent = 'undone';
}
export function undoLatest() {
  const toast = active.at(-1);
  if (toast) {
    undoToast(toast);
    return true;
  }
  return false;
}
export function moveRows(ids, project) {
  const previous = ids.map((id) => [id, rows.find((row) => row.id === id).project]);
  ids.forEach((id) => {
    rows.find((row) => row.id === id).project = project;
  });
  render();
  notify(`moved to ${project}`, () =>
    previous.forEach(([id, old]) => {
      rows.find((row) => row.id === id).project = old;
    }),
  );
}
export function dropRow(ids) {
  const dropping = (Array.isArray(ids) ? ids : [ids]).map((id) =>
    rows.find((row) => row.id === id),
  );
  dropping.forEach((row) => {
    row.archived = true;
    state.selected.delete(row.id);
  });
  render();
  document.querySelector('.entry-main')?.focus();
  notify('dropped ' + dropping.length + (dropping.length === 1 ? ' brief' : ' briefs'), () => {
    dropping.forEach((row) => {
      row.archived = false;
    });
  });
}
