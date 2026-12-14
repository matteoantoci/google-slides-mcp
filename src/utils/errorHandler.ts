import { ProtocolError, ProtocolErrorCode } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { isInvalidGrant } from '../auth/refreshToken.js';

const INVALID_GRANT_MESSAGE =
  'Google rejected the stored refresh token (invalid_grant). Restart the MCP server to sign in again.';

const GoogleApiErrorMessageSchema = z.union([
  z
    .object({
      response: z.object({ data: z.object({ error: z.object({ message: z.string() }) }) }),
    })
    .transform((value) => value.response.data.error.message),
  z.object({ message: z.string() }).transform((value) => value.message),
  z.string(),
]);

export const handleGoogleApiError = (error: unknown, toolName: string): ProtocolError => {
  const parsed = GoogleApiErrorMessageSchema.safeParse(error);
  const fallback = parsed.success ? parsed.data : 'Unknown Google API error';
  const message = isInvalidGrant(error) ? INVALID_GRANT_MESSAGE : fallback;
  console.error(`Google API Error (${toolName}):`, error);
  return new ProtocolError(ProtocolErrorCode.InternalError, `Google API Error in ${toolName}: ${message}`);
};
