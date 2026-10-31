import type { Transport } from '@modelcontextprotocol/sdk/shared/transport.js';
import { JSONRPCMessageSchema, type JSONRPCMessage } from '@modelcontextprotocol/sdk/types.js';
import { createBriefServer, type Gateway } from './server.ts';

class OneShotTransport implements Transport {
  onclose?: () => void;
  onerror?: (error: Error) => void;
  onmessage?: (message: JSONRPCMessage) => void;
  private resolve!: (reply: JSONRPCMessage | null) => void;
  readonly reply = new Promise<JSONRPCMessage | null>(resolve => { this.resolve = resolve; });
  async start() {}
  async send(message: JSONRPCMessage) { this.resolve(message); }
  async close() { this.resolve(null); this.onclose?.(); }
  deliver(message: JSONRPCMessage) { this.onmessage?.(message); }
}
export async function handleMessage(gateway: Gateway, agent: string, input: unknown): Promise<JSONRPCMessage | null> {
  const parsed = JSONRPCMessageSchema.safeParse(input);
  if (!parsed.success) return { jsonrpc: '2.0', id: null as unknown as string, error: { code: -32600, message: 'Invalid JSON-RPC message' } };
  const server = createBriefServer(gateway, agent), transport = new OneShotTransport();
  try {
    await server.connect(transport);
    transport.deliver(parsed.data);
    return 'id' in parsed.data ? await transport.reply : null;
  } finally { await server.close(); }
}
