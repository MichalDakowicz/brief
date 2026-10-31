import { state, draft, page, quote, kind, save } from './extension-model.js';
const key = 'brief.extension.records';
export function records() {
  return JSON.parse(localStorage.getItem(key) || '[]');
}
export function createRecord() {
  const record = {
    id: crypto.randomUUID(),
    created: Date.now(),
    title: state.text.trim().split('\n')[0] || page.title,
    notes: state.text.trim().split('\n').slice(1),
    project: state.project,
    kind: kind(),
    links: state.link ? [page] : [],
    quote: state.type === 'selection' ? quote : null,
    picture: state.type === 'picture' ? { fixture: 'fig. 2 · the callback, before and after' } : null,
    status: state.offline ? 'waiting' : 'landed',
  };
  localStorage.setItem(key, JSON.stringify([...records(), record]));
  return { record, draft: draft() };
}
export function undoRecord(value) {
  localStorage.setItem(key, JSON.stringify(records().filter((record) => record.id !== value.record.id)));
  Object.assign(state, value.draft);
  save();
}
export function reconnect() {
  const rows = records().sort((a, b) => a.created - b.created);
  const count = rows.filter((row) => row.status === 'waiting').length;
  rows.forEach((row) => {
    if (row.status === 'waiting') row.status = 'landed';
  });
  localStorage.setItem(key, JSON.stringify(rows));
  return count;
}
