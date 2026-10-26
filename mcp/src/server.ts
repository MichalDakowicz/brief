import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

// Optional stdio adapter. Credentials stay in the agent client's environment.
const token = process.env.BRIEF_TOKEN;
if (!token?.match(/^brf_[a-f0-9]{64}$/)) throw new Error('Set BRIEF_TOKEN to a token minted in Brief settings → agents');
const client = new Client({ name: 'brief-stdio', version: '0.1.0' });
await client.connect(new StreamableHTTPClientTransport(new URL('https://brcwbinkffupgsebwbpl.supabase.co/functions/v1/mcp'), {
  requestInit: { headers: { Authorization: `Bearer ${token}`, 'x-brief-agent': process.env.BRIEF_AGENT ?? 'agent' } },
}));
const server = new Server({ name: 'brief', version: '0.1.0' }, { capabilities: { tools: {} }, instructions: client.getInstructions() });
server.setRequestHandler(ListToolsRequestSchema, () => client.listTools());
server.setRequestHandler(CallToolRequestSchema, request => client.callTool(request.params));
await server.connect(new StdioServerTransport());
process.on('SIGINT', () => { void Promise.all([client.close(), server.close()]).finally(() => process.exit()); });
