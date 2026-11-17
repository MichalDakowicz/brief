export const kinds = [
  "glitch",
  "removal",
  "idea",
  "question",
  "research",
  "copy",
  "design",
] as const;
export type Kind = (typeof kinds)[number];
export type State = "open" | "doing" | "blocked" | "done" | "parked";
export const stateLabels: Record<State, string> = {
  open: "up next",
  doing: "on it",
  blocked: "needs you",
  done: "done",
  parked: "parked",
};
export type Row = Record<string, unknown>;
export type Shelf = { id: string; name: string; position: number };
export type Folder = {
  id: string;
  shelf_id: string;
  name: string;
  position: number;
  pinned: boolean;
};
export type Project = {
  overview?: string | null;
  id: string;
  shelf_id: string;
  folder_id: string | null;
  name: string;
  color: string;
  icon: string;
  pinned: boolean;
  position: number;
  repo_path: string | null;
  repo_url: string | null;
  view: "state" | "kind" | "days";
  folded_sections: string[];
  art_kind: "svg" | "picture" | null;
  art_monochrome?: boolean;
  art_path: string | null;
  art_original_path: string | null;
  art_name: string | null;
  art_crop: { x: number; y: number; size: number } | null;
};
export type Brief = {
  id: string;
  project_id: string | null;
  text: string;
  kind: Kind;
  state: State;
  importance: "low" | "normal" | "high";
  archived: boolean;
  position: number;
  agent: string | null;
  created_at: string;
  updated_at: string;
};
export type Line = {
  id: string;
  brief_id: string;
  text: string;
  source: "user" | "agent";
  agent: string | null;
  position: number;
  created_at: string;
};
export type Question = {
  id: string;
  brief_id: string;
  question: string;
  options: string[];
  answer_picks: string[] | null;
  answer_note: string | null;
  answered_at: string | null;
  answered_via: string | null;
  dismissed_at: string | null;
  agent: string | null;
  created_at: string;
};
export type Doc = {
  id: string;
  brief_id: string;
  ref: string;
  label: string | null;
};
export type PC = {
  id: string;
  name: string;
  platform: string;
  agents: string[];
  slots: number;
  last_seen_at: string | null;
  settings: Row;
};
export type Chat = {
  id: string;
  pc_id: string | null;
  project_id: string | null;
  folder_path: string;
  title: string;
  agent: "claude" | "codex" | "antigravity";
  access: "ask" | "edit" | "full";
  model: string | null;
  effort: string | null;
  state: "queued" | "running" | "needs_you" | "done" | "stopped" | "failed";
  step: string | null;
  debrief: string | null;
  debrief_read_at: string | null;
  updated_at: string;
  created_at: string;
  stop_requested_at?: string | null;
};
export type Message = {
  id: string;
  chat_id: string;
  role: "user" | "agent" | "tool" | "system";
  text: string;
  payload: Row;
  created_at: string;
};
export type Approval = {
  id: string;
  chat_id: string;
  command: string;
  state: "waiting" | "allowed" | "denied";
  answered_at: string | null;
};
export type Attachment = {
  id: string;
  brief_id: string | null;
  chat_id: string | null;
  storage_path: string;
  name: string;
  mime_type: string;
  size_bytes: number;
};
export type Settings = {
  user_id: string;
  selected_pc_id: string | null;
  default_kind: Kind;
  kind_order: Kind[];
  default_agent: Chat["agent"];
  default_access: Chat["access"];
  preferences: Row;
  search_order: string;
  project_colours: string[];
};
export type Snapshot = {
  shelves: Shelf[];
  folders: Folder[];
  projects: Project[];
  briefs: Brief[];
  brief_lines: Line[];
  questions: Question[];
  brief_docs: Doc[];
  pcs: PC[];
  chats: Chat[];
  chat_messages: Message[];
  approvals: Approval[];
  attachments: Attachment[];
  user_settings: Settings[];
  recipes: Row[];
  rules: Row[];
  trusted_folders: Row[];
  profiles: Row[];
  brief_history: Row[];
  chat_briefs: Row[];
};
export const tables = [
  "shelves",
  "folders",
  "projects",
  "briefs",
  "brief_lines",
  "questions",
  "brief_docs",
  "pcs",
  "chats",
  "chat_messages",
  "approvals",
  "attachments",
  "user_settings",
  "recipes",
  "rules",
  "trusted_folders",
  "profiles",
  "brief_history",
  "chat_briefs",
] as const;
export type Table = (typeof tables)[number];
export type Change = {
  table: Table;
  verb: "upsert" | "update" | "delete";
  row: Row;
  key?: string;
};
export type Mutation = Change & {
  id: string;
  batch: string;
  key: string;
  held?: boolean;
  releaseAt?: number;
  holdId?: string;
};
export type Route = { path: string; label: string };
export function emptySnapshot(): Snapshot {
  return Object.fromEntries(tables.map((t) => [t, []])) as unknown as Snapshot;
}
export function age(iso: string) {
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - Date.parse(iso)) / 60000),
  );
  return minutes < 1
    ? "now"
    : minutes < 60
      ? minutes + "m"
      : minutes < 1440
        ? Math.floor(minutes / 60) + "h"
        : Math.floor(minutes / 1440) + "d";
}
export function isOnline(pc?: PC) {
  return !!pc?.last_seen_at && Date.now() - Date.parse(pc.last_seen_at) < 60000;
}
