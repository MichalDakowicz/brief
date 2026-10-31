import { handleMessage } from './transport.ts';
import type { Gateway } from './server.ts';

const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type, accept, apikey, x-client-info, x-brief-agent, mcp-protocol-version, mcp-session-id',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-expose-headers': 'mcp-protocol-version',
};
export function createHandler(authenticate: (token: string, agent: string) => Promise<Gateway>) {
  return async (request: Request): Promise<Response> => {
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });
    const error = (code: number, message: string, status: number) => json({ jsonrpc: '2.0', id: null, error: { code, message } }, status);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return error(-32600, 'POST a JSON-RPC message; this server does not stream.', 405);
    const token = /^Bearer\s+(brf_[a-f0-9]{64})$/i.exec(request.headers.get('authorization') ?? '')?.[1];
    if (!token) return error(-32001, 'Mint a Brief agent token in settings → agents. Send Authorization: Bearer <token>.', 401);
    const agent = (request.headers.get('x-brief-agent') ?? 'agent').trim().slice(0, 40) || 'agent';
    let gateway: Gateway;
    try { gateway = await authenticate(token, agent); }
    catch (err) { return error(-32001, err instanceof Error && err.message === 'invalid or revoked agent token' ? err.message : 'Agent authentication unavailable', err instanceof Error && err.message === 'invalid or revoked agent token' ? 401 : 503); }
    let body: unknown;
    try {
      const raw = await request.text();
      if (raw.length > 128 * 1024) return error(-32600, 'Request too large', 413);
      body = JSON.parse(raw);
    } catch { return error(-32700, 'Body is not JSON', 400); }
    if (Array.isArray(body) && (!body.length || body.length > 32)) return error(-32600, 'Batch must contain 1 to 32 messages', 400);
    try {
      const messages = Array.isArray(body) ? body : [body], replies = [];
      for (const message of messages) { const reply = await handleMessage(gateway, agent, message); if (reply) replies.push(reply); }
      return replies.length ? json(Array.isArray(body) ? replies : replies[0]) : new Response(null, { status: 202, headers: cors });
    } catch { return error(-32603, 'Brief request failed; retry with the same mutation request_id.', 503); }
  };
}
