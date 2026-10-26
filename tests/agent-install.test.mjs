import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { agentInstallCommand, briefSkillHome, briefMcpEndpoint } from '../packages/core/src/agentAccess.ts';
import { installBrief, skillFiles } from '../mcp/skill/install.mjs';
import { clients, clientPaths, mergeConfig } from '../mcp/skill/clients.mjs';
import { parse as parseToml } from 'smol-toml';
import { parse as parseJsonc } from 'jsonc-parser';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { startInstallerTui, initialSelection, changeSelection } from '../mcp/skill/tui.mjs';
import { PassThrough } from 'node:stream';

const token = 'brf_' + 'a'.repeat(64);
async function withHome(run) {
  const home = await fs.mkdtemp(path.join(os.tmpdir(), 'brief-install-test-'));
  try { await run(home); } finally { await fs.rm(home, { recursive: true, force: true }); }
}
const fetchText = async relative => fs.readFile(new URL(`../mcp/skill/${relative}`, import.meta.url), 'utf8');

test('commands match shell syntax and only full setup carries validated token', () => {
  assert.equal(agentInstallCommand('powershell'), `irm ${briefSkillHome}/install.ps1 | iex`);
  assert.equal(agentInstallCommand('sh'), `curl -fsSL ${briefSkillHome}/install.sh | sh`);
  const windows = agentInstallCommand('powershell', ` ${token}\n`);
  assert.ok(windows.includes(`$env:BRIEF_TOKEN='${token}'`));
  assert.ok(windows.includes('finally { Remove-Item Env:BRIEF_TOKEN'));
  assert.equal(agentInstallCommand('sh', token), `curl -fsSL ${briefSkillHome}/install.sh | BRIEF_TOKEN='${token}' sh`);
  assert.throws(() => agentInstallCommand('sh', "brf_'; rm -rf /; '"), /invalid/);
  assert.throws(() => agentInstallCommand('powershell', 'clr_old'), /invalid/);
});
test('full installer preserves unrelated config, installs actual skill/commands and saves exact backup', async () => withHome(async home => {
  const file = path.join(home, '.claude.json');
  const original = JSON.stringify({ theme: 'dark', projects: { example: {} }, mcpServers: { other: { command: 'existing-server' }, brief: { url: 'old' } } }, null, 4);
  await fs.writeFile(file, original);
  const result = await installBrief({ home, token, fetchText });
  assert.equal(result.connected, true); assert.equal(result.files, 5);
  const config = JSON.parse(await fs.readFile(file, 'utf8'));
  assert.equal(config.theme, 'dark');
  assert.deepEqual(config.projects, { example: {} });
  assert.deepEqual(config.mcpServers.other, { command: 'existing-server' });
  assert.equal(config.mcpServers.brief.url, briefMcpEndpoint);
  assert.equal(config.mcpServers.brief.headers.Authorization, `Bearer ${token}`);
  assert.ok(config.mcpServers.brief.headers['x-brief-agent'].startsWith('claude-'));
  const backups = (await fs.readdir(home)).filter(name => name.includes('.brief-backup-'));
  assert.equal(backups.length, 1);
  assert.equal(await fs.readFile(path.join(home, backups[0]), 'utf8'), original);
  assert.match(await fs.readFile(path.join(home, '.claude/skills/brief/SKILL.md'), 'utf8'), /name: brief/);
  for (const relative of skillFiles.filter(name => name.startsWith('commands/'))) {
    const command = await fs.readFile(path.join(home, '.claude', relative), 'utf8');
    assert.ok(command.includes('brief_')); assert.ok(!command.includes('cellar_'));
  }
  await installBrief({ home, token, fetchText });
  assert.equal((await fs.readdir(home)).filter(name => name.includes('.brief-backup-')).length, 2);
  assert.deepEqual(JSON.parse(await fs.readFile(file, 'utf8')), config);
  assert.ok(!(await fs.readdir(home)).some(name => name.endsWith('.tmp')));
}));
test('fresh setup works; skill-only refresh never opens or rewrites MCP config', async () => withHome(async home => {
  await installBrief({ home, token, fetchText });
  const file = path.join(home, '.claude.json');
  await fs.writeFile(file, '{ not valid json');
  const refreshed = await installBrief({ home, token: '', fetchText });
  assert.equal(refreshed.connected, false); assert.equal(refreshed.files, 4);
  assert.equal(await fs.readFile(file, 'utf8'), '{ not valid json');
}));
test('invalid existing config and token cannot destroy configuration', async () => {
  for (const original of ['not-json', '[]', 'null', '{"mcpServers":[]}']) await withHome(async home => {
    const file = path.join(home, '.claude.json'); await fs.writeFile(file, original);
    await assert.rejects(installBrief({ home, token, fetchText }), /unchanged/);
    assert.equal(await fs.readFile(file, 'utf8'), original);
    assert.deepEqual(await fs.readdir(home), ['.claude.json']);
  });
  await withHome(async home => {
    await assert.rejects(installBrief({ home, token: 'clr_bad', fetchText }), /Invalid Brief/);
    assert.deepEqual(await fs.readdir(home), []);
  });
});
test('network failure and concurrent config edit preserve configuration', async () => withHome(async home => {
  const file = path.join(home, '.claude.json'); const original = '{"untouched":true}';
  await fs.writeFile(file, original);
  await assert.rejects(installBrief({ home, token, fetchText: async () => { throw new Error('network unavailable'); } }), /network unavailable/);
  assert.equal(await fs.readFile(file, 'utf8'), original);
  assert.deepEqual(await fs.readdir(home), ['.claude.json']);
  await assert.rejects(installBrief({ home, token, fetchText: async relative => {
    await fs.writeFile(file, '{"changed":true}'); return fetchText(relative);
  } }), /config changed/i);
  assert.equal(await fs.readFile(file, 'utf8'), '{"changed":true}');
}));

