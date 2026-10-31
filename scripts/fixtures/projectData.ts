import { navigationData } from './navigationData';
import type { Brief, Chat, Project } from '../../mobile/src/lib/model';

export function projectData() {
  const data = navigationData('running');
  data.pcs[0]!.name = 'michu-pc'; data.pcs[0]!.agents = ['claude', 'codex'];
  data.shelves = [{ id: 'apps', name: 'apps', position: 0 }, { id: 'school', name: 'school', position: 1 }];
  data.folders = [{ id: 'ping', shelf_id: 'apps', name: 'ping', position: 0, pinned: false }];
  data.projects = ['brief', 'solar', 'radar', 'lidar'].map((name, index): Project => ({ id: name, name, shelf_id: 'apps', folder_id: index > 1 ? 'ping' : null, color: ['#A3E635', '#8B5CF6', '#3B82F6', '#10B981'][index]!, icon: ['term', 'sun', 'radar', 'lidar'][index]!, pinned: index === 0, position: index, repo_url: name === 'brief' ? 'github.com/MichalDakowicz/brief' : null, repo_path: name === 'brief' ? '~/dev/brief' : null, view: 'state', folded_sections: [], art_kind: null, art_path: null, art_original_path: null, art_name: null, art_crop: null }));
  const rows = [
    ['auth', 'which auth provider?', 'question', 'blocked'], ['redirect', 'fix the redirect loop', 'glitch', 'doing'], ['rail', 'rail icons at 20 px', 'design', 'doing'], ['share', 'share sheet loses the kind', 'glitch', 'done'], ['splash', 'new splash colour', 'design', 'open'], ['swipe', 'swipe between projects', 'idea', 'open'], ['tray', 'a tray for briefs on desktop', 'idea', 'open'], ['copy', 'onboarding copy, shorter', 'copy', 'open'], ['drop', 'drop the stats tab', 'removal', 'open'], ['research', 'how others do share sheets', 'research', 'open'], ['done', 'finished auth layout', 'design', 'done'], ['parked', 'later experiment', 'idea', 'parked'], ['archive', 'previous layout', 'design', 'done'],
  ] as const;
  data.briefs = rows.map(([id, text, kind, state], index): Brief => ({ id, text, kind, state, archived: id === 'archive', agent: index < 4 ? index === 2 ? 'codex' : 'claude' : null, project_id: 'brief', position: index, importance: id === 'redirect' ? 'high' : 'normal', created_at: new Date(Date.now() - 86400000 - index * 60000).toISOString(), updated_at: new Date().toISOString() }));
  data.chats = ['auth', 'redirect', 'rail', 'share'].map((id, index): Chat => ({ id: `chat-${id}`, title: id, project_id: 'brief', pc_id: 'pc', state: index === 0 ? 'needs_you' : index === 3 ? 'done' : 'running', agent: index === 2 ? 'codex' : 'claude', access: 'ask', folder_path: '~/dev/brief', model: null, effort: null, step: index === 2 ? 'resizing 14 icons in src/ui/rail' : 'editing src/routes/auth.ts', debrief: index === 3 ? 'kind is retained' : null, debrief_read_at: null, created_at: new Date(Date.now() - (index === 2 ? 14 : 2) * 60000).toISOString(), updated_at: new Date(Date.now() - 300000).toISOString() }));
  data.chat_briefs = ['auth', 'redirect', 'rail', 'share'].map(id => ({ brief_id: id, chat_id: `chat-${id}` }));
  data.questions = [{ id: 'question-auth', brief_id: 'auth', question: 'which provider should sign-in support first? i can wire one now and the other later.', options: ['Google', 'GitHub', 'email', 'all'], answer_picks: null, answer_note: null, answered_at: null, answered_via: null, dismissed_at: null, agent: 'claude', created_at: new Date().toISOString() }];
  return data;
}
