#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { google } from 'googleapis';
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { resolveGoogleCredential } from './auth/resolveCredential.js';
import { setupToolHandlers } from './serverHandlers.js';
import type { GoogleCredential } from './auth/credential.js';
import type { GoogleClients } from './utils/tool.js';

const googleClients = (credential: GoogleCredential): GoogleClients => {
  const auth = new google.auth.OAuth2(credential.clientId, credential.clientSecret);
  auth.setCredentials({
    refresh_token: credential.refreshToken,
  });
  return {
    slides: google.slides({ version: 'v1', auth }),
    drive: google.drive({ version: 'v3', auth }),
  };
};

const { version } = z
  .object({ version: z.string() })
  .parse(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')));

const buildServer = (credential: GoogleCredential): McpServer => {
  const server = new McpServer({
    name: 'google-slides-mcp',
    version,
  });
  setupToolHandlers(server, googleClients(credential));
  return server;
};

const start = async (): Promise<void> => {
  const credential = await resolveGoogleCredential();
  const handle = serveStdio(() => buildServer(credential));
  const shutdown = (): void => {
    handle
      .close()
      .then(() => process.exit(0))
      .catch(() => process.exit(1));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  console.error('Google Slides MCP server running and connected via stdio.');
};

start().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error('Failed to start Google Slides MCP server:', message);
  process.exit(1);
});