test('six agents install independently in both scopes, preserving settings and proper transport headers', async () => {
  for (const scope of ['global', 'local']) await withHome(async root => {
    const home = path.join(root, 'home'), cwd = path.join(root, 'project');
    await fs.mkdir(home); await fs.mkdir(cwd);
    if (scope === 'local') execFileSync('git', ['init', cwd], { stdio: 'ignore', windowsHide: true });
    for (const client of clients) {
      const paths = clientPaths(client, { home, cwd, scope, env: {} });
      await fs.mkdir(path.dirname(paths.config), { recursive: true });
      await fs.writeFile(paths.config, client.toml ? '# existing comment\nmodel = "fixture"\n[mcp_servers.other]\ncommand = "other"\n' : '// keep comment\n{"theme":"fixture","mcpServers":{"other":{"command":"other"}}}\n');
    }
    const result = await installBrief({ home, cwd, scope, agents: clients.map(client => client.id), token, fetchText, env: {} });
    assert.equal(result.agents.length, 6); assert.equal(result.backups.length, 6);
    for (const client of clients) {
      const paths = clientPaths(client, { home, cwd, scope, env: {} });
      const raw = await fs.readFile(paths.config, 'utf8');
      const config = client.toml ? parseToml(raw) : parseJsonc(raw);
      const entry = (client.toml ? config.mcp_servers : config.mcpServers).brief;
      assert.equal((client.toml ? entry.http_headers : entry.headers).Authorization, `Bearer ${token}`);
      assert.equal((client.toml ? config.mcp_servers : config.mcpServers).other.command, 'other');
      assert.equal(client.toml ? config.model : config.theme, 'fixture');
      if (client.id === 'gemini') assert.equal(entry.httpUrl, briefMcpEndpoint);
      else if (client.id === 'antigravity') assert.equal(entry.serverUrl, briefMcpEndpoint);
      else assert.equal(entry.url, briefMcpEndpoint);
      if (client.id === 'copilot') assert.deepEqual(entry.tools, ['*']);
      if (!client.toml) assert.ok(raw.includes('// keep comment'));
      for (const directory of paths.skills) assert.ok((await fs.readFile(path.join(directory, 'SKILL.md'), 'utf8')).includes('name: brief'));
      if (scope === 'local') {
        execFileSync('git', ['-C', cwd, 'check-ignore', paths.config], { stdio: 'ignore', windowsHide: true });
        const backup = result.backups.find(file => file.startsWith(paths.config + '.brief-backup-'));
        execFileSync('git', ['-C', cwd, 'check-ignore', backup], { stdio: 'ignore', windowsHide: true });
      }
    }
    if (scope === 'local') assert.deepEqual(await fs.readdir(home), []);
    else assert.deepEqual(await fs.readdir(cwd), []);
  });
});
test('tracked local config rejects all writes and never falls back to global', async () => withHome(async root => {
  const home = path.join(root, 'home'), cwd = path.join(root, 'project');
  await fs.mkdir(home); await fs.mkdir(cwd); execFileSync('git', ['init', cwd], { stdio: 'ignore', windowsHide: true });
  await fs.writeFile(path.join(cwd, '.mcp.json'), '{}');
  execFileSync('git', ['-C', cwd, 'add', '.mcp.json'], { stdio: 'ignore', windowsHide: true });
  await assert.rejects(installBrief({ home, cwd, scope: 'local', agents: ['claude','codex'], token, fetchText, env: {} }), /Git-tracked/);
  assert.equal(await fs.readFile(path.join(cwd, '.mcp.json'), 'utf8'), '{}');
  assert.deepEqual(await fs.readdir(home), []);
  await assert.rejects(fs.access(path.join(cwd, '.codex')));
}));
test('invalid Codex config prevents writes for every selected agent; independent component choices work', async () => withHome(async home => {
  await fs.mkdir(path.join(home, '.codex'));
  await fs.writeFile(path.join(home, '.codex/config.toml'), 'bad = [');
  await assert.rejects(installBrief({ home, scope: 'global', agents: ['claude','codex'], token, fetchText, env: {} }), /valid TOML/);
  await assert.rejects(fs.access(path.join(home, '.claude.json')));
  const result = await installBrief({ home, agents: ['codex'], mcp: false, skill: true, token: '', fetchText, env: {} });
  assert.equal(result.connected, false);
  assert.equal(await fs.readFile(path.join(home, '.codex/config.toml'), 'utf8'), 'bad = [');
  await assert.rejects(installBrief({ home, agents: ['unknown'], token }), /supported agent/);
  await assert.rejects(installBrief({ home, agents: [], token }), /supported agent/);
  await assert.rejects(installBrief({ home, agents: ['codex'], token: '', mcp: true }), /needs a token/);
  const onlyMcp = await installBrief({ home, agents: ['cursor'], token, skill: false, env: {} });
  assert.equal(onlyMcp.files, 1);
  await assert.rejects(fs.access(path.join(home, '.cursor/skills')));
}));
test('custom global homes are honored; malformed TOML and JSONC are refused', () => {
  const codex = clients.find(client => client.id === 'codex'), copilot = clients.find(client => client.id === 'copilot');
  const context = { home: path.resolve('fixture-home'), cwd: path.resolve('fixture-project'), scope: 'global', env: { CODEX_HOME: path.resolve('custom-codex'), COPILOT_HOME: path.resolve('custom-copilot') } };
  assert.equal(clientPaths(codex, context).config, path.join(context.env.CODEX_HOME, 'config.toml'));
  assert.equal(clientPaths(copilot, context).config, path.join(context.env.COPILOT_HOME, 'mcp-config.json'));
  assert.throws(() => mergeConfig(codex, 'mcp_servers = []', token, 'test'), /table/);
  assert.throws(() => mergeConfig(clients[0], '{"mcpServers": []}', token, 'test'), /unchanged/);
});

