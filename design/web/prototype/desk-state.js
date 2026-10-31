import { html, icon, announce, boundary, fullMotion, copy } from './chat-state.js';
export { html, icon, announce, boundary, fullMotion, copy };
export const state = {
  pc: 'michu-pc',
  mode: 'online',
  paired: true,
  project: 'brief',
  figures: false,
  view: 'desk',
  control: 'watching',
  full: false,
  split: false,
};
export const commands = [
  ['rebuild', 'rebuild', 'npm run build'],
  ['preview', 'play', 'next dev'],
  ['deploy', 'cloud', 'vercel deploy --prod'],
  ['apk', 'phone', 'gradle assembleRelease'],
  ['test', 'flask', 'pnpm vitest run'],
  ['run', 'term', ''],
];
export const jobs = [
  {
    id: 1,
    name: 'test',
    project: 'brief',
    result: 'passed',
    meta: '42 passed · 1 skipped',
    time: '1m · 12:04',
  },
  {
    id: 2,
    name: 'deploy',
    project: 'brief web',
    result: 'passed',
    meta: 'live at brief.app',
    time: '3m · 11:40',
    receipt: true,
  },
];
export const folders = [
  ['~/dev/brief', 'brief'],
  ['~/dev/solar', 'solar'],
  ['~/mods/create', 'create mod'],
];
const listeners = new Set();
export function listen(fn) {
  listeners.add(fn);
}
export function change(values = {}) {
  Object.assign(state, values);
  listeners.forEach((fn) => fn());
}
export function emit(name, detail = {}) {
  document.dispatchEvent(new CustomEvent('desk:' + name, { detail }));
}
export function canLook() {
  return state.paired && state.mode === 'online';
}
export function closePane() {
  change({ view: 'desk', control: 'watching', full: false, split: false });
}
export const failedLog = `› vitest run
✓ session › refreshes once 12 ms
✓ session › keeps the cookie 8 ms
✕ auth › callback redirects once
  expected 1 call, got 2
  at src/routes/auth.spec.ts:41:18
  39 | await callback(req)
> 41 | expect(redirect).toHaveBeenCalledTimes(1)
✓ share › keeps the kind 4 ms
↓ share › offline queue skipped

tests 41 passed · 1 failed · 1 skipped
time 1m 4s`;
