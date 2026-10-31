const rail = document.querySelector('.rail');
const group = document.querySelector('.group');
const indicator = document.querySelector('.indicator');
const tooltip = document.querySelector('.tooltip');
const status = document.querySelector('[role="status"]');
const desktop = matchMedia('(min-width: 1024px)');
const phone = matchMedia('(max-width: 599px)');
const routes = ['dump', 'projects', 'inbox', 'chats', 'desk'];
const sortModes = [
  { icon: 'sortdn', label: 'newest first' },
  { icon: 'sortup', label: 'oldest first' },
  { icon: 'sortkind', label: 'by type' }
];
const deskLabels = {
  running: 'michu-pc · 2 running', quiet: 'michu-pc · quiet',
  waiting: 'michu-pc · waits on you', offline: 'michu-pc · offline', unpaired: 'no pc · pair'
};
const state = { route: 'dump', wide: false, desk: 'running', inbox: 3, unread: true, sort: 0, project: null };
try { state.wide = localStorage.getItem('brief.w001.wide') === 'true'; } catch { /* Storage may be unavailable in a local preview. */ }

const motionMode = document.querySelector('#motion-mode');
try {
  const savedMotion = localStorage.getItem('brief.w001.motion');
  if (['system', 'full', 'reduced'].includes(savedMotion)) motionMode.value = savedMotion;
} catch { /* Use the system preference when storage is unavailable. */ }
document.body.dataset.motion = motionMode.value;
motionMode.addEventListener('change', () => {
  document.body.dataset.motion = motionMode.value;
  try { localStorage.setItem('brief.w001.motion', motionMode.value); } catch { /* Keep the preview control usable without storage. */ }
});

