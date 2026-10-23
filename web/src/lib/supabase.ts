import { createClient } from '@supabase/supabase-js';
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
if (url && new URL(url).hostname !== 'brcwbinkffupgsebwbpl.supabase.co')
  throw new Error('This build must use the dedicated Brief database');
export const configured = !!url && !!key;
export const supabase = createClient(
  url || 'https://brcwbinkffupgsebwbpl.supabase.co',
  key || 'unconfigured-public-key',
  {
    auth: {
      storageKey: 'brief-web-auth',
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
    },
  },
);
export async function checked<T>(result: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const reply = await result;
  if (reply.error) throw new Error(reply.error.message);
  return reply.data;
}
export async function tokenRetry<T>(operation: () => PromiseLike<{ data: T; error: { message: string } | null }>) {
  const start = Date.now();
  for (;;) {
    const result = await operation();
    if (!result.error) return result.data;
    if (!/issued at|issued in the future|not yet valid/i.test(result.error.message) || Date.now() - start > 7500)
      throw new Error(result.error.message);
    await new Promise((r) => setTimeout(r, 1000));
  }
}
