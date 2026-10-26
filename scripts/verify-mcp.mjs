import fs from 'node:fs';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const env = Object.fromEntries(fs.readFileSync('.env', 'utf8').split(/\r?\n/).filter(line => line.includes('=')).map(line => {
  const at = line.indexOf('='); return [line.slice(0, at), line.slice(at + 1).trim().replace(/^['"]|['"]$/g, '')];
}));
const url = env.EXPO_PUBLIC_SUPABASE_URL;
assert.equal(new URL(url).hostname, 'brcwbinkffupgsebwbpl.supabase.co');
const endpoint = `${url}/functions/v1/mcp`;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, env.SUPABASE_SERVICE_ROLE_KEY, options);
const users = [], apps = [], agents = [], objects = [];
const ok = result => { if (result.error) throw new Error(result.error.message); return result.data; };
async function fixture() {
  const email = `brief-mcp-${randomUUID()}@example.com`, password = `Brief-${randomUUID()}!`;
  const user = ok(await admin.auth.admin.createUser({ email, password, email_confirm: true })).user;
  users.push(user.id);
  const app = createClient(url, env.EXPO_PUBLIC_SUPABASE_ANON_KEY, options);
  ok(await app.auth.signInWithPassword({ email, password })); apps.push(app);
  return app;
}
async function connect(token, agent) {
  const client = new Client({ name: 'brief-verification', version: '1.0' });
  agents.push(client);
  await client.connect(new StreamableHTTPClientTransport(new URL(endpoint), { requestInit: { headers: { Authorization: `Bearer ${token}`, 'x-brief-agent': agent } } }));
  return client;
}
async function raw(client, name, args = {}) { return client.callTool({ name: `brief_${name}`, arguments: args }); }
async function call(client, name, args = {}) {
  const result = await raw(client, name, args);
  assert.ok(!result.isError, result.content?.find(c => c.type === 'text')?.text ?? `${name} failed`);
  return JSON.parse(result.content.find(c => c.type === 'text').text);
}
async function rejected(client, name, args = {}) { assert.equal((await raw(client, name, args)).isError, true, `${name} must reject`); }
try {
  const app = await fixture(), otherApp = await fixture();
  const token = ok(await app.rpc('mint_agent_token', { p_label: 'MCP verification' }));
  const second = ok(await app.rpc('mint_agent_token', { p_label: 'second worker' }));
  const otherToken = ok(await otherApp.rpc('mint_agent_token', { p_label: 'other account' }));
  assert.match(token.token, /^brf_[a-f0-9]{64}$/);
  assert.ok(!JSON.stringify(ok(await app.rpc('list_agent_tokens'))).includes(token.token));
  assert.equal(ok(await otherApp.rpc('list_agent_tokens')).length, 1);
  assert.ok((await otherApp.rpc('revoke_agent_token', { p_id: token.id })).error);
  assert.ok((await app.rpc('agent_execute', { p_hash: 'anything', p_agent: 'intruder', p_action: 'snapshot' })).error);
  const unauthenticated = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  assert.equal(unauthenticated.status, 401);
  const one = await connect(token.token, 'fixture-one'), two = await connect(second.token, 'fixture-two'), outsider = await connect(otherToken.token, 'fixture-other');
  const tools = await one.listTools();
  assert.equal(tools.tools.length, 23);
  const shelf = await call(one, 'create_shelf', { name: 'mcp verification' });
  const targetShelf = await call(one, 'create_shelf', { name: 'destination' });
  await call(one, 'rename_shelf', { shelf: shelf.id, name: 'renamed shelf' });
  const project = await call(one, 'create_project', { shelf: shelf.id, name: 'mcp fixture', repo_path: 'C:/mcp-fixture' });
  await call(one, 'rename_project', { project: project.id, name: 'renamed project' });
  await call(one, 'link_repo', { project: project.id, repo_url: 'github.com/fixture/brief' });
  await call(one, 'move_project', { project: project.id, shelf: targetShelf.id });
  assert.equal((await call(one, 'list_projects', { shelf: targetShelf.id }))[0].id, project.id);
  assert.equal((await call(one, 'orient', { cwd: 'c:\\mcp-fixture\\src' })).projects[0].id, project.id);
  assert.ok((await call(one, 'list_shelves')).some(s => s.id === targetShelf.id));
  const request = randomUUID();
  const brief = await call(one, 'create_entry', { project: project.id, text: 'verify MCP workflow', kind: 'glitch', request_id: request });
  assert.equal((await call(one, 'create_entry', { project: project.id, text: 'verify MCP workflow', kind: 'glitch', request_id: request })).id, brief.id);
  await rejected(one, 'create_entry', { project: project.id, text: 'different payload', kind: 'glitch', request_id: request });
  const appBrief = ok(await app.from('briefs').select('*').eq('id', brief.id).single());
  assert.equal(appBrief.text, 'verify MCP workflow');
  assert.equal((await call(outsider, 'list_entries')).rows.length, 0);
  await rejected(outsider, 'get_entry', { entry: brief.id });
  await rejected(outsider, 'create_entry', { project: project.id, text: 'cross account', kind: 'idea' });
  const race = await Promise.all([raw(one, 'claim_entry', { entry: brief.id }), raw(two, 'claim_entry', { entry: brief.id })]);
  assert.equal(race.filter(r => !r.isError).length, 1);
  const winner = race[0].isError ? two : one, loser = winner === one ? two : one;
  const winnerName = winner === one ? 'fixture-one' : 'fixture-two';
  assert.equal(ok(await app.from('briefs').select('agent').eq('id', brief.id).single()).agent, winnerName);
  await rejected(loser, 'append_line', { entry: brief.id, text: 'must not append' });
  await rejected(loser, 'finish_entry', { entry: brief.id, outcome: 'done', note: 'must not finish' });
  await rejected(loser, 'archive_entry', { entry: brief.id, reason: 'must not archive' });
  const another = await call(one, 'create_entry', { text: 'another brief', kind: 'idea' });
  await rejected(winner, 'claim_entry', { entry: another.id });
  const lineRequest = randomUUID();
  await call(winner, 'append_line', { entry: brief.id, text: 'verified callback', request_id: lineRequest });
  await call(winner, 'append_line', { entry: brief.id, text: 'verified callback', request_id: lineRequest });
  assert.equal(ok(await app.from('brief_lines').select('id').eq('brief_id', brief.id)).length, 1);
  const doc = await call(winner, 'add_doc', { entry: brief.id, ref: 'docs/Auth.md', label: 'auth notes' });
  assert.equal((await call(winner, 'add_doc', { entry: brief.id, ref: 'docs/Auth.md' })).id, doc.id);
  const imageId = randomUUID(), path = `${users[0]}/${imageId}.png`;
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXioAAAAASUVORK5CYII=', 'base64');
  objects.push(path);
  ok(await app.storage.from('brief-files').upload(path, png, { contentType: 'image/png' }));
  ok(await app.from('attachments').insert({ id: imageId, brief_id: brief.id, storage_path: path, name: 'fixture.png', mime_type: 'image/png', size_bytes: png.length }));
  const withImage = await raw(winner, 'get_entry', { entry: brief.id });
  assert.ok(withImage.content.some(c => c.type === 'image' && c.mimeType === 'image/png'));
  const image = await raw(winner, 'get_picture', { entry: brief.id, picture: imageId });
  assert.equal(image.content[0].type, 'image');
  const otherBrief = await call(outsider, 'create_entry', { text: 'other account picture probe', kind: 'idea' });
  const forged = randomUUID();
  ok(await otherApp.from('attachments').insert({ id: forged, brief_id: otherBrief.id, storage_path: path, name: 'forged.png', mime_type: 'image/png', size_bytes: png.length }));
  await rejected(outsider, 'get_picture', { entry: otherBrief.id, picture: forged });
  await call(winner, 'ask', { entry: brief.id, question: 'which provider?', options: ['google', 'github'] });
  assert.equal(ok(await app.from('briefs').select('state').eq('id', brief.id).single()).state, 'blocked');
  await rejected(winner, 'claim_entry', { entry: brief.id });
  const q = ok(await app.from('questions').select('*').eq('brief_id', brief.id).single());
  ok(await app.from('questions').update({ answer_picks: ['google'], answered_at: new Date().toISOString(), answered_via: 'app' }).eq('id', q.id));
  assert.ok((await call(winner, 'check_answers', { cwd: 'C:/mcp-fixture' })).some(question => question.id === q.id));
  await call(winner, 'claim_entry', { entry: brief.id });
  await call(winner, 'ask', { entry: brief.id, question: 'which environment?', options: ['preview', 'production'] });
  await rejected(winner, 'answer_question', { entry: brief.id, picks: ['invalid'] });
  assert.equal(ok(await app.from('briefs').select('state').eq('id', brief.id).single()).state, 'blocked');
  await call(winner, 'answer_question', { entry: brief.id, picks: ['preview'], note: 'user chose preview' });
  await call(winner, 'claim_entry', { entry: brief.id });
  await call(winner, 'unclaim_entry', { entry: brief.id, note: 'checkpoint' });
  await call(winner, 'claim_entry', { entry: brief.id });
  await call(winner, 'finish_entry', { entry: brief.id, outcome: 'done', note: 'verified workflow' });
  assert.equal(ok(await app.from('briefs').select('state').eq('id', brief.id).single()).state, 'done');
  await call(winner, 'reopen_entry', { entry: brief.id, reason: 'verify parking' });
  await call(winner, 'claim_entry', { entry: brief.id });
  await call(winner, 'finish_entry', { entry: brief.id, outcome: 'dropped', note: 'parked without deleting' });
  assert.equal(ok(await app.from('briefs').select('state').eq('id', brief.id).single()).state, 'parked');
  await call(winner, 'archive_entry', { entry: brief.id, reason: 'put away after verification' });
  assert.equal((await call(winner, 'list_entries', { project: project.id })).rows.length, 0);
  assert.equal((await call(winner, 'list_entries', { project: project.id, archived: true, search: 'callback' })).rows.length, 1);
  await call(winner, 'reopen_entry', { entry: brief.id, reason: 'restore after verification' });
  assert.ok(ok(await app.from('brief_history').select('id').eq('brief_id', brief.id)).length > 5);
  const pending = (await call(one, 'list_entries', { limit: 1 }));
  assert.equal(pending.more, true); assert.equal(pending.cursor, 1);
  ok(await app.rpc('revoke_agent_token', { p_id: token.id }));
  const revoked = await fetch(endpoint, { method: 'POST', headers: { Authorization: `Bearer ${token.token}`, 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 9, method: 'tools/list' }) });
  assert.equal(revoked.status, 401);
  console.log('PASS: 23 live MCP tools, SDK handshake, shared app data, atomic claim race, caller isolation, replay protection, app/chat answers, picture ownership, documents, history, parking and immediate revocation');
} finally {
  await Promise.all(agents.map(client => client.close()));
  if (objects.length) ok(await admin.storage.from('brief-files').remove(objects));
  await Promise.all(apps.map(app => app.auth.signOut()));
  for (const id of users) ok(await admin.auth.admin.deleteUser(id));
  console.log('verification fixtures removed');
}
