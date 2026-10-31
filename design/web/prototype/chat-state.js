export const initialMessage = 'it loops only on web. check the session refresh.';
export const replyText =
  'Found it. The callback checks the session **twice**: once in `useSession` and again in the route guard. The second check runs before the cookie is set, so it sends you back to google.';
export const codeText =
  '// the guard ran this a second time, before the cookie was set\n- if (!session) await refreshSession()\n+ if (!session && !isCallback) await refreshSession()';
export const chat = {
  revision: 0,
  run: 'running',
  steps: false,
  mode: 'run',
  message: initialMessage,
  showReply: true,
  draft: '',
  records: [],
  extraMessages: [],
};
const listeners = new Set();
export const subscribe = (listener) => listeners.add(listener);
export function update(values = {}) {
  if (Object.keys(values).length) chat.revision++;
  Object.assign(chat, values);
  listeners.forEach((listener) => listener());
}
export const html = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const icon = (name, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
export function announce(text) {
  document.querySelector('#chat-status').textContent = text;
}
export function boundary(action, detail = {}) {
  announce(action);
  document.dispatchEvent(new CustomEvent('prototype:navigate', { detail: { action, ...detail } }));
}
export const fullMotion = () =>
  document.body.dataset.motion === 'full' ||
  (document.body.dataset.motion !== 'reduced' && !matchMedia('(prefers-reduced-motion:reduce)').matches);
export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    announce('copied');
  } catch {
    announce('clipboard unavailable');
  }
}
