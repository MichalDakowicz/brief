import type { Snapshot } from '../../mobile/src/features/data/DataProvider';
import type { Chat } from '../../mobile/src/lib/model';

export function navigationData(status: string): Snapshot {
  const chat = (id: string, state: Chat['state']): Chat => ({ id, pc_id: 'pc', project_id: null, title: 'fixture', folder_path: '', agent: 'codex', access: 'ask', model: null, effort: null, state, step: null, debrief: status === 'unread' ? 'finished' : null, debrief_read_at: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
  return {
    shelves: [], folders: [], projects: [], briefs: [], brief_lines: [], questions: [], brief_docs: [],
    pcs: status === 'unpaired' ? [] : [{ id: 'pc', name: 'fixture-pc', platform: 'fixture', agents: [], slots: 4, settings: {}, last_seen_at: status.startsWith('offline') ? null : new Date().toISOString() }],
    chats: status === 'waiting' ? [chat('one', 'needs_you'), chat('two', 'needs_you')] : ['running','offline running'].includes(status) ? [chat('run', 'running')] : status === 'unread' ? [chat('done', 'done')] : [],
    chat_messages: [], approvals: [], attachments: [], user_settings: [], recipes: [], rules: [], trusted_folders: [], profiles: [], brief_history: [], chat_briefs: [],
  };
}
