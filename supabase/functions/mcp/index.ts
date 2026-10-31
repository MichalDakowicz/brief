import { createClient } from '@supabase/supabase-js';
import { createHandler } from './handler.ts';

const url = Deno.env.get('SUPABASE_URL')!;
const dedicatedHost = Deno.env.get('BRIEF_SUPABASE_HOST') ?? 'brcwbinkffupgsebwbpl.supabase.co';
if (new URL(url).hostname !== dedicatedHost) throw new Error('Brief MCP requires the dedicated Brief database');
const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
Deno.serve(createHandler(async (token, agent) => {
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))), b => b.toString(16).padStart(2, '0')).join('');
  const execute = async (action: string, args: Record<string, unknown> = {}, requestId?: string) => {
    const { data, error } = await admin.rpc('agent_execute', { p_hash: hash, p_agent: agent, p_action: action, p_args: args, p_request_id: requestId ?? null });
    if (error) throw new Error(error.code === '28000' ? 'invalid or revoked agent token' : error.message);
    return data;
  };
  await execute('authenticate');
  return { execute, picture: async (brief, picture) => {
    const attachment = await execute('picture', { brief, picture });
    if (attachment.size_bytes > 5 * 1024 * 1024) throw new Error('picture exceeds 5 MiB MCP limit; read it in the app');
    const { data, error } = await admin.storage.from('brief-files').download(attachment.storage_path);
    if (error || !data) throw new Error('picture unavailable');
    const bytes = new Uint8Array(await data.arrayBuffer());
    if (bytes.length > 5 * 1024 * 1024) throw new Error('picture exceeds 5 MiB MCP limit');
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return { data: btoa(binary), mimeType: attachment.mime_type };
  } };
}));
