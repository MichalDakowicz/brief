import type {
  Brief,
  Kind,
  Mutation,
  Row,
  Snapshot,
  State,
  Table,
} from "./model.ts";
export function parseDump(text: string, raw: boolean) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return raw
    ? lines.map((text) => ({ text, notes: [] as string[] }))
    : lines.length
      ? [{ text: lines[0], notes: lines.slice(1) }]
      : [];
}
export function guessKind(text: string): Kind {
  const s = text.trim().toLowerCase();
  if (/^(fix|bug|crash|broken|error)\b/.test(s)) return "glitch";
  if (/^(remove|drop|delete|stop using)\b/.test(s)) return "removal";
  if (/^(how|why|what|which|can|should)\b/.test(s) && s.endsWith("?"))
    return "question";
  if (/^(research|investigate|compare|look into)\b/.test(s)) return "research";
  return "idea";
}
export function overlay(base: Snapshot, pending: Mutation[]): Snapshot {
  const next = { ...base };
  const patch = (table: Table, key: string, id: unknown, value: Row) => {
    next[table] = (next[table] as unknown as Row[]).map((r) =>
      r[key] === id ? { ...r, ...value } : r,
    ) as never;
  };
  const remove = (table: Table, key: string, id: unknown) => {
    next[table] = (next[table] as unknown as Row[]).filter(
      (r) => r[key] !== id,
    ) as never;
  };
  const parent = (table: Table, id: unknown) => {
    if (table === "shelves") {
      next.projects
        .filter((p) => p.shelf_id === id)
        .forEach((p) => parent("projects", p.id));
      remove("projects", "shelf_id", id);
      remove("folders", "shelf_id", id);
    }
    if (table === "folders")
      patch("projects", "folder_id", id, { folder_id: null });
    if (table === "projects") {
      patch("briefs", "project_id", id, { project_id: null });
      patch("chats", "project_id", id, { project_id: null });
    }
    if (table === "briefs")
      for (const child of [
        "brief_lines",
        "questions",
        "brief_docs",
        "brief_history",
        "attachments",
        "chat_briefs",
      ] as const)
        remove(child, "brief_id", id);
  };
  for (const m of pending) {
    const rows = next[m.table] as unknown as Row[];
    const previous = rows.find((r) => r[m.key] === m.row[m.key]);
    next[m.table] = (
      m.verb === "delete"
        ? rows.filter((r) => r[m.key] !== m.row[m.key])
        : previous
          ? rows.map((r) => (r === previous ? { ...r, ...m.row } : r))
          : [...rows, m.row]
    ) as never;
    if (m.verb === "delete") parent(m.table, m.row[m.key]);
    if (m.table === "questions") {
      const briefId = m.row.brief_id ?? previous?.brief_id;
      if (briefId) {
        const waiting = next.questions.some(
          (q) => q.brief_id === briefId && !q.answered_at && !q.dismissed_at,
        );
        patch("briefs", "id", briefId, {
          state: waiting ? "blocked" : "open",
          agent: null,
        });
      }
    }
    if (
      m.table === "folders" &&
      m.row.shelf_id &&
      previous?.shelf_id !== m.row.shelf_id
    )
      patch("projects", "folder_id", m.row.id, { shelf_id: m.row.shelf_id });
  }
  return next;
}
export function linkedChats(briefId: string, data: Snapshot) {
  return data.chats
    .filter(
      (chat) =>
        data.chat_briefs.some(
          (link) => link.brief_id === briefId && link.chat_id === chat.id,
        ) ||
        data.chat_messages.some(
          (message) =>
            message.chat_id === chat.id &&
            Array.isArray(message.payload.brief_ids) &&
            message.payload.brief_ids.includes(briefId),
        ),
    )
    .sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""));
}
export function briefLane(brief: Brief, data: Snapshot): State | "back" {
  const latest = linkedChats(brief.id, data)[0];
  return !["blocked", "doing"].includes(brief.state) &&
    latest?.state === "done" &&
    latest.debrief &&
    !latest.debrief_read_at
    ? "back"
    : brief.state;
}
export function canMoveTo(state: string): state is State {
  return ["open", "doing", "done", "parked"].includes(state);
}
export function safeExternal(value: string) {
  try {
    const u = new URL(value);
    return ["https:", "http:"].includes(u.protocol) ? u.href : null;
  } catch {
    return null;
  }
}
