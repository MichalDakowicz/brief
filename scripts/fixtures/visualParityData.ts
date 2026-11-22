import { emptySnapshot, kinds, type Brief, type Project } from '@brief/core/model';

export const parityProject = '20000000-0000-4000-8000-000000000001';
export const parityBrief = 'parity-redirect';
export const parityImage = 'iVBORw0KGgoAAAANSUhEUgAAAHAAAABIBAMAAADc52y4AAAAMFBMVEVMaXEiJSoiJSsiJSoqKioiJSokJCcjJiuj5jVpjzBdfS8yOyyPyTN+rzKd3DRFWy1BFJqWAAAAB3RSTlMAkczzBisYWvmKoAAAAAlwSFlzAAALEwAACxMBAJqcGAAAASZJREFUWIXtlzFKQ0EQhifgAVIoOYCFvU1aPYKV50iCDOFF61+JtkZI7yPYv+YdwOABFL2DlmllRWzevgE/YuX76/l2dv+dnWXM7GTff6nDPTOzYwfaNds5IOD4yHqEc+/bKQPPbMDAkaEjuo9tyMCJMc69AwN15gTqzPkf5hSrioG1nhhY6mYDQX0gsJa0QeY8SlcE9JTyNgaL5fs64/2LdBmDC2VDziU9R2AKyIYspOsITAmzKaeS3trB4ouTMqcspXnVCqZ1k15XDT1IzcL7AWcKNa/awIsY1P3WwRnd6vQ7Yn3X0DI0B1+H0wJwXHJOi9zxs8IPebuto6bNqqTtsaQNuaZfQEE/nVZ14J+YM2TchI9IAwaO+BjYY2Cfj7p4uKbj/CdYx2xnoNnGsgAAAABJRU5ErkJggg==';

export function visualParityData(empty = false) {
  const data = emptySnapshot();
  const now = new Date().toISOString();
  const shelf = 'parity-apps';
  data.shelves = [{ id: shelf, name: 'apps', position: 0 }];
  data.folders = [
    { id: 'parity-tools', shelf_id: shelf, name: 'tools', position: 0, pinned: false },
    { id: 'parity-lab', shelf_id: shelf, name: 'lab', position: 1, pinned: false },
  ];
  const project: Project = {
    id: parityProject, shelf_id: shelf, folder_id: null, name: 'brief', color: '#A3E635', icon: 'term',
    pinned: true, position: 2, repo_path: '~/dev/brief', repo_url: null, view: 'state', folded_sections: [],
    art_kind: null, art_path: null, art_original_path: null, art_name: null, art_crop: null,
  };
  data.projects = [
    project,
    { ...project, id: 'parity-solar', name: 'solar', icon: 'sun', color: '#8B5CF6', pinned: false, position: 3 },
    { ...project, id: 'parity-radar', name: 'radar', folder_id: 'parity-tools', icon: 'radar', color: '#3B82F6', pinned: false, position: 4 },
  ];
  const brief: Brief = {
    id: parityBrief, project_id: parityProject, text: 'fix the redirect loop', kind: 'glitch', state: 'doing',
    archived: false, position: 0, importance: 'high', agent: 'claude', created_at: now, updated_at: now,
  };
  if (!empty) {
    data.briefs = [
      brief,
      { ...brief, id: 'parity-question', text: 'which auth provider?', kind: 'question', state: 'blocked', position: 1 },
      { ...brief, id: 'parity-open', text: 'new splash colour', kind: 'design', state: 'open', position: 2 },
      { ...brief, id: 'parity-done', text: 'previous design', kind: 'design', state: 'done', position: 3 },
      { ...brief, id: 'parity-parked', text: 'later experiment', kind: 'idea', state: 'parked', position: 4 },
      { ...brief, id: 'parity-archive', text: 'redirect from an old screen', state: 'open', archived: true, position: 5 },
      { ...brief, id: 'parity-one', project_id: 'parity-solar', text: 'one solar brief', kind: 'idea', state: 'open' },
      { ...brief, id: 'parity-unfiled', project_id: null, text: 'check the capture draft', state: 'open' },
    ];
    data.questions = [{
      id: 'parity-q1', brief_id: 'parity-question', question: 'which provider should sign-in support first?',
      options: ['google', 'github'], answer_picks: null, answer_note: null, answered_at: null,
      answered_via: null, dismissed_at: null, agent: 'claude', created_at: now,
    }];
    data.brief_lines = [
      { id: 'parity-note', brief_id: parityBrief, text: 'check the callback and session refresh', source: 'user', agent: null, position: 0, created_at: now },
      { id: 'parity-picture', brief_id: parityBrief, text: 'the redirect after sign-in', source: 'user', agent: null, position: 1, created_at: now },
    ];
    data.attachments = [{
      id: 'parity-picture', brief_id: parityBrief, chat_id: null, name: 'redirect.png',
      storage_path: 'visual-parity/parity-picture/redirect.png', mime_type: 'image/png', size_bytes: 451,
    }];
    data.brief_docs = [{ id: 'parity-doc', brief_id: parityBrief, ref: 'https://example.com/redirect', label: 'redirect reference' }];
    data.brief_history = [{ id: 'parity-history', brief_id: parityBrief, action: 'updated', created_at: now }];
  }
  data.profiles = [{ display_name: 'visual fixture' }];
  data.user_settings = [{
    user_id: 'visual-parity', selected_pc_id: null, default_kind: 'idea', kind_order: [...kinds],
    default_agent: 'claude', default_access: 'ask', preferences: { keepProject: true, projectView: 'state' },
    search_order: 'relevance', project_colours: [],
  }];
  return data;
}
