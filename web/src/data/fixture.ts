import { emptySnapshot, type Brief, type Snapshot } from '@brief/core';
export function briefFixture(): Snapshot {
  const data = designFixture();
  data.questions = [
    {
      ...data.questions[0],
      id: 'brief-question-1',
      brief_id: 'brief-0',
      question: 'keep the old route while the new one settles?',
      options: ['keep it for a week', 'remove it now'],
    },
    {
      ...data.questions[0],
      id: 'brief-question-2',
      brief_id: 'brief-0',
      question: 'what should the fallback message say?',
      options: [],
      created_at: new Date(Date.now() + 1000).toISOString(),
    },
  ];
  data.brief_history = [
    {
      id: 'brief-history-1',
      brief_id: 'brief-0',
      action: 'updated',
      before_value: { text: 'check the sign-in redirect', kind: 'glitch', state: 'open' },
      after_value: { text: 'fix the redirect loop', kind: 'glitch', state: 'doing' },
      created_at: new Date().toISOString(),
    },
  ];
  return data;
}
// Isolated development preview for whole Inbox filing/answering acceptance.
export function inboxEmptyFixture(): Snapshot {
  const data = designFixture();
  data.briefs = data.briefs.map((b) => ({
    ...b,
    project_id: data.projects[0].id,
    state: b.state === 'blocked' ? 'open' : b.state,
  }));
  data.questions = [];
  data.approvals = [];
  return data;
}
export function inboxFixture(): Snapshot {
  const data = designFixture();
  data.questions.push(
    {
      ...data.questions[0],
      id: 'question-2',
      question: 'which fallback should follow sign-in?',
      options: ['stay on this page', 'return to the last project'],
      created_at: new Date(Date.now() + 1000).toISOString(),
    },
    {
      ...data.questions[0],
      id: 'question-text',
      brief_id: 'brief-14',
      question: 'what should the offline message say?',
      options: [],
    },
  );
  data.briefs = data.briefs.map((b) =>
    b.id === 'brief-14'
      ? { ...b, state: 'blocked' }
      : b.id === 'brief-15'
        ? { ...b, created_at: new Date(Date.now() - 86400000).toISOString() }
        : b.id === 'brief-16'
          ? { ...b, created_at: new Date(Date.now() - 86400000 * 6).toISOString() }
          : b,
  );
  data.approvals = [
    {
      id: 'approval-inbox',
      chat_id: 'chat-1',
      command: 'npm test',
      state: 'waiting',
      answered_at: null,
    },
  ];
  return data;
}
export function designFixture(): Snapshot {
  const data = emptySnapshot(),
    now = new Date().toISOString(),
    shelf = '10000000-0000-4000-8000-000000000001',
    project = '20000000-0000-4000-8000-000000000001';
  data.shelves = [{ id: shelf, name: 'apps', position: 0 }];
  data.folders = [
    { id: 'ping', shelf_id: shelf, name: 'ping', position: 0, pinned: false },
    { id: 'home', shelf_id: shelf, name: 'home', position: 1, pinned: false },
  ];
  data.projects = ['brief', 'solar', 'mathcoach', 'portfolio', 'radar', 'sonar', 'lidar'].map((name, i) => ({
    id: i === 0 ? project : 'project-' + i,
    name,
    shelf_id: shelf,
    folder_id: i > 3 ? 'ping' : null,
    color: ['#A3E635', '#8B5CF6', '#F43F5E', '#F59E0B', '#3B82F6', '#10B981', '#2E3238'][i],
    icon: ['term', 'sun', 'sigma', 'globe', 'radar', 'sonar', 'lidar'][i],
    pinned: i < 2,
    position: i + 2,
    repo_path: '~/dev/' + name,
    repo_url: i === 0 ? 'https://github.com/MichalDakowicz/brief' : null,
    view: 'state',
    folded_sections: [],
    art_kind: null,
    art_path: null,
    art_original_path: null,
    art_name: null,
    art_crop: null,
  }));
  const specs: [string, Brief['kind'], Brief['state'], string | null][] = [
    ['fix the redirect loop', 'glitch', 'doing', 'claude'],
    ['rail icons at 20 px', 'design', 'doing', 'codex'],
    ['share sheet loses the kind', 'glitch', 'open', 'claude'],
    ['which auth provider?', 'question', 'blocked', 'claude'],
    ['new splash colour', 'design', 'open', null],
    ['swipe between projects', 'idea', 'open', null],
    ['a tray for briefs on desktop', 'idea', 'open', null],
    ['onboarding copy, shorter', 'copy', 'open', null],
    ['drop the stats tab', 'removal', 'open', null],
    ['how others do share sheets', 'research', 'open', null],
    ['login button crashes on tap', 'glitch', 'done', null],
    ['a widget for the watch', 'idea', 'parked', null],
    ['cosmic colour for the hub', 'design', 'open', null],
    ['sync drops the last note offline', 'glitch', 'open', null],
    ['login crashes on android 14', 'glitch', 'open', null],
    ['weekly digest for solar', 'research', 'open', null],
    ['store listing, shorter', 'copy', 'open', null],
  ];
  data.briefs = specs.map(([text, kind, state, agent], i) => ({
    id: 'brief-' + i,
    project_id: i === 12 ? 'project-1' : i > 12 ? null : project,
    text,
    kind,
    state,
    agent,
    importance: i === 0 || i === 13 ? 'high' : 'normal',
    archived: false,
    position: i,
    created_at: new Date(Date.now() - (i + 1) * 120000).toISOString(),
    updated_at: now,
  }));
  data.brief_lines = [
    {
      id: 'line-1',
      brief_id: 'brief-0',
      text: 'happens right after google sign-in, never with email',
      source: 'user',
      agent: null,
      position: 0,
      created_at: now,
    },
    {
      id: 'line-2',
      brief_id: 'brief-0',
      text: 'only on the web build; android is fine',
      source: 'user',
      agent: null,
      position: 1,
      created_at: now,
    },
  ];
  data.questions = [
    {
      id: 'question-1',
      brief_id: 'brief-3',
      question: 'which provider should sign-in support first? i can wire one now and the other later.',
      options: ['google', 'github', 'email', 'both google and github'],
      answer_picks: null,
      answer_note: null,
      answered_at: null,
      answered_via: null,
      dismissed_at: null,
      agent: 'claude',
      created_at: now,
    },
  ];
  data.pcs = [
    {
      id: 'pc-1',
      name: 'michu-pc',
      platform: 'windows 11',
      agents: ['claude', 'codex', 'antigravity'],
      slots: 4,
      last_seen_at: now,
      settings: {},
    },
  ];
  data.chats = [
    {
      id: 'chat-1',
      pc_id: 'pc-1',
      project_id: project,
      folder_path: '~/dev/brief',
      title: 'fix the redirect loop',
      agent: 'claude',
      access: 'edit',
      model: 'opus 5.5',
      effort: 'high',
      state: 'running',
      step: 'editing src/routes/auth.ts',
      debrief: null,
      debrief_read_at: null,
      updated_at: now,
      created_at: now,
    },
    {
      id: 'chat-2',
      pc_id: 'pc-1',
      project_id: project,
      folder_path: '~/dev/brief',
      title: 'share sheet loses the kind',
      agent: 'claude',
      access: 'edit',
      model: 'opus 5.5',
      effort: 'high',
      state: 'done',
      step: null,
      debrief: 'Fixed: the share sheet now keeps the kind you picked. Test added.',
      debrief_read_at: null,
      updated_at: now,
      created_at: now,
    },
  ];
  data.chat_briefs = [
    { chat_id: 'chat-1', brief_id: 'brief-0' },
    { chat_id: 'chat-2', brief_id: 'brief-2' },
  ];
  data.chat_messages = [
    {
      id: 'message-1',
      chat_id: 'chat-1',
      role: 'user',
      text: 'it loops only on web. check the session refresh.',
      payload: {},
      created_at: now,
    },
    {
      id: 'message-2',
      chat_id: 'chat-1',
      role: 'agent',
      text: 'Found it. The callback checks the session twice: once in useSession and again in the route guard. The second check runs before the cookie is set, so it sends you back to google.\n\n```diff\n// src/lib/session.ts\n- if (!session) await refreshSession()\n+ if (!session && !isCallback) await refreshSession()\n```',
      payload: {},
      created_at: now,
    },
  ];
  data.brief_docs = [
    {
      id: 'doc-1',
      brief_id: 'brief-0',
      ref: 'https://auth0.com/docs/authenticate/login/redirect-users-after-login',
      label: 'Redirect loops in OAuth callbacks',
    },
    {
      id: 'doc-2',
      brief_id: 'brief-0',
      ref: 'src/routes/auth.ts',
      label: null,
    },
  ];
  data.trusted_folders = [{ id: 'trusted-1', pc_id: 'pc-1', path: '~/dev/brief' }];
  return data;
}