function fakeTerminal() {
  const input = new PassThrough(), output = new PassThrough();
  input.isTTY = true; input.isRaw = false;
  input.setRawMode = value => { input.isRaw = value; };
  output.isTTY = true; output.rows = 40; output.columns = 160;
  let screen = ''; output.on('data', chunk => { screen += chunk.toString(); });
  return { input, output, text: () => screen, close() {} };
}
test('terminal selection supports six agents, select-all, global/local and skill/MCP toggles', () => {
  let state = initialSelection(true);
  assert.equal(state.scope, 'local'); assert.equal(state.agents.length, 0);
  state = changeSelection(state, 'a', true); assert.equal(state.agents.length, 6);
  state = changeSelection(state, 'a', true); assert.equal(state.agents.length, 0);
  state = changeSelection(state, 'space', true); assert.deepEqual(state.agents, ['claude']);
  state = changeSelection({ ...state, cursor: 6 }, 'space', true); assert.equal(state.scope, 'global');
  state = changeSelection({ ...state, cursor: 7 }, 'space', true); assert.equal(state.mcp, false);
  state = changeSelection({ ...state, cursor: 8 }, 'space', true); assert.equal(state.skill, false);
  assert.equal(changeSelection(initialSelection(false), 'up', false).cursor, 8);
  assert.equal(changeSelection({ ...initialSelection(false), cursor: 7 }, 'space', false).mcp, false);
});
test('TUI reviews paths before install, respects cancellation and restores terminal', async () => {
  const terminal = fakeTerminal(); let installs = 0;
  const run = startInstallerTui({ terminal, home: 'fixture-home', cwd: 'fixture-project', hasToken: true,
    preview: selection => ({ ...selection, directory: 'fixture-project', agents: [{ name: 'Codex', config: 'fixture-project/.codex/config.toml', skills: ['fixture-project/.agents/skills/brief'], commands: null }], notes: [] }),
    install: async () => { installs++; return {}; } });
  assert.ok(terminal.text().includes('Claude Code')); assert.ok(terminal.text().includes('GitHub Copilot CLI'));
  assert.ok(!terminal.text().includes(token));
  terminal.input.emit('keypress', 'a', { name: 'a' });
  terminal.input.emit('keypress', '\r', { name: 'return' });
  assert.equal(installs, 0); assert.ok(terminal.text().includes('fixture-project/.codex/config.toml'));
  terminal.input.emit('keypress', '', { name: 'escape' });
  terminal.input.emit('keypress', 'q', { name: 'q' });
  const outcome = await run;
  assert.equal(outcome.cancelled, true); assert.equal(installs, 0);
  assert.equal(terminal.input.isRaw, false);
  assert.ok(terminal.text().endsWith('\x1b[?25h\x1b[?1049l'));
});
test('TUI requires confirmation and makes exactly one selected installation', async () => {
  const terminal = fakeTerminal(); let installs = 0, chosen;
  const run = startInstallerTui({ terminal, home: 'fixture-home', cwd: 'fixture-project', hasToken: true,
    preview: selection => ({ ...selection, directory: 'fixture-project', agents: [], notes: [] }),
    install: async selection => { installs++; chosen = selection; return { files: 1 }; } });
  terminal.input.emit('keypress', 'a', { name: 'a' });
  terminal.input.emit('keypress', '\r', { name: 'return' });
  assert.equal(installs, 0);
  terminal.input.emit('keypress', '\r', { name: 'return' });
  terminal.input.emit('keypress', '\r', { name: 'return' });
  const outcome = await run;
  assert.equal(installs, 1); assert.equal(chosen.agents.length, 6); assert.equal(chosen.scope, 'local');
  assert.deepEqual(outcome.result, { files: 1 });
});
test('TUI reports failed install and remains usable without claiming success', async () => {
  const terminal = fakeTerminal(); let installs = 0;
  const run = startInstallerTui({ terminal, home: 'fixture-home', cwd: 'fixture-project', hasToken: true,
    preview: selection => ({ ...selection, directory: 'fixture-project', agents: [], notes: [] }),
    install: async () => { installs++; throw new Error('fixture config conflict'); } });
  terminal.input.emit('keypress', 'a', { name: 'a' });
  terminal.input.emit('keypress', '\r', { name: 'return' });
  terminal.input.emit('keypress', '\r', { name: 'return' });
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(terminal.text().includes('fixture config conflict'));
  terminal.input.emit('keypress', 'c', { name: 'c', ctrl: true });
  assert.equal((await run).cancelled, true); assert.equal(installs, 1);
});
test('TUI cancellation releases stdin so standalone installer exits', () => {
  const module = pathToFileURL(path.resolve('mcp/skill/tui.mjs')).href;
  const script = `import {PassThrough} from 'node:stream'; import {startInstallerTui} from ${JSON.stringify(module)};
    const input=process.stdin; input.isTTY=true; input.setRawMode=()=>{};
    const output=new PassThrough(); output.isTTY=true; output.on('data',()=>{});
    const result=await startInstallerTui({terminal:{input,output,close(){}},preview:()=>({}),install:()=>{},hasToken:false,home:'fixture',cwd:'fixture'});
    console.log(result.cancelled ? 'cancelled' : 'installed');`;
  const result = execFileSync(process.execPath, ['--input-type=module', '-e', script], { input: 'q', encoding: 'utf8', windowsHide: true, timeout: 5000 });
  assert.equal(result.trim(), 'cancelled');
});
