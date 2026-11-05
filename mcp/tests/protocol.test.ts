import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createHandler } from '../../supabase/functions/mcp/handler.ts';
import { normalizePath, pathScope, resolveRow, type Gateway } from '../../supabase/functions/mcp/server.ts';

const token = 'brf_' + 'a'.repeat(64);
const project = { id: 'a1234567-0000-4000-8000-000000000000', name: 'brief', repo_path: 'C:\\stuff\\brief' };
const brief = { id: 'b1234567-0000-4000-8000-000000000000', project_id: project.id, text: 'fix login', kind: 'glitch', state: 'open', archived: false };
const calls: { action: string; args?: Record<string, unknown>; requestId?: string }[] = [];
const snapshot = { projects: [project], shelves: [], briefs: [brief], brief_lines: [{ id: 'line', brief_id: brief.id, text: 'oauth callback' }], questions: [], brief_docs: [], attachments: [], recipes: [], rules: [], phone: false };
const gateway: Gateway = {
  execute: async (action, args, requestId) => { calls.push({ action, args, requestId }); return action === 'snapshot' ? snapshot : brief; },
  picture: async () => ({ data: 'AAAA', mimeType: 'image/png' }),
};
test('path scoping respects boundaries, nested checkouts and Windows casing', () => {
  assert.equal(normalizePath('C:\\Stuff\\Brief\\'), 'c:/stuff/brief');
  assert.deepEqual(pathScope('C:/stuff/brief/src', [project]), [project]);
  assert.deepEqual(pathScope('C:/stuff/briefly', [project]), []);
  const nested = { id: 'nested', repo_path: 'C:/stuff/brief/sub' };
  assert.deepEqual(pathScope('C:/stuff/brief/sub/src', [project, nested]), [nested]);
  assert.deepEqual(pathScope('C:/stuff', [project]), [project]);
});
test('ambiguous short IDs and duplicate names fail before writes', () => {
  assert.equal(resolveRow('b123', [brief], 'brief').id, brief.id);
  assert.equal(resolveRow('p-a1234567', [project], 'project').id, project.id);
  assert.throws(() => resolveRow('p-a1234567', [project, { ...project, id: 'a1234567-1111-4000-8000-000000000000' }], 'project'), /ambiguous/);
  assert.throws(() => resolveRow('p-b1234567', [brief], 'brief'), /not found/);
  assert.throws(() => resolveRow('b123', [brief, { ...brief, id: 'b123-other' }], 'brief'), /ambiguous/);
  assert.throws(() => resolveRow('brief', [project, { ...project, id: 'other' }], 'project'), /ambiguous/);
  assert.throws(() => resolveRow('', [project], 'project'), /not found/);
});
test('HTTP handler validates auth, JSON, notifications, methods and batch limits', async () => {
  let revoked = false;
  const handler = createHandler(async value => { assert.equal(value, token); if (revoked) throw new Error('invalid or revoked agent token'); return gateway; });
  const request = (body: string, bearer = token) => new Request('https://brief.test/mcp', { method: 'POST', headers: { Authorization: `Bearer ${bearer}` }, body });
  assert.equal((await handler(new Request('https://brief.test/mcp', { method: 'OPTIONS' }))).status, 204);
  assert.equal((await handler(new Request('https://brief.test/mcp'))).status, 405);
  assert.equal((await handler(request('{}', 'clr_old'))).status, 401);
  assert.equal((await handler(request('not json'))).status, 400);
  assert.equal((await handler(request('[]'))).status, 400);
  assert.equal((await handler(request(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })))).status, 202);
  const invalid = await handler(request('null'));
  assert.equal((await invalid.json()).error.code, -32600);
  revoked = true;
  assert.equal((await handler(request(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' })))).status, 401);
});
test('real MCP SDK client initializes, discovers parity tools, reads and forwards idempotent writes', async () => {
  const handler = createHandler(async () => gateway);
  const client = new Client({ name: 'test', version: '1.0' });
  const transport = new StreamableHTTPClientTransport(new URL('https://brief.test/mcp'), {
    requestInit: { headers: { Authorization: `Bearer ${token}`, 'x-brief-agent': 'test' } },
    fetch: async (input, init) => handler(new Request(input as string, init)),
  });
  await client.connect(transport);
  try {
    const tools = await client.listTools();
    assert.equal(tools.tools.length, 23);
    assert.ok(tools.tools.every(t => t.name.startsWith('brief_')));
    assert.ok(client.getInstructions()?.includes('brief_claim_entry'));
    const call = async (name: string, args: Record<string, unknown>) => {
      const result = await client.callTool({ name, arguments: args });
      assert.ok(!result.isError, JSON.stringify(result));
      return JSON.parse((result.content as { text: string }[])[0].text);
    };
    const orient = await call('brief_orient', { cwd: 'C:/stuff/brief/src' });
    assert.equal(orient.projects[0].id, project.id);
    assert.equal(orient.phone, 'not allowed');
    const found = await call('brief_list_entries', { search: 'callback' });
    assert.equal(found.rows[0].id, brief.id);
    const detail = await call('brief_get_entry', { entry: 'b123' });
    assert.equal(detail.lines[0].text, 'oauth callback');
    const id = 'cc123456-0000-4000-8000-000000000000';
    await call('brief_append_line', { entry: 'b123', text: 'fixed callback', request_id: id });
    assert.deepEqual([...calls].reverse().find(c => c.action === 'append_line'), { action: 'append_line', args: { entry: brief.id, text: 'fixed callback' }, requestId: id });
    const invalid = await client.callTool({ name: 'brief_finish_entry', arguments: { entry: 'b123', outcome: 'delete', note: 'no' } });
    assert.equal(invalid.isError, true);
  } finally { await client.close(); }
});
