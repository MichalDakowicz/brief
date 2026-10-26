import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { clients, clientPaths, selectionOptions, mergeConfig } from './clients.mjs';
import { startInstallerTui } from './tui.mjs';

export const skillFiles = ['SKILL.md', 'commands/brief-list.md', 'commands/brief-find.md', 'commands/brief-view.md'];
const base = 'https://debriefit.web.app/skill';
export async function readExisting(file) {
  try { return await fs.readFile(file, 'utf8'); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}
export async function atomicWrite(file, content, backup = false) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.brief-${randomUUID()}.tmp`;
  const previous = await readExisting(file);
  let saved;
  if (backup && previous !== null) {
    saved = `${file}.brief-backup-${randomUUID()}`;
    await fs.writeFile(saved, previous, { mode: 0o600, flag: 'wx' });
  }
  try {
    await fs.writeFile(temporary, content, { mode: 0o600, flag: 'wx' });
    await fs.rename(temporary, file);
    await fs.chmod(file, 0o600);
  } finally { await fs.rm(temporary, { force: true }); }
  return saved;
}
async function download(relative) {
  const response = await fetch(`${base}/${relative}`, { redirect: 'error', signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`Could not download ${relative}: HTTP ${response.status}`);
  const text = await response.text();
  if (!text.trim() || text.length > 100000 || /<!doctype html|<html[\s>]/i.test(text)) throw new Error(`Invalid skill file: ${relative}`);
  return text;
}
function options(input = {}) {
  const home = path.resolve(input.home ?? os.homedir()), cwd = path.resolve(input.cwd ?? process.cwd());
  const token = (input.token ?? process.env.BRIEF_TOKEN ?? '').trim();
  const selection = selectionOptions({ agents: input.agents ?? ['claude'], scope: input.scope ?? 'global', mcp: input.mcp ?? Boolean(token), skill: input.skill ?? true });
  if (token && !/^brf_[a-f0-9]{64}$/.test(token)) throw new Error('Invalid Brief agent token; mint a new token in settings → agents.');
  if (selection.mcp && !token) throw new Error('MCP setup needs a token. Mint one in Brief, then copy the setup command.');
  return { ...input, home, cwd, token, ...selection, env: input.env ?? process.env };
}
export function installationPreview(input) {
  const opts = options(input);
  return { scope: opts.scope, directory: opts.scope === 'local' ? opts.cwd : opts.home,
    mcp: opts.mcp, skill: opts.skill,
    agents: clients.filter(client => opts.agents.includes(client.id)).map(client => {
      const paths = clientPaths(client, opts);
      return { id: client.id, name: client.name, config: opts.mcp ? paths.config : null,
        skills: opts.skill ? paths.skills : [], commands: opts.skill ? paths.commands : null };
    }),
    notes: [
      ...(opts.scope === 'local' ? ['Installs only in the current folder. Project trust/approval may be required by your agent.', 'Local MCP configs contain the token. Git-tracked configs are refused; untracked configs and credential backups are excluded through .git/info/exclude when available.'] : []),
      ...(opts.mcp && opts.agents.includes('codex') ? ['Codex TOML formatting and comments may be normalized; exact original is backed up.'] : []),
      'Existing settings and other MCP servers are preserved.',
      ...(opts.skill ? ['Only Claude Code receives the three slash commands; every selected client receives the Brief skill.'] : ['Skills and lookup commands are not selected.']),
    ],
  };
}
function gitOutput(cwd, args) {
  return execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true }).trim();
}
function localExclusion(cwd, files) {
  let root;
  try { root = gitOutput(cwd, ['rev-parse', '--show-toplevel']); }
  catch {
    // A .git ancestor signals a repository we could not inspect; do not write secrets there blindly.
    let current = cwd;
    while (true) {
      if (existsSync(path.join(current, '.git'))) throw new Error('Cannot inspect this Git repository; fix Git access before local MCP setup.');
      const parent = path.dirname(current); if (parent === current) break; current = parent;
    }
    return null;
  }
  const patterns = [];
  for (const file of files) {
    const relative = path.relative(root, file).replaceAll('\\', '/');
    if (relative.startsWith('../') || path.isAbsolute(relative)) throw new Error('Local config escaped the project repository.');
    let tracked = false;
    try { tracked = Boolean(gitOutput(root, ['ls-files', '--', relative])); } catch { throw new Error('Cannot check tracked local MCP configuration.'); }
    if (tracked) throw new Error(`Local config is Git-tracked: ${relative}. Choose global setup or untrack this credential file first.`);
    const literal = '/' + relative.replace(/[\[\]*?!# ]/g, character => '\\' + character);
    patterns.push(literal, literal + '.brief-backup-*');
  }
  return { file: path.resolve(cwd, gitOutput(cwd, ['rev-parse', '--git-path', 'info/exclude'])), patterns };
}

/** Preflight every selected agent before writing any files. Never falls back to another scope. */
export async function installBrief(input = {}) {
  const opts = options(input), preview = installationPreview(opts), writes = new Map();
  const add = async (file, content, credential = false, original) => {
    const previous = original === undefined ? await readExisting(file) : original;
    writes.set(file, { file, content, previous, credential });
  };
  for (const client of clients.filter(client => opts.agents.includes(client.id))) {
    const paths = clientPaths(client, opts);
    if (opts.mcp) {
      const original = await readExisting(paths.config);
      await add(paths.config, mergeConfig(client, original, opts.token, os.hostname()), true, original);
    }
  }
  const exclusion = opts.scope === 'local' && opts.mcp ? localExclusion(opts.cwd, [...writes.keys()]) : null;
  if (exclusion) {
    const existing = await readExisting(exclusion.file) ?? '';
    const missing = exclusion.patterns.filter(pattern => !existing.split(/\r?\n/).includes(pattern));
    if (missing.length) await add(exclusion.file, existing + (existing.endsWith('\n') || !existing ? '' : '\n') + '# Brief private MCP configuration\n' + missing.join('\n') + '\n');
  }
  if (opts.skill) {
    const fetchText = opts.fetchText ?? download;
    const needed = opts.agents.includes('claude') ? skillFiles : ['SKILL.md'];
    const files = new Map(await Promise.all(needed.map(async relative => [relative, await fetchText(relative)])));
    for (const client of clients.filter(client => opts.agents.includes(client.id))) {
      const paths = clientPaths(client, opts);
      for (const directory of paths.skills) await add(path.join(directory, 'SKILL.md'), files.get('SKILL.md'));
      if (paths.commands) for (const relative of needed.filter(name => name.startsWith('commands/'))) await add(path.join(paths.commands, path.basename(relative)), files.get(relative));
    }
  }
  for (const write of writes.values()) if (await readExisting(write.file) !== write.previous) throw new Error(`Config changed during setup: ${write.file}; left it unchanged. Run setup again.`);
  const applied = [], backups = [];
  try {
    // Add local excludes before any credential-bearing file is created.
    const ordered = [...writes.values()].sort((a, b) => Number(a.credential) - Number(b.credential));
    for (const write of ordered) {
      if (await readExisting(write.file) !== write.previous) throw new Error(`File changed during setup: ${write.file}.`);
      const backup = await atomicWrite(write.file, write.content, write.credential);
      applied.push(write);
      if (backup) backups.push(backup);
    }
  } catch (error) {
    const conflicts = [];
    for (const write of applied.reverse()) {
      if (write.file === exclusion?.file) continue; // Keep generated credential backups excluded after rollback.
      try {
        if (await readExisting(write.file) !== write.content) { conflicts.push(write.file); continue; }
        if (write.previous === null) await fs.rm(write.file, { force: true });
        else await atomicWrite(write.file, write.previous);
      } catch { conflicts.push(write.file); }
    }
    throw new Error(`${error.message}${conflicts.length ? ' Some changed files need manual review: ' + conflicts.join(', ') : ' Installed changes rolled back.'}`);
  }
  return { connected: opts.mcp, files: applied.length, agents: preview.agents, scope: opts.scope, backups,
    notes: [...preview.notes, ...(opts.scope === 'local' && opts.mcp && !exclusion ? ['No Git repository found; keep local MCP config private and out of version control.'] : [])] };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.env.BRIEF_INSTALL_AGENTS) {
      if (!process.env.BRIEF_INSTALL_SCOPE) throw new Error('Set BRIEF_INSTALL_SCOPE=global or local for unattended setup.');
      const result = await installBrief({ agents: process.env.BRIEF_INSTALL_AGENTS.split(','), scope: process.env.BRIEF_INSTALL_SCOPE });
      console.log(JSON.stringify(result, null, 2));
    } else {
      const outcome = await startInstallerTui({ preview: installationPreview, install: installBrief, hasToken: Boolean(process.env.BRIEF_TOKEN), home: os.homedir(), cwd: process.cwd() });
      if (outcome.error) throw new Error(outcome.error);
      if (outcome.cancelled) console.log('Brief setup cancelled. No files changed.');
      else {
        console.log('Brief setup complete. Restart the selected agents.');
        console.log(JSON.stringify(outcome.result, null, 2));
      }
    }
  } catch (error) { console.error(error instanceof Error ? error.message : 'Brief setup failed'); process.exitCode = 1; }
}
