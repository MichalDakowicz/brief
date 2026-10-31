import { html, icon, fullMotion, boundary, announce } from './chat-state.js';
export { html, icon, fullMotion, boundary, announce };
export const rows = [
  {
    id: 'redirect',
    title: 'fix the redirect loop',
    project: 'brief',
    agent: 'claude',
    group: 'needs you',
    meta: 'wants to run a command · 12m',
    kind: 'approval',
  },
  {
    id: 'listing',
    title: 'store listing, shorter',
    project: 'brief',
    agent: 'codex',
    group: 'needs you',
    meta: 'asks you · codex · 1h',
    kind: 'question',
  },
  {
    id: 'rail',
    title: 'rail icons at 20 px',
    project: 'brief',
    agent: 'codex',
    group: 'on it',
    meta: 'brief · codex · resizing icons',
  },
  {
    id: 'digest',
    title: 'weekly digest for solar',
    project: 'solar',
    agent: 'claude',
    group: 'on it',
    meta: 'solar · claude · reading',
  },
  {
    id: 'share',
    title: 'share sheet loses the kind',
    project: 'brief',
    agent: 'claude',
    group: 'lately',
    meta: 'debrief back · brief · 1h',
    unread: true,
  },
  {
    id: 'cosmic',
    title: 'cosmic colour for the hub',
    project: 'solar',
    agent: 'antigravity',
    group: 'lately',
    meta: 'solar · antigravity · yesterday',
  },
  {
    id: 'android',
    title: 'login loops on android',
    project: 'brief',
    agent: 'claude',
    group: 'lately',
    meta: 'brief · claude · stopped · 2d',
  },
  {
    id: 'api',
    title: 'drop the old api route',
    project: 'home server',
    agent: 'codex',
    group: 'lately',
    meta: 'home server · failed · 3d',
  },
];
export const state = {
  selected: null,
  project: 'all projects',
  agent: 'all agents',
  offline: false,
  hidden: false,
  search: '',
  drafts: {},
  newChat: true,
};
const listeners = new Set();
export function listen(fn) {
  listeners.add(fn);
}
export function change(values = {}) {
  Object.assign(state, values);
  listeners.forEach((fn) => fn());
}
export function emit(action, detail = {}) {
  document.dispatchEvent(new CustomEvent('chats:' + action, { detail }));
}
export function find(id) {
  return rows.find((row) => row.id === id);
}
export const projects = [
  ['brief', '~/dev/brief'],
  ['solar', '~/dev/solar'],
  ['mathcoach', '~/dev/mathcoach'],
  ['home server', '~/srv/home'],
];
