import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { agentInstallCommand, briefSkillHome, briefMcpEndpoint } from '../packages/core/src/agentAccess.ts';
import { clients, clientPaths } from '../mcp/skill/clients.mjs';
import { parse as parseToml } from 'smol-toml';
import { parse as parseJsonc } from 'jsonc-parser';

const root = fileURLToPath(new URL('../', import.meta.url));
// Intentionally not a live token: installer must only write it, never transmit it.
const token = 'brf_' + 'b'.repeat(64);
for (const relative of ['install.ps1', 'install.sh', 'install.mjs', 'SKILL.md', 'commands.txt', 'commands/brief-list.md', 'commands/brief-find.md', 'commands/brief-view.md']) {
  const response = await fetch(`${briefSkillHome}/${relative}`, { cache: 'no-store' });
  assert.equal(response.status, 200, relative);
  assert.equal(await response.text(), await fs.readFile(path.join(root, 'web/dist/skill', relative), 'utf8'), `${relative} must match deployed build`);
}
for (const shell of ['powershell', 'sh']) for (const scope of ['global', 'local']) {
  const home = await fs.mkdtemp(path.join(os.tmpdir(), 'brief-hosted-install-'));
  try {
    const cwd = path.join(home, 'project'); await fs.mkdir(cwd);
    const env = { ...process.env, HOME: home, USERPROFILE: home, BRIEF_TOKEN: '', CODEX_HOME: path.join(home, '.codex'), COPILOT_HOME: path.join(home, '.copilot'),
      BRIEF_INSTALL_AGENTS: clients.map(client => client.id).join(','), BRIEF_INSTALL_SCOPE: scope };
    if (scope === 'local') assert.equal(spawnSync('git', ['init', cwd], { encoding: 'utf8', windowsHide: true }).status, 0);
    // Prove Node will target the temporary home before running either installer.
    const probe = spawnSync(process.execPath, ['-e', 'process.stdout.write(require("node:os").homedir())'], { env, encoding: 'utf8', windowsHide: true });
    assert.equal(probe.status, 0); assert.equal(path.resolve(probe.stdout), path.resolve(home));
    const configFile = clientPaths(clients[0], { home, cwd, scope, env }).config;
    const original = JSON.stringify({ theme: 'test', mcpServers: { fixture: { command: 'fixture' } } });
    await fs.writeFile(configFile, original);
    const executable = shell === 'powershell' ? 'powershell.exe' : 'C:/Program Files/Git/bin/sh.exe';
    const run = command => {
      const args = shell === 'powershell' ? ['-NoProfile', '-NonInteractive', '-Command', command] : ['-c', command];
      const result = spawnSync(executable, args, { cwd, env, encoding: 'utf8', windowsHide: true, timeout: 120000 });
      assert.equal(result.status, 0, result.stderr || result.stdout || result.error?.message);
      assert.ok(!result.stdout.includes(token) && !result.stderr.includes(token), 'token must not be logged');
    };
    run(agentInstallCommand(shell, token));
    const registered = JSON.parse(await fs.readFile(configFile, 'utf8'));
    assert.equal(registered.theme, 'test');
    assert.deepEqual(registered.mcpServers.fixture, { command: 'fixture' });
    assert.equal(registered.mcpServers.brief.url, briefMcpEndpoint);
    assert.equal(registered.mcpServers.brief.headers.Authorization, `Bearer ${token}`);
    const backup = (await fs.readdir(path.dirname(configFile))).find(name => name.startsWith(path.basename(configFile) + '.brief-backup-'));
    assert.equal(await fs.readFile(path.join(path.dirname(configFile), backup), 'utf8'), original);
    for (const client of clients) {
      const paths = clientPaths(client, { home, cwd, scope, env });
      const raw = await fs.readFile(paths.config, 'utf8');
      const config = client.toml ? parseToml(raw) : parseJsonc(raw);
      const entry = (client.toml ? config.mcp_servers : config.mcpServers).brief;
      assert.equal((client.toml ? entry.http_headers : entry.headers).Authorization, `Bearer ${token}`);
      for (const directory of paths.skills) assert.ok((await fs.readFile(path.join(directory, 'SKILL.md'), 'utf8')).includes('name: brief'));
      if (paths.commands) assert.equal((await fs.readdir(paths.commands)).length, 3);
    }
    const beforeRefresh = await fs.readFile(configFile, 'utf8');
    run(agentInstallCommand(shell));
    assert.equal(await fs.readFile(configFile, 'utf8'), beforeRefresh);
    console.log(`PASS: hosted ${shell} ${scope} setup for six agents and skill refresh; unrelated config and backup preserved`);
  } finally { await fs.rm(home, { recursive: true, force: true }); }
}
console.log('verification homes removed');
