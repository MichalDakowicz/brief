import type { ConfirmationOptions } from './confirmationState';

export function projectDropConfirmation(name: string, count: number): ConfirmationOptions {
  return { title: `drop ${name}?`, body: count === 1 ? 'its 1 brief stays; it just becomes unfiled.' : `its ${count} briefs stay; they just become unfiled.`, names: [String(count)], action: 'drop project' };
}

export function stopConfirmation(runs: { pc: string; run: string }[]): ConfirmationOptions {
  const target = runs.length === 1 ? `${runs[0]!.pc} · ${runs[0]!.run}` : String(runs.length);
  return { title: runs.length > 1 ? 'stop all agents?' : 'stop the agent?', body: runs.length > 1 ? `${runs.length} runs stop after the step they are on.` : `${target} stops after the step it’s on.`, names: [target], keep: 'keep running', action: runs.length > 1 ? 'stop all' : 'stop' };
}
