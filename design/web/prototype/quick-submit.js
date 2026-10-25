import { $, state, draft, kind, fragment, announce, reducedMotion } from './quick-model.js';
import { addRecords, allRecords, undoRecords, flushQueue } from './quick-store.js';
import { renderDialog } from './quick-view.js';
import { closeQuick, cancelDraftSave } from './quick-session.js';
let timer,
  undoAction,
  remaining = 6000,
  started = 0;
export function hasUndo() {
  return Boolean(undoAction);
}
export function pauseToast() {
  if (!timer) return;
  remaining = Math.max(0, remaining - (performance.now() - started));
  clearTimeout(timer);
  timer = null;
}
export function resumeToast() {
  clearTimeout(timer);
  started = performance.now();
  timer = setTimeout(() => {
    $('#quick-toast').hidden = true;
    undoAction = null;
  }, remaining);
}
export function toast(message, undo = null) {
  clearTimeout(timer);
  undoAction = undo;
  const host = $('#quick-toast');
  host.replaceChildren(fragment('toast'));
  host.hidden = false;
  const root = $('.wtoast', host),
    icon = $('svg', root).cloneNode(true),
    action = $('.u', root).cloneNode(true),
    countdown = $('.cd', root).cloneNode(true);
  root.replaceChildren(icon);
  if (message.startsWith('dropped into ') && message.includes(' · ')) {
    const parts = message.slice(13).split(' · '),
      project = document.createElement('span');
    project.textContent = parts[0];
    project.style.cssText = "font-family:'Geist Mono',monospace;font-size:13px;color:#C8CBD0";
    root.append(document.createTextNode('dropped into '), project, document.createTextNode(` · ${parts[1]}`));
  } else root.append(document.createTextNode(message));
  if (undo) {
    action.tabIndex = 0;
    action.setAttribute('role', 'button');
    action.setAttribute('aria-label', 'Undo drop');
    action.onclick = undoLast;
    root.append(action, countdown);
  }
  remaining = 6000;
  resumeToast();
  announce(message);
}
export async function undoLast() {
  if (!undoAction) return false;
  const undo = undoAction;
  undoAction = null;
  await undo();
  $('#quick-toast').hidden = true;
  announce('drop undone');
  return true;
}
function recordsFor(value, projects, files, links, mode, recordKind) {
  const groups = mode === 'each' && files.length ? files.map((file) => [file]) : [files];
  return groups.map((assets, index) => ({
    id: `brief:${crypto.randomUUID()}`,
    created: Date.now() + index,
    title: value.trim().split('\n')[0] || assets[0]?.name || links[0]?.title,
    notes: value.trim().split('\n').slice(1),
    projects: [...projects],
    kind: recordKind,
    images: assets.filter((file) => file.type.startsWith('image/')),
    docs: assets.filter((file) => !file.type.startsWith('image/')),
    links: [...links],
    status: state.offline ? 'waiting' : 'landed',
  }));
}
export async function submit(direct = null) {
  if (state.busy) return;
  if (!direct && !state.text.trim() && !state.files.length && !state.links.length)
    return $('#quick-editor').focus();
  state.busy = true;
  if (!direct && $('#quick-editor')) $('#quick-editor').readOnly = true;
  cancelDraftSave();
  const previous = structuredClone(draft());
  const records = direct
    ? recordsFor('', [direct.project], direct.files, [], 'one', 'glitch')
    : recordsFor(state.text, state.projects, state.files, state.links, state.mode, kind());
  try {
    await addRecords(records, !direct);
    state.records = await allRecords();
    if (!direct) {
      if (!reducedMotion()) {
        const destination = $('.rl [data-nav="dump"]')?.getBoundingClientRect();
        $('.qd11w').animate(
          [
            { opacity: 1, transform: 'none' },
            {
              opacity: 0,
              transform: `translate(${(destination?.x || 20) - innerWidth / 2}px, 140px) scale(.15)`,
            },
          ],
          { duration: 140, easing: 'ease-in', fill: 'forwards' },
        );
        await new Promise((resolve) => setTimeout(resolve, 140));
      }
      state.text = '';
      state.files = [];
      state.links = [];
      state.kind = null;
      state.mode = 'one';
      state.busy = false;
      await closeQuick(false);
    }
    const destination = direct?.project || state.projects.join(', ') || 'to brief';
    toast(
      `${state.offline ? 'waiting for connection' : 'dropped into ' + destination} · ${records[0].kind}`,
      async () => {
        await undoRecords(
          records.map((record) => record.id),
          previous,
        );
        Object.assign(state, previous);
        state.records = await allRecords();
        if ($('#quick').open) renderDialog(true);
      },
    );
  } catch (error) {
    console.error(error);
    announce('local capture could not be saved');
  } finally {
    state.busy = false;
    if ($('#quick-editor')) $('#quick-editor').readOnly = false;
  }
}
export async function connection(offline) {
  state.offline = offline;
  localStorage.setItem('brief.quick.offline', String(offline));
  if (!offline) {
    const count = await flushQueue();
    state.records = await allRecords();
    if (count) toast(`${count} landed`);
  }
  if ($('#quick').open) renderDialog(true);
}
