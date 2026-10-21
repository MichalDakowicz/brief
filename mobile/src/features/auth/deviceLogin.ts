import { supabase } from '../../lib/supabase';

export type DeviceReply = { id?: string; qr?: string; expires_at?: string; state: 'ready' | 'waiting' | 'approving' | 'approved' | 'done' | 'denied'; device_name?: string; verification_hash?: string | null };
export async function deviceLogin(body: Record<string, unknown>): Promise<DeviceReply> {
  const result = await supabase.functions.invoke('device-login', { body });
  if (result.error) {
    let message = result.error.message;
    if (result.error.context instanceof Response) { const data = await result.error.context.json().catch(() => null); message = data?.error ?? message; }
    throw new Error(message);
  }
  return result.data;
}
