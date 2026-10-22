import { appOrigin } from './config.js';
let writes = Promise.resolve();
function serial(work) {
  const next = writes.catch(() => {}).then(work);
  writes = next;
  return next;
}
async function appTab() {
  const tabs = await chrome.tabs.query({ url: appOrigin + '/*' });
  return tabs.find(
    (tab) => tab.url?.startsWith(appOrigin + '/') && new URL(tab.url).searchParams.get('preview') !== 'design',
  );
}
async function context() {
  const tab = await appTab();
  if (!tab) return { signedIn: false };
  try {
    return await chrome.tabs.sendMessage(tab.id, { type: 'CONTEXT' });
  } catch {
    return { signedIn: false };
  }
}
async function deliver(request) {
  const tab = await appTab();
  if (!tab) return { ok: false, signedIn: false };
  try {
    return await chrome.tabs.sendMessage(tab.id, { type: 'CAPTURE', request });
  } catch {
    return { ok: false, error: 'open brief to send this drop' };
  }
}
async function enqueue(request) {
  const state = await context();
  const { outbox = [], accountId } = await chrome.storage.local.get(['outbox', 'accountId']);
  if (state.accountId) await chrome.storage.local.set({ accountId: state.accountId });
  request = { ...request, accountId: request.accountId ?? state.accountId ?? accountId };
  const next = outbox.some((row) => row.id === request.id) ? outbox : [...outbox, request];
  await chrome.storage.local.set({ outbox: next });
  const response = await deliver(request);
  if (response?.ok) await chrome.storage.local.set({ outbox: next.filter((row) => row.id !== request.id) });
  return response;
}
async function resume() {
  const { outbox = [] } = await chrome.storage.local.get('outbox');
  for (const request of outbox) {
    const result = await deliver(request);
    if (result?.code === 'account-mismatch') continue;
    if (!result?.ok) break;
    const latest = await chrome.storage.local.get('outbox');
    await chrome.storage.local.set({ outbox: (latest.outbox ?? []).filter((row) => row.id !== request.id) });
  }
  return { ok: true };
}
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: 'selection', title: 'drop selection into brief', contexts: ['selection'] });
  chrome.contextMenus.create({ id: 'page', title: 'drop this page into brief', contexts: ['page'] });
  chrome.contextMenus.create({ id: 'image', title: 'drop this picture into brief', contexts: ['image'] });
});
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const text = info.selectionText || tab?.title || 'a picture';
  await serial(() =>
    enqueue({ id: crypto.randomUUID(), lineId: crypto.randomUUID(), text, url: info.srcUrl || info.pageUrl }),
  );
  const state = await context();
  if (!state.signedIn) await chrome.tabs.create({ url: appOrigin + '/capture' });
});
chrome.commands.onCommand.addListener(async (name) => {
  if (name !== 'quick-capture') return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab)
    await serial(() =>
      enqueue({ id: crypto.randomUUID(), lineId: crypto.randomUUID(), text: tab.title || tab.url, url: tab.url }),
    );
});
chrome.tabs.onUpdated.addListener((_id, change, tab) => {
  if (change.status === 'complete' && tab.url?.startsWith(appOrigin + '/')) void serial(resume);
});
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return;
  const work =
    message.type === 'CONTEXT'
      ? context()
      : message.type === 'CAPTURE'
        ? serial(() => enqueue(message.request))
        : message.type === 'READY'
          ? serial(resume)
          : message.type === 'OPEN'
            ? chrome.tabs.create({ url: appOrigin + '/capture' }).then(() => ({ ok: true }))
            : Promise.resolve(null);
  work.then(reply).catch((error) => reply({ ok: false, error: error.message }));
  return true;
});
