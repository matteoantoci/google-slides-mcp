import { ProtocolError, ProtocolErrorCode } from '@modelcontextprotocol/server';
import { z } from 'zod';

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
  const message = parsed.success ? parsed.data : 'Unknown Google API error';
  console.error(`Google API Error (${toolName}):`, error);
  return new ProtocolError(ProtocolErrorCode.InternalError, `Google API Error in ${toolName}: ${message}`);
};
