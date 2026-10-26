import test from 'node:test';
import assert from 'node:assert/strict';
import { briefAgentPrompt, projectAgentPrompt } from '../packages/core/src/agentPrompt.ts';

const project = { id: '12345678-1111-4000-8000-000000000000', name: 'brief', repo_path: 'C:\\stuff\\brief', repo_url: 'https://github.com/example/brief' };
const one = { id: 'abcdef12-1111-4000-8000-000000000000', text: 'fix login', project_id: project.id };
const two = { ...one, id: 'abcdef12-2222-4000-8000-000000000000', text: 'fix capture' };

test('one brief carries full MCP-resolvable ID, project and thought', () => {
  const prompt = briefAgentPrompt([one], [project]);
  assert.ok(prompt.startsWith(`Pick up Brief brief ${one.id} in "brief" — "fix login"`));
  for (const tool of ['brief_get_entry', 'brief_claim_entry', 'brief_append_line', 'brief_finish_entry', 'brief_check_answers']) assert.ok(prompt.includes(tool));
  assert.ok(!prompt.includes('cellar'));
});
test('selections retain distinct full IDs even with colliding prefixes; deduplicate without reordering', () => {
  const prompt = briefAgentPrompt([two, one, two], [project]);
  assert.ok(prompt.startsWith(`Pick up Brief briefs ${two.id} ${one.id} in "brief"`));
  assert.equal(prompt.split(two.id).length, 2);
  assert.equal(briefAgentPrompt([], [project]), '');
  assert.equal(briefAgentPrompt([one, one], [project]), briefAgentPrompt([one], [project]));
});
test('mixed projects, unfiled and deleted projects never imply a shared project', () => {
  for (const briefs of [[one, { ...two, project_id: null }], [{ ...one, project_id: null }], [one]]) {
    const prompt = briefAgentPrompt(briefs, []);
    assert.ok(!prompt.split('\n')[0].includes(' in '));
  }
});
test('project prompt uses server UUID, repo context and only available work with pagination', () => {
  const prompt = projectAgentPrompt(project);
  assert.ok(prompt.startsWith(`Pick up Brief project ${project.id}`));
  assert.ok(prompt.includes(JSON.stringify(project.repo_path)));
  assert.ok(prompt.includes(project.repo_url));
  assert.ok(prompt.includes(`project "${project.id}"`));
  assert.ok(prompt.includes('states ["open"] and archived false'));
  assert.ok(prompt.includes('pagination'));
  assert.ok(!prompt.includes('p-12345678'));
  const minimal = projectAgentPrompt({ ...project, repo_path: null, repo_url: null });
  assert.ok(!minimal.includes('null'));
});
test('multiline labels and thoughts stay quoted data in the prompt heading', () => {
  const prompt = briefAgentPrompt([{ ...one, text: 'fix login\nkeep fallback' }], [{ ...project, name: 'my "project"\nnext' }]);
  assert.ok(prompt.split('\n')[0].includes('"fix login keep fallback"'));
  assert.ok(prompt.split('\n')[0].includes(JSON.stringify('my "project" next')));
});
