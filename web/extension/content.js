const pending = new Map();
for (const [event, type] of [
  ['brief:extension-context-result', 'CONTEXT'],
  ['brief:extension-capture-result', 'CAPTURE'],
])
  window.addEventListener(event, (e) => {
    const callback = pending.get(e.detail?.id);
    if (callback) {
      pending.delete(e.detail.id);
      callback(e.detail);
    }
  });
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id || !['CONTEXT', 'CAPTURE'].includes(message.type)) return;
  if (document.documentElement.dataset.briefSignedIn !== 'true') {
    reply({ signedIn: false });
    return;
  }
  const id = message.request?.id ?? crypto.randomUUID();
  pending.set(id, reply);
  setTimeout(() => {
    if (pending.has(id)) {
      pending.delete(id);
      reply({ ok: false, error: 'brief did not answer' });
    }
  }, 10000);
  window.dispatchEvent(
    new CustomEvent(message.type === 'CONTEXT' ? 'brief:extension-context' : 'brief:extension-capture', {
      detail: message.type === 'CONTEXT' ? { id } : message.request,
    }),
  );
  return true;
});
const ready = () => {
  if (document.documentElement.dataset.briefSignedIn === 'true')
    void chrome.runtime.sendMessage({ type: 'READY' }).catch(() => {});
};
new MutationObserver(ready).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ['data-brief-signed-in'],
});
ready();
