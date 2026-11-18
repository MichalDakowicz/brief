import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const modules = new Map();
async function moduleURL(name) {
  if (modules.has(name)) return modules.get(name);
  let source = stripTypeScriptTypes(fs.readFileSync(new URL(`../mobile/src/features/data/${name}.ts`, import.meta.url), 'utf8'));
  for (const match of source.matchAll(/from '\.\/([^']+)'/g)) source = source.replace(match[0], `from ${JSON.stringify(await moduleURL(match[1]))}`);
  const url = `data:text/javascript,${encodeURIComponent(source)}`; modules.set(name, url); return url;
}
const { DurableOutbox } = await import(await moduleURL('durableOutbox'));
const { OutboxWakeup } = await import(await moduleURL('outboxWakeup'));
const { flushOutbox, RejectedChangesError } = await import(await moduleURL('flushOutbox'));
const { undoCapture, closeCaptureUndo, visibleMutations, pendingMutations, nextOutboxBatch } = await import(await moduleURL('captureOutbox'));
const { overlay } = await import(await moduleURL('overlay'));
const empty = () => Object.fromEntries(['shelves','folders','projects','briefs','brief_lines','questions','brief_docs','pcs','chats','chat_messages','approvals','attachments','user_settings','recipes','rules','trusted_folders','profiles','brief_history','chat_briefs'].map(table => [table, []]));
const gate = () => { let resolve; let reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };
let next = 0; const uuid = () => `operation-${++next}`;
const change = (batch, table, row, extra = {}) => ({ id: uuid(), batch, table, verb: 'upsert', key: 'id', row, ...extra });
function capture(batch = 'capture', picture = false) {
  const fields = { capture: true, undoText: 'dropped' };
  return [change(batch, 'briefs', { id: batch, text: 'thought', project_id: 'project' }, fields), change(batch, 'brief_lines', { id: `${batch}-note`, brief_id: batch, text: 'note' }, fields), ...(picture ? [change(batch, 'attachments', { id: `${batch}-picture`, brief_id: batch, storage_path: `owner/${batch}-picture` }, { ...fields, upload: { base64: 'AAAA', path: `owner/${batch}-picture`, mime: 'image/png' } })] : [])];
}
function fixture(initial = []) {
  const state = { saved: JSON.stringify(initial), cache: empty(), remote: empty(), events: [], files: new Set(), active: true, failWrite: false, failCache: false };
  const box = new DurableOutbox(async items => { if (state.failWrite) throw new Error('disk full'); state.saved = JSON.stringify(items); state.events.push('durable'); }, () => state.events.push('published'));
  box.restore(JSON.parse(state.saved));
  const operations = {
    active: () => state.active,
    upload: async item => { state.files.add(item.upload.path); state.events.push('upload'); },
    apply: async items => {
      assert.ok(items.length <= 100); state.events.push(items[0].verb);
      for (const item of items) {
        const rows = state.remote[item.table]; const index = rows.findIndex(row => row.id === item.row.id);
        if (item.verb === 'upsert' && index < 0) rows.push(structuredClone(item.row));
        if (item.verb === 'update' && index >= 0) rows[index] = { ...rows[index], ...item.row };
        if (item.verb === 'delete') {
          state.remote[item.table] = rows.filter(row => row.id !== item.row.id);
          if (item.table === 'briefs') for (const child of ['brief_lines','attachments','brief_docs','questions']) state.remote[child] = state.remote[child].filter(row => row.brief_id !== item.row.id);
        }
      }
    },
    acknowledge: async items => { if (state.failCache) throw new Error('cache full'); state.cache = overlay(state.cache, items); state.events.push('cache'); },
    cleanup: async paths => { state.events.push('cleanup'); for (const path of paths) if (!state.remote.attachments.some(row => row.storage_path === path)) state.files.delete(path); },
  };
  return { state, box, operations, flush: () => flushOutbox(box, operations), undo: batch => box.change(items => undoCapture(items, batch, state.cache, uuid)) };
}

export { OutboxWakeup, RejectedChangesError, undoCapture, closeCaptureUndo, visibleMutations, pendingMutations, nextOutboxBatch, overlay, gate, uuid, change, capture, fixture };
