import { appSettingsSchema } from './appSettingsSchema';
import { agentSettingsSchema } from './agentSettingsSchema';
export type Control = {
  key: string;
  label: string;
  help?: string;
  type: 'toggle' | 'segment' | 'text' | 'time';
  options?: string[];
  value?: unknown;
  local?: boolean;
};
export const sections: {
  group: string;
  items: readonly (readonly [string, string])[];
}[] = [
  {
    group: 'you',
    items: [
      ['language', 'language'],
      ['dump', 'dump'],
      ['display', 'display'],
      ['notifications', 'notifications'],
      ['keyboard', 'keyboard'],
    ],
  },
  {
    group: 'agents',
    items: [
      ['agents', 'agents'],
      ['questions', 'questions'],
      ['replies', 'replies and debriefs'],
      ['finishing', 'finishing'],
      ['branches', 'branches and commits'],
      ['recipes', 'recipes and rules'],
      ['keys', 'keys'],
    ],
  },
  {
    group: 'your pc',
    items: [
      ['devices', 'devices and pairing'],
      ['night-shift', 'night shift'],
      ['usage', 'usage and accounts'],
    ],
  },
  { group: 'account', items: [['account', 'account']] },
];
export const schemas = { ...appSettingsSchema, ...agentSettingsSchema };
