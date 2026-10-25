/** Recognize this app's PKCE/recovery destinations before displaying a handoff. */
export function authReturn(value: string, webOrigin?: string): 'callback' | 'recovery' | undefined {
  try {
    const url = new URL(value);
    if (webOrigin) {
      if (url.origin !== webOrigin) return;
      if (url.pathname === '/auth/callback') return 'callback';
      if (url.pathname === '/reset') return 'recovery';
    } else if (url.protocol === 'brief:' && !url.port && !url.username) {
      if (url.password.length > 0) return;
      if (url.hostname === 'auth' && url.pathname === '/callback') return 'callback';
      if (url.hostname === 'reset' && !url.pathname) return 'recovery';
    }
  } catch { /* An unrelated/malformed link never changes auth presentation. */ }
}
