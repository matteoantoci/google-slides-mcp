import { batchUpdatePresentation } from './tools/batchUpdatePresentation.js';
import { createPresentation } from './tools/createPresentation.js';
import { exportPresentation } from './tools/exportPresentation.js';
import { getPage } from './tools/getPage.js';
import { getPresentation } from './tools/getPresentation.js';
import { summarizePresentation } from './tools/summarizePresentation.js';
import { handleGoogleApiError } from './utils/errorHandler.js';
import type { GoogleClients, ToolModule } from './utils/tool.js';
import type { McpServer } from '@modelcontextprotocol/server';

const JSON_INDENT = 2;

const jsonText = (data: unknown): { content: { type: 'text'; text: string }[] } => ({
  content: [{ type: 'text', text: JSON.stringify(data, null, JSON_INDENT) }],
});

const invoke = async <T>(clients: GoogleClients, tool: ToolModule<T>, args: T) => {
  try {
    return jsonText(await tool.handler(clients, args));
  } catch (error: unknown) {
    throw handleGoogleApiError(error, tool.name);
  }
};

const register = <T>(server: McpServer, clients: GoogleClients, tool: ToolModule<T>): void => {
  server.registerTool(
    tool.name,
    {
      description: tool.descriptor.description,
      inputSchema: tool.schema,
    },
    async (args) => invoke(clients, tool, args)
  );
};

export const setupToolHandlers = (server: McpServer, clients: GoogleClients): void => {
  register(server, clients, createPresentation);
  register(server, clients, getPresentation);
  register(server, clients, batchUpdatePresentation);
  register(server, clients, getPage);
  register(server, clients, summarizePresentation);
  register(server, clients, exportPresentation);
};
