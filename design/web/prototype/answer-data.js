export const questions = {
  auth: [
    {
      id: 'auth',
      title: 'which auth provider?',
      meta: 'claude asks · 2h · brief · pick any',
      question:
        'which provider should sign-in support first? i can wire one now and the other later.',
      choices: [
        [
          'google first.',
          'most of your testers already sign in with google, and the provider is one block in the auth config; github can follow the same route later.',
        ],
        [
          'github first.',
          'brief is a dev tool, so github fits who uses it, and the same token can link repos to projects later on.',
        ],
        [
          'both at once.',
          'they share the callback route and the session code, so the second one is about an hour more.',
        ],
        [
          'email only for now.',
          'leave oauth until the database move, so you set up providers once, on the new server.',
        ],
      ],
    },
  ],
  multiple: [
    {
      id: 'redirect',
      title: 'fix the redirect loop',
      meta: 'claude asks · 12m · brief · pick any',
      question: 'keep the old /auth/return route as a fallback while the new one settles?',
      choices: [
        ['keep it.', 'the old route stays behind a flag for a week, then goes.'],
        ['remove it.', 'nothing links to it any more and the new route covers every case.'],
      ],
    },
    {
      id: 'crash',
      title: 'login crashes on android 14',
      meta: 'codex asks · 40m · brief · free text',
      question:
        'the crash log stops at the splash screen. what were you doing right before it crashed?',
      choices: [],
    },
  ],
};
questions.text = [questions.multiple[1]];
const key = 'brief.web.answer-drafts.v1';
let drafts = {};
try {
  drafts = JSON.parse(localStorage.getItem(key) || '{}');
} catch {
  /* Empty drafts. */
}
export const draftFor = (id) => drafts[id] || { picks: [], note: '' };
export function saveDraft(id, draft) {
  if (draft) drafts[id] = draft;
  else delete drafts[id];
  try {
    localStorage.setItem(key, JSON.stringify(drafts));
  } catch {
    /* Keep session draft. */
  }
}
