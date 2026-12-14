import { google } from 'googleapis';
import { z } from 'zod';
import type { GoogleCredential } from './credential.js';

const InvalidGrantSchema = z.object({
  response: z.object({ data: z.object({ error: z.literal('invalid_grant') }) }),
});

export const isInvalidGrant = (error: unknown): boolean => InvalidGrantSchema.safeParse(error).success;

export const refreshTokenRejected = async (credential: GoogleCredential): Promise<boolean> => {
  const oauth = new google.auth.OAuth2(credential.clientId, credential.clientSecret);
  oauth.setCredentials({ refresh_token: credential.refreshToken });
  try {
    await oauth.getAccessToken();
    return false;
  } catch (error: unknown) {
    return isInvalidGrant(error);
  }
};
