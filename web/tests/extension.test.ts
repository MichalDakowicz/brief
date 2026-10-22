import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
function harness() {
  const saved: Record<string, unknown> = {},
    accepted: { accountId: string; text: string }[] = [];
  let account = 'account-a',
    failure = true,
    preview = false;
  let handler: (message: unknown, sender: unknown, reply: (value: Record<string, unknown>) => void) => void;
  const listener = { addListener: () => {} };
  const chrome = {
    runtime: {
      id: 'extension',
      onInstalled: listener,
      onMessage: {
        addListener: (fn: typeof handler) => {
          handler = fn;
        },
      },
    },
    contextMenus: { create: () => {}, onClicked: listener },
    commands: { onCommand: listener },
    tabs: {
      onUpdated: listener,
      create: async () => ({}),
      query: async () => [{ id: 1, url: 'http://127.0.0.1:5173/dump' + (preview ? '?preview=design' : '') }],
      sendMessage: async (_id: number, message: { type: string; request?: { accountId?: string; text: string } }) => {
        if (message.type === 'CONTEXT') return { signedIn: true, accountId: account };
        if (message.request?.accountId && message.request.accountId !== account)
          return { ok: false, code: 'account-mismatch' };
        if (failure) return { ok: false, error: 'not ready' };
        accepted.push({ accountId: account, text: message.request!.text });
        return { ok: true };
      },
    },
    storage: {
      local: {
        get: async (keys: string | string[]) =>
          Object.fromEntries((Array.isArray(keys) ? keys : [keys]).map((key) => [key, saved[key]])),
        set: async (patch: Record<string, unknown>) => Object.assign(saved, structuredClone(patch)),
      },
    },
  };
  const source = readFileSync(new URL('../extension/background.js', import.meta.url), 'utf8').replace(
    /^import[^\n]+\n/,
    "const appOrigin='http://127.0.0.1:5173';\n",
  );
  runInNewContext(source, { chrome, crypto, URL, Promise });
  const send = (type: string, request?: unknown) =>
    new Promise<Record<string, unknown>>((resolve) => handler({ type, request }, { id: 'extension' }, resolve));
  return {
    saved,
    accepted,
    send,
    switchAccount: () => {
      account = 'account-b';
      failure = false;
    },
    showPreview: () => {
      preview = true;
      failure = false;
    },
  };
}
test('extension keeps a queued capture with its original account after sign-in changes', async () => {
  const h = harness();
  await h.send('CAPTURE', { id: 'first', text: 'belongs to a' });
  assert.equal((h.saved.outbox as { accountId: string }[])[0].accountId, 'account-a');
  h.switchAccount();
  await h.send('READY');
  assert.equal(h.accepted.length, 0);
  await h.send('CAPTURE', { id: 'second', text: 'belongs to b' });
  assert.deepEqual(h.accepted, [{ accountId: 'account-b', text: 'belongs to b' }]);
  assert.equal((h.saved.outbox as unknown[]).length, 1);
});
test('extension excludes the development fixture tab from authenticated captures', async () => {
  const h = harness();
  h.showPreview();
  const result = await h.send('CONTEXT');
  assert.equal(result.signedIn, false);
  await h.send('CAPTURE', { id: 'first', text: 'keep for a real account' });
  assert.equal(h.accepted.length, 0);
  assert.equal((h.saved.outbox as unknown[]).length, 1);
});
