import { copyFile, mkdir, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { build } from 'rolldown';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const source = path.join(root, 'mcp', 'skill');
const target = path.join(root, 'web', 'public', 'skill');
await mkdir(path.join(target, 'commands'), { recursive: true });
for (const name of ['SKILL.md', 'install.sh', 'install.ps1']) {
  await copyFile(path.join(source, name), path.join(target, name));
}
// One standalone Node file: no npm install or runtime dependencies on the target machine.
await build({ input: path.join(source, 'install.mjs'), platform: 'node', resolve: { mainFields: ['module', 'main'] }, external: [/^node:/],
  output: { file: path.join(target, 'install.mjs'), format: 'esm', sourcemap: false } });
execFileSync(process.execPath, ['--input-type=module', '-e', `await import(${JSON.stringify(pathToFileURL(path.join(target, 'install.mjs')).href)});`], { stdio: 'pipe', windowsHide: true, timeout: 10000 });
const commands = (await readdir(path.join(source, 'commands'))).filter(name => /^brief-[a-z-]+\.md$/.test(name)).sort();
for (const name of commands) await copyFile(path.join(source, 'commands', name), path.join(target, 'commands', name));
await writeFile(path.join(target, 'commands.txt'), commands.join('\n') + '\n');
console.log(`Brief installer assets ready (${commands.length} commands)`);
