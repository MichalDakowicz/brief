const words = document.querySelector('#words'),
  status = document.querySelector('#status'),
  drop = document.querySelector('#drop'),
  open = document.querySelector('#open');
let projectId = null,
  kind = 'idea',
  url = '',
  id = crypto.randomUUID(),
  lineId = crypto.randomUUID();
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const draft = await chrome.storage.local.get('draft');
words.value = draft.draft?.text ?? tab?.title ?? '';
url = tab?.url ?? '';
document.querySelector('#source').textContent = url;
const state = await chrome.runtime.sendMessage({ type: 'CONTEXT' });
open.hidden = !!state?.signedIn;
drop.textContent = state?.signedIn ? 'drop' : 'keep it for brief';
function chips(root, items, pick) {
  root.replaceChildren();
  for (const item of items) {
    const button = document.createElement('button');
    button.className = 'chip';
    button.textContent = item.name ?? item;
    button.onclick = () => {
      root.querySelectorAll('button').forEach((b) => b.classList.remove('picked'));
      button.classList.add('picked');
      pick(item);
    };
    root.append(button);
  }
}
chips(
  document.querySelector('#projects'),
  [{ id: null, name: 'to brief' }, ...(state?.projects ?? [])],
  (item) => (projectId = item.id),
);
chips(
  document.querySelector('#kinds'),
  state?.kinds ?? ['glitch', 'removal', 'idea', 'question', 'research', 'copy', 'design'],
  (item) => (kind = item),
);
words.addEventListener('input', () => chrome.storage.local.set({ draft: { text: words.value } }));
async function send() {
  if (!words.value.trim()) return;
  drop.disabled = true;
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'CAPTURE',
      request: { id, lineId, accountId: state?.accountId, text: words.value.trim(), url, projectId, kind },
    });
    if (response?.ok) {
      status.textContent =
        'dropped · ' + (projectId ? state.projects.find((p) => p.id === projectId)?.name : 'to brief');
      await chrome.storage.local.remove('draft');
      drop.textContent = 'dropped';
      setTimeout(() => window.close(), 4000);
    } else {
      status.textContent = response?.error ?? 'kept here · sign in to brief, then it sends';
      drop.disabled = false;
    }
  } catch (e) {
    status.textContent = e.message;
    drop.disabled = false;
  }
}
drop.onclick = send;
open.onclick = () => chrome.runtime.sendMessage({ type: 'OPEN' });
words.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    void send();
  }
});
