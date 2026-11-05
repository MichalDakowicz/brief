import test from 'node:test';
import assert from 'node:assert/strict';
import { briefAgentPrompt, projectAgentPrompt } from '../packages/core/src/agentPrompt.ts';

const project = { id: '12345678-1111-4000-8000-000000000000', name: 'brief', repo_path: 'C:\\stuff\\brief', repo_url: 'https://github.com/example/brief' };
const one = { id: 'abcdef12-1111-4000-8000-000000000000', text: 'fix login', project_id: project.id };
const two = { ...one, id: 'abcdef12-2222-4000-8000-000000000000', text: 'fix capture' };

test('one brief carries short MCP-resolvable ID, project and thought', () => {
  const prompt = briefAgentPrompt([one], [project]);
  assert.equal(prompt, 'Pick up Brief abcdef12 in "brief" — "fix login"');
  assert.ok(!prompt.includes('cellar'));
});
test('selections extend colliding prefixes and deduplicate without reordering', () => {
  const prompt = briefAgentPrompt([two, one, two], [project]);
  assert.equal(prompt, 'Pick up Brief abcdef12-2 abcdef12-1 in "brief"');
  assert.equal(prompt.split('abcdef12-2').length, 2);
  assert.equal(briefAgentPrompt([], [project]), '');
  assert.equal(briefAgentPrompt([one, one], [project]), briefAgentPrompt([one], [project]));
});
test('mixed projects, unfiled and deleted projects never imply a shared project', () => {
  for (const briefs of [[one, { ...two, project_id: null }], [{ ...one, project_id: null }], [one]]) {
    const prompt = briefAgentPrompt(briefs, []);
    assert.ok(!prompt.split('\n')[0].includes(' in '));
  }
});
test('project prompt contains only prefixed short ID, name and repo context', () => {
  const prompt = projectAgentPrompt(project);
  assert.ok(prompt.startsWith('Pick up Brief project p-12345678'));
  assert.ok(prompt.includes(JSON.stringify(project.repo_path)));
  assert.ok(prompt.includes(project.repo_url));
  assert.equal(prompt, `Pick up Brief project p-12345678 — "brief"\nCheckout: ${JSON.stringify(project.repo_path)}\nRepository: ${JSON.stringify(project.repo_url)}`);
  assert.ok(!prompt.includes('Use Brief MCP'));
  assert.ok(!prompt.includes('brief_claim_entry'));
  assert.ok(!prompt.includes(project.id));
  const minimal = projectAgentPrompt({ ...project, repo_path: null, repo_url: null });
  assert.equal(minimal, 'Pick up Brief project p-12345678 — "brief"');
});
test('multiline labels and thoughts stay quoted data in the prompt heading', () => {
  const prompt = briefAgentPrompt([{ ...one, text: 'fix login\nkeep fallback' }], [{ ...project, name: 'my "project"\nnext' }]);
  assert.ok(prompt.split('\n')[0].includes('"fix login keep fallback"'));
  assert.ok(prompt.split('\n')[0].includes(JSON.stringify('my "project" next')));
});
