// Terminal acceptance fixture: no real agent configuration can be changed.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { startInstallerTui } from '../mcp/skill/tui.mjs';
import { installBrief, installationPreview } from '../mcp/skill/install.mjs';

const root = await fs.mkdtemp(path.join(os.tmpdir(), 'brief-tui-preview-'));
const home = path.join(root, 'home'), cwd = path.join(root, 'project');
await fs.mkdir(home); await fs.mkdir(cwd);
const context = { home, cwd, token: 'brf_' + 'c'.repeat(64), env: {}, fetchText: relative => fs.readFile(new URL(`../mcp/skill/${relative}`, import.meta.url), 'utf8') };
try {
  const outcome = await startInstallerTui({ home, cwd, hasToken: true,
    preview: input => installationPreview({ ...input, ...context }),
    install: input => installBrief({ ...input, ...context }) });
  console.log(outcome.cancelled ? 'Cancelled without installation.' : `Installed ${outcome.result.agents.length} agents in disposable ${outcome.result.scope} scope.`);
} finally { await fs.rm(root, { recursive: true, force: true }); console.log('preview fixture removed'); }