function announce(message) { status.textContent = message; }
function boundary(destination) {
  rail.dispatchEvent(new CustomEvent('prototype:navigate', { bubbles: true, detail: { destination } }));
  announce(destination);
}
function setIcon(element, name) { element.querySelector('use').setAttribute('href', `#i-${name}`); }
function positionIndicator() {
  const active = group.querySelector(`[data-route="${state.route}"]`);
  indicator.hidden = !active;
  if (!active) return;
  const x = phone.matches ? active.offsetLeft - 5 : 0;
  const y = phone.matches ? 0 : active.offsetTop;
  indicator.style.transform = `translate(${x}px, ${y}px)`;
}
function render() {
  document.body.dataset.wide = String(state.wide);
  const wide = state.wide && desktop.matches;
  const mark = document.querySelector('.mark');
  mark.setAttribute('aria-expanded', String(wide));
  mark.setAttribute('aria-label', desktop.matches ? `${wide ? 'narrow' : 'widen'} the rail` : 'narrow rail, available width below 1024');
  document.querySelectorAll('[data-route]').forEach(link => {
    if (link.dataset.route === state.route) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.querySelectorAll('[data-project]').forEach(link => {
    if (link.dataset.project === state.project) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  const inbox = document.querySelector('[data-route="inbox"]');
  inbox.setAttribute('aria-label', state.inbox ? `inbox, ${state.inbox} need you` : 'inbox');
  inbox.querySelector('.count').textContent = state.inbox;
  inbox.querySelector('.count').hidden = state.inbox === 0;
  const chats = document.querySelector('[data-route="chats"]');
  chats.setAttribute('aria-label', state.unread ? 'chats, unread debrief' : 'chats');
  chats.querySelector('.unread').hidden = !state.unread;
  const action = document.querySelector('.action');
  const actions = {
    dump: ['plus', 'new brief'], projects: ['plus', 'new project'],
    inbox: [sortModes[state.sort].icon, `sort: ${sortModes[state.sort].label}`],
    chats: ['plus', 'new chat'], desk: ['plus', 'new chat']
  };
  const [icon, label] = actions[state.route];
  setIcon(action, icon);
  action.setAttribute('aria-label', label);
  action.querySelector('.label').textContent = label;
  const desk = document.querySelector('.desk');
  desk.dataset.state = state.desk;
  desk.setAttribute('aria-label', `desk, ${deskLabels[state.desk]}`);
  setIcon(desk, state.desk === 'unpaired' ? 'pair' : 'desk');
  desk.querySelector('em').textContent = deskLabels[state.desk];
  desk.querySelector('.arc').toggleAttribute('hidden', state.desk !== 'running');
  desk.querySelector('.wait').hidden = state.desk !== 'waiting';
  desk.querySelector('.offline').hidden = state.desk !== 'offline';
  positionIndicator();
}
function navigate(route) {
  hideTooltip();
  if (state.route === route) {
    rail.dispatchEvent(new CustomEvent('prototype:scroll-top', { bubbles: true, detail: { route } }));
    announce(`${route}: scroll to top`);
    return;
  }
  state.route = route;
  state.project = null;
  render();
  announce(`${route} selected`);
}
function toggleWidth() {
  if (!desktop.matches) return;
  state.wide = !state.wide;
  try { localStorage.setItem('brief.w001.wide', String(state.wide)); } catch { /* Keep the toggle usable without storage. */ }
  hideTooltip();
  render();
}
function runAction() {
  hideTooltip();
  if (state.route === 'inbox') {
    state.sort = (state.sort + 1) % sortModes.length;
    render();
    announce(`sort: ${sortModes[state.sort].label}`);
  } else boundary(document.querySelector('.action').getAttribute('aria-label'));
}
function hideTooltip() { tooltip.hidden = true; }
function showTooltip(target) {
  tooltip.querySelector('.tip-label').textContent = target.getAttribute('aria-label');
  tooltip.querySelector('.key').textContent = target.dataset.key || '';
  tooltip.querySelector('.key').hidden = !target.dataset.key;
  tooltip.hidden = false;
  const rect = target.getBoundingClientRect();
  const bounds = tooltip.getBoundingClientRect();
  tooltip.style.left = `${Math.max(8, Math.min(rect.right + 12, innerWidth - bounds.width - 8))}px`;
  tooltip.style.top = `${Math.max(8, Math.min(phone.matches ? rect.top - 44 : rect.top + (rect.height - 34) / 2, innerHeight - 42))}px`;
}
document.querySelector('.mark').addEventListener('click', toggleWidth);
document.querySelector('.action').addEventListener('click', runAction);
document.querySelectorAll('[data-route]').forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  navigate(link.dataset.route);
}));
document.querySelectorAll('[data-boundary]').forEach(control => control.addEventListener('click', event => {
  event.preventDefault();
  boundary(control.dataset.boundary);
}));
document.querySelectorAll('[data-project]').forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  state.route = 'projects';
  state.project = link.dataset.project;
  render();
  boundary(`project: ${state.project}`);
}));
document.querySelector('#desk-state').addEventListener('change', event => { state.desk = event.target.value; render(); });
document.querySelector('#inbox-count').addEventListener('input', event => {
  state.inbox = Math.max(0, Math.min(99, Number(event.target.value) || 0));
  render();
});
document.querySelector('#unread').addEventListener('change', event => { state.unread = event.target.checked; render(); });
rail.querySelectorAll('button, a').forEach(control => {
  let timer;
  control.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') showTooltip(control); });
  control.addEventListener('pointerleave', hideTooltip);
  control.addEventListener('focus', () => showTooltip(control));
  control.addEventListener('blur', hideTooltip);
  control.addEventListener('pointerdown', event => {
    hideTooltip();
    if (event.pointerType === 'touch') timer = setTimeout(() => { control.dataset.held = 'true'; showTooltip(control); }, 400);
  });
  for (const event of ['pointerup', 'pointercancel', 'pointerleave']) control.addEventListener(event, () => clearTimeout(timer));
  control.addEventListener('click', event => {
    if (control.dataset.held) { event.preventDefault(); event.stopImmediatePropagation(); delete control.dataset.held; }
  }, true);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') { hideTooltip(); return; }
  if (event.isComposing || event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
  const key = event.key.toLowerCase();
  if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && ['b', 'k'].includes(key)) {
    event.preventDefault();
    if (key === 'b') toggleWidth(); else boundary('search palette · W002');
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (/^[1-5]$/.test(key)) { event.preventDefault(); navigate(routes[Number(key) - 1]); }
  if (key === 'n') { event.preventDefault(); runAction(); }
  if (key === '/') { event.preventDefault(); boundary('search palette · W002'); }
});
window.addEventListener('resize', () => { hideTooltip(); render(); });
document.fonts.ready.then(positionIndicator);
render();
