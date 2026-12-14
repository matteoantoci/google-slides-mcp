import { runConsent } from './consent.js';
import {
  isCompleteCredential,
  mergeCredential,
  readEnvCredential,
  sameCredential,
  type GoogleCredential,
  type PartialGoogleCredential,
} from './credential.js';
import { refreshTokenRejected } from './refreshToken.js';
import { readTokenStore, writeTokenStore } from './tokenStore.js';

export type CredentialDeps = {
  readTokenStore: () => Promise<GoogleCredential | undefined>;
  writeTokenStore: (credential: GoogleCredential) => Promise<void>;
  runConsent: (seed: PartialGoogleCredential) => Promise<GoogleCredential>;
  refreshTokenRejected: (credential: GoogleCredential) => Promise<boolean>;
};

const defaultDeps: CredentialDeps = { readTokenStore, writeTokenStore, runConsent, refreshTokenRejected };

const consentAndStore = async (deps: CredentialDeps, seed: PartialGoogleCredential): Promise<GoogleCredential> => {
  const credential = await deps.runConsent(seed);
  await deps.writeTokenStore(credential);
  return credential;
};

const replaceRejectedToken = async (deps: CredentialDeps, rejected: GoogleCredential): Promise<GoogleCredential> => {
  console.error('Google rejected the stored refresh token (invalid_grant). Opening consent again.');
  if (readEnvCredential().refreshToken) {
    console.error('GOOGLE_REFRESH_TOKEN overrides the token store. Remove it from the host config.');
  }
  return consentAndStore(deps, { clientId: rejected.clientId, clientSecret: rejected.clientSecret });
};

export const resolveGoogleCredential = async (deps: CredentialDeps = defaultDeps): Promise<GoogleCredential> => {
  const stored = await deps.readTokenStore();
  const merged = mergeCredential(stored);
  if (!isCompleteCredential(merged)) {
    return consentAndStore(deps, merged);
  }
  if (await deps.refreshTokenRejected(merged)) {
    return replaceRejectedToken(deps, merged);
  }
  if (!stored || !sameCredential(stored, merged)) {
    await deps.writeTokenStore(merged);
  }
  return merged;
};
