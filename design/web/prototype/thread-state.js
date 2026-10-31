import { update } from './brief-state.js';
export const thread = {
  questions: [],
  historyOpen: false,
  gone: false,
  lines: [
    { id: 'line-1', text: 'happens right after google sign-in, never with email', time: '09:12' },
    { id: 'line-2', text: 'only on the web build; android is fine', time: '09:20' },
    { id: 'line-3', text: 'the second session check is the one that bounces', time: '09:41' },
  ],
  removed: [],
  docs: [
    {
      id: 'oauth',
      kind: 'link',
      title: 'Redirect loops in OAuth callbacks',
      ref: 'https://auth0.com/blog/redirect-loops',
      site: 'auth0.com',
      description:
        'why a session check that runs twice sends the browser back to the provider, and the one-line fix.',
    },
    {
      id: 'route',
      kind: 'repo',
      title: 'src/routes/auth.ts',
      ref: 'src/routes/auth.ts',
      site: 'MichalDakowicz/brief · main',
    },
  ],
};
export const history = [
  ['09:12', 'you dumped it · to brief'],
  ['09:15', 'filed to brief · kind glitch'],
  ['09:16', 'importance high'],
  ['10:02', 'sent to claude on michu-pc', null, 'active'],
  ['10:15', 'claude asked: which provider…', null, 'waiting'],
  ['10:31', 'you answered: github first, both at once'],
  ['11:20', 'debrief back · claude', null, 'active'],
  ['11:41', 'edited · was', 'fix redirect after login'],
];
export function change(values = {}) {
  Object.assign(thread, values);
  update();
}
export const timeNow = () =>
  new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date());
