import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase';
import { authReturn } from './authReturn';

WebBrowser.maybeCompleteAuthSession();
export function authRedirect(reset = false) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') return `${window.location.origin}/${reset ? 'reset' : 'auth/callback'}`;
  return reset ? 'brief://reset' : 'brief://auth/callback';
}
const consumed = new Set<string>();
export async function acceptAuthURL(url: string) {
  const parsed = new URL(url);
  const kind = authReturn(url, Platform.OS === 'web' ? window.location.origin : undefined);
  if (!kind) return false;
  const error = parsed.searchParams.get('error_description');
  if (error) throw new Error(error);
  const code = parsed.searchParams.get('code');
  if (!code || consumed.has(code)) return parsed.hostname === 'reset' || parsed.pathname === '/reset';
  consumed.add(code);
  const result = await supabase.auth.exchangeCodeForSession(code);
  if (result.error) { consumed.delete(code); throw result.error; }
  if (Platform.OS === 'web') window.history.replaceState({}, '', parsed.pathname);
  return parsed.hostname === 'reset' || parsed.pathname === '/reset';
}
export async function oauth(provider: 'google' | 'github', link = false) {
  const redirectTo = authRedirect();
  const options = { redirectTo, skipBrowserRedirect: Platform.OS !== 'web' };
  const { data, error } = link ? await supabase.auth.linkIdentity({ provider, options }) : await supabase.auth.signInWithOAuth({ provider, options });
  if (error) throw error;
  if (Platform.OS !== 'web' && data.url) {
    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type === 'success') await acceptAuthURL(result.url);
  }
}
export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [reset, setReset] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [returning, setReturning] = useState(false); const returns = useRef(0);
  useEffect(() => {
    let active = true;
    const handle = async (url: string) => {
      if (!authReturn(url, Platform.OS === 'web' ? window.location.origin : undefined)) return;
      returns.current++; if (active) setReturning(true);
      try { const recovery = await acceptAuthURL(url); if (active && recovery) setReset(true); }
      catch (err) { if (active) setError(err instanceof Error ? err.message : String(err)); }
      finally { returns.current--; if (active) setReturning(returns.current > 0); }
    };
    const listener = Linking.addEventListener('url', ({ url }) => { void handle(url); });
    const subscription = supabase.auth.onAuthStateChange((event, next) => {
      if (!active) return;
      setSession(next); setReady(true);
      if (event === 'SIGNED_IN' && next?.user.app_metadata.provider) void AsyncStorage.setItem('brief:last-provider', String(next.user.app_metadata.provider));
      if (event === 'PASSWORD_RECOVERY') setReset(true);
    }).data.subscription;
    void (async () => {
      const url = await Linking.getInitialURL().catch(() => null);
      if (url) await handle(url);
      const result = await supabase.auth.getSession();
      if (active) { setSession(result.data.session); setReady(true); if (result.error) setError(result.error.message); }
    })().catch(err => { if (active) { setError(err instanceof Error ? err.message : String(err)); setReady(true); } });
    return () => { active = false; listener.remove(); subscription.unsubscribe(); };
  }, []);
  const clearError = useCallback(() => setError(null), []);
  return { session, ready, returning, reset, setReset, error, clearError };
}
