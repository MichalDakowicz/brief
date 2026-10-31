import { emitKeypressEvents } from 'node:readline';
import { openSync, closeSync } from 'node:fs';
import { ReadStream, WriteStream } from 'node:tty';
import { clients } from './clients.mjs';

export function initialSelection(hasToken) {
  return { agents: [], scope: 'local', mcp: hasToken, skill: true, cursor: 0 };
}
export function changeSelection(state, key, hasToken) {
  const next = { ...state, agents: [...state.agents] };
  if (key === 'up') next.cursor = (state.cursor + 8) % 9;
  if (key === 'down' || key === 'tab') next.cursor = (state.cursor + 1) % 9;
  if (key === 'a') next.agents = state.agents.length === clients.length ? [] : clients.map(client => client.id);
  if (['space','left','right'].includes(key)) {
    if (state.cursor < 6) {
      const id = clients[state.cursor].id;
      next.agents = state.agents.includes(id) ? state.agents.filter(value => value !== id) : [...state.agents, id];
    } else if (state.cursor === 6) next.scope = state.scope === 'local' ? 'global' : 'local';
    else if (state.cursor === 7 && hasToken) next.mcp = !state.mcp;
    else if (state.cursor === 8) next.skill = !state.skill;
  }
  return next;
}
/** Shell bootstrap may own stdin (curl | sh); use the actual terminal in that case. */
function terminalStreams() {
  if (process.stdin.isTTY && process.stdout.isTTY) return { input: process.stdin, output: process.stdout, close() {} };
  const descriptors = [];
  try {
    const inputFd = openSync(process.platform === 'win32' ? 'CONIN$' : '/dev/tty', 'r'); descriptors.push(inputFd);
    const outputFd = openSync(process.platform === 'win32' ? 'CONOUT$' : '/dev/tty', 'w'); descriptors.push(outputFd);
    const input = new ReadStream(inputFd), output = new WriteStream(outputFd);
    if (!input.isTTY || !output.isTTY) throw new Error('Not a terminal');
    return { input, output, close() { input.destroy(); output.destroy(); } };
  } catch {
    for (const fd of descriptors) try { closeSync(fd); } catch { /* Already closed. */ }
    throw new Error('An interactive terminal is required. Run the command in PowerShell, Terminal or a local shell. For unattended setup, set BRIEF_INSTALL_AGENTS and BRIEF_INSTALL_SCOPE explicitly.');
  }
}
const safeText = value => String(value).replace(/[\x00-\x1f\x7f-\x9f]/g, ' ');
export async function startInstallerTui({ preview, install, hasToken, home, cwd, terminal }) {
  const io = terminal ?? terminalStreams(), { input, output } = io;
  if (!input.isTTY || !output.isTTY) { io.close?.(); throw new Error('An interactive terminal is required.'); }
  let state = initialSelection(hasToken), stage = 'select', error = '', plan, offset = 0, busy = false;
  const wasRaw = Boolean(input.isRaw), wasFlowing = input.readableFlowing === true;
  let end;
  const completion = new Promise(resolve => { end = resolve; });
  function draw() {
    const lines = ['BRIEF / INSTALLER', '', 'Choose agents and install scope. Nothing changes until confirmation.', ''];
    if (stage === 'select') {
      clients.forEach((client, index) => lines.push(`${state.cursor === index ? '>' : ' '} [${state.agents.includes(client.id) ? 'x' : ' '}] ${client.name}`));
      lines.push('', `${state.cursor === 6 ? '>' : ' '} Scope: ${state.scope === 'local' ? 'CURRENT PROJECT' : 'GLOBAL / ALL PROJECTS'}  (Space switches)`,
        `  ${safeText(state.scope === 'local' ? cwd : home)}`, '',
        `${state.cursor === 7 ? '>' : ' '} [${state.mcp ? 'x' : ' '}] MCP connection${hasToken ? '' : ' (no token supplied)'}`,
        `${state.cursor === 8 ? '>' : ' '} [${state.skill ? 'x' : ' '}] Brief skill + supported lookup commands`, '',
        'Up/Down: move   Space: toggle   A: select all/clear', 'Enter: review paths   Esc/Q/Ctrl-C: cancel');
      if (error) lines.push('', `Error: ${safeText(error)}`);
    } else {
      lines.push(`Scope: ${state.scope.toUpperCase()} / ${safeText(plan.directory)}`, '');
      for (const agent of plan.agents) {
        lines.push(agent.name);
        if (agent.config) lines.push(`  MCP: ${safeText(agent.config)}`);
        for (const directory of agent.skills) lines.push(`  Skill: ${safeText(directory)}`);
        if (agent.commands) lines.push(`  Commands: ${safeText(agent.commands)}`);
        lines.push('');
      }
      for (const note of plan.notes) lines.push(safeText(note));
    }
    const height = Math.max(8, (output.rows || 28) - 3), width = Math.max(30, output.columns || 100);
    const wrapped = lines.flatMap(line => {
      const parts = []; for (let at = 0; at < Math.max(1, line.length); at += width - 1) parts.push(line.slice(at, at + width - 1)); return parts;
    });
    offset = Math.max(0, Math.min(offset, Math.max(0, wrapped.length - height)));
    output.write('\x1b[H\x1b[2J' + wrapped.slice(offset, offset + height).join('\n'));
    if (stage === 'review') output.write(`\n\n${busy ? 'Installing... please wait.' : 'Up/Down: scroll   Enter: INSTALL   Esc: back   Q/Ctrl-C: cancel'} (${offset + 1}-${Math.min(offset + height, wrapped.length)}/${wrapped.length})`);
  }
  const selection = () => ({ agents: state.agents, scope: state.scope, mcp: state.mcp, skill: state.skill, home, cwd });
  const onKey = async (_text, key = {}) => {
    if (busy) return;
    if ((key.ctrl && key.name === 'c') || key.name === 'q' || (key.name === 'escape' && stage === 'select')) { end({ cancelled: true }); return; }
    if (stage === 'review') {
      if (key.name === 'escape') { stage = 'select'; offset = 0; draw(); return; }
      if (key.name === 'up') offset -= 3;
      if (key.name === 'down') offset += 3;
      if (key.name === 'pageup') offset -= 12;
      if (key.name === 'pagedown') offset += 12;
      if (key.name === 'return') {
        busy = true; draw();
        try { end({ cancelled: false, result: await install(selection()) }); }
        catch (failure) { busy = false; stage = 'select'; offset = 0; error = failure.message; draw(); }
        return;
      }
    } else if (key.name === 'return') {
      try { plan = preview(selection()); stage = 'review'; error = ''; offset = 0; }
      catch (failure) { error = failure.message; }
    } else {
      state = changeSelection(state, key.name, hasToken);
      // Keep keyboard focus visible on shorter terminal windows.
      if (state.cursor < 6) offset = Math.max(0, state.cursor + 5 - Math.max(8, (output.rows || 28) - 5));
      else offset = Math.max(0, 15 - Math.max(8, (output.rows || 28) - 8));
    }
    draw();
  };
  const onResize = () => draw();
  const onEnd = () => { if (!busy) end({ cancelled: true }); };
  const onError = failure => { if (!busy) end({ cancelled: true, error: failure.message }); };
  try {
    output.write('\x1b[?1049h\x1b[?25l');
    emitKeypressEvents(input); input.setRawMode(true); input.resume();
    input.on('keypress', onKey); input.once('end', onEnd); input.once('error', onError); output.on('resize', onResize);
    draw();
    return await completion;
  } finally {
    input.off('keypress', onKey); input.off('end', onEnd); input.off('error', onError); output.off('resize', onResize);
    input.setRawMode(wasRaw); if (!wasFlowing) input.pause();
    output.write('\x1b[?25h\x1b[?1049l'); io.close?.();
  }
}
