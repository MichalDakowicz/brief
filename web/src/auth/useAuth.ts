import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, configured } from '../lib/supabase';
export function useAuth() {
  const [session, setSession] = useState<Session | null>(null),
    [ready, setReady] = useState(!configured),
    [error, setError] = useState('');
  useEffect(() => {
    if (!configured) return;
    let active = true;
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (active) {
          setSession(data.session);
          setReady(true);
          if (error) setError(error.message);
        }
      })
      .catch((e) => {
        if (active) {
          setError(String(e));
          setReady(true);
        }
      });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      if (active) {
        setSession(next);
        setReady(true);
      }
      if (next && window.opener && location.pathname.startsWith('/auth/')) {
        window.opener.postMessage({ type: 'brief-auth-complete' }, location.origin);
        window.close();
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);
  return { session, ready, error };
}
