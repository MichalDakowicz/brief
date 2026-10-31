import type { Chat, Settings } from '@brief/core';
import { designFixture } from './fixture.ts';
export function deskFixture() {
  const data = designFixture(),
    now = new Date().toISOString(),
    project = data.projects[0];
  data.pcs[0].last_seen_at = now;
  data.pcs[0].settings = {
    metrics: {
      cpu_percent: 23,
      gpu_percent: 8,
      memory_used_gb: 11.4,
      memory_total_gb: 32,
      disk_free_gb: 412,
      disk_total_gb: 1000,
      recorded_at: now,
    },
    commands: [
      { name: 'test', command: 'npm test' },
      { name: 'build', command: 'npm run build' },
      { name: 'lint', command: 'npm run lint' },
      { name: 'start', command: 'npm run dev' },
      { name: 'format', command: 'npm run format' },
      { name: 'types', command: 'npm run typecheck', project_id: project.id },
    ],
  };
  data.pcs.push({
    id: 'desk-second-pc',
    name: 'studio-mac',
    platform: 'macOS',
    agents: ['codex'],
    slots: 2,
    last_seen_at: null,
    settings: {},
  });
  data.user_settings = [
    {
      user_id: 'design-preview-desk',
      selected_pc_id: data.pcs[0].id,
      default_agent: 'claude',
      default_access: 'ask',
      default_kind: 'idea',
      kind_order: [],
      preferences: {},
      search_order: 'recent',
      project_colours: [],
    } as Settings,
  ];
  const job = (id: string, title: string, state: Chat['state']): Chat => ({
    id,
    title,
    pc_id: data.pcs[0].id,
    project_id: project.id,
    folder_path: project.repo_path!,
    agent: 'claude',
    access: 'ask',
    state,
    model: null,
    effort: 'high',
    step: state === 'running' ? 'running tests' : null,
    debrief: null,
    debrief_read_at: null,
    created_at: now,
    updated_at: now,
  });
  data.chats = [
    ...data.chats,
    job('desk-job-run', '$test', 'running'),
    job('desk-job-fail', '$build', 'failed'),
    job('desk-job-wait', 'review auth command', 'needs_you'),
  ];
  data.approvals = [
    { id: 'desk-approval', chat_id: 'desk-job-wait', command: 'npm test -- auth', state: 'waiting', answered_at: null },
  ];
  data.chat_messages.push(
    {
      id: 'desk-test-request',
      chat_id: 'desk-job-run',
      role: 'user',
      text: 'npm test',
      payload: { command: 'test', command_text: 'npm test' },
      created_at: now,
    },
    {
      id: 'desk-test-output',
      chat_id: 'desk-job-run',
      role: 'tool',
      text: 'Running auth tests\n18 assertions passed\nWaiting for remaining tests…',
      payload: { title: 'auth tests' },
      created_at: now,
    },
    {
      id: 'desk-build-request',
      chat_id: 'desk-job-fail',
      role: 'user',
      text: 'npm run build',
      payload: { command: 'build', command_text: 'npm run build' },
      created_at: now,
    },
    {
      id: 'desk-build-output',
      chat_id: 'desk-job-fail',
      role: 'tool',
      text: 'Build failed\nsrc/auth.ts:42: session can be null',
      payload: { exit_code: 1 },
      created_at: now,
    },
  );
  return data;
}
