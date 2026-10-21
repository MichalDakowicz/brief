import type { Mutation, Row, Snapshot, Table } from './DataProvider';

/** Mirror the database's parent changes while an offline mutation waits. */
export function overlay(base: Snapshot, pending: Mutation[]) {
  const next = { ...base };
  const patch = (table: Table, field: string, value: unknown, changes: Row) => {
    next[table] = (next[table] as unknown as Row[]).map(row => row[field] === value ? { ...row, ...changes } : row) as never;
  };
  const remove = (table: Table, field: string, value: unknown) => {
    next[table] = (next[table] as unknown as Row[]).filter(row => row[field] !== value) as never;
  };
  const deleteParent = (table: Table, id: unknown) => {
    if (table === 'shelves') {
      next.projects.filter(p => p.shelf_id === id).forEach(p => deleteParent('projects', p.id));
      remove('projects', 'shelf_id', id); remove('folders', 'shelf_id', id);
    }
    if (table === 'folders') patch('projects', 'folder_id', id, { folder_id: null });
    if (table === 'projects') { patch('briefs', 'project_id', id, { project_id: null }); patch('chats', 'project_id', id, { project_id: null }); }
    if (table === 'briefs') {
      for (const child of ['brief_lines', 'questions', 'brief_docs', 'brief_history', 'attachments', 'chat_briefs'] as const) remove(child, 'brief_id', id);
    }
  };
  for (const m of pending) {
    const rows = next[m.table] as unknown as Row[];
    const index = rows.findIndex(r => r[m.key] === m.row[m.key]);
    const previous = rows[index];
    next[m.table] = (m.verb === 'delete' ? rows.filter((_, i) => i !== index) : index < 0 ? [...rows, m.row] : rows.map((r, i) => i === index ? { ...r, ...m.row } : r)) as never;
    if (m.verb === 'delete') deleteParent(m.table, m.row[m.key]);
    if (m.table === 'folders' && m.verb === 'update' && m.row.shelf_id && previous?.shelf_id !== m.row.shelf_id) patch('projects', 'folder_id', m.row.id, { shelf_id: m.row.shelf_id });
  }
  return next;
}
