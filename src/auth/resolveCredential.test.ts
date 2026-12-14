import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { isInvalidGrant } from './refreshToken.js';
import { resolveGoogleCredential, type CredentialDeps } from './resolveCredential.js';
import type { GoogleCredential, PartialGoogleCredential } from './credential.js';

const STORED: GoogleCredential = { clientId: 'client-1', clientSecret: 'secret-1', refreshToken: 'expired' };
const FRESH: GoogleCredential = { ...STORED, refreshToken: 'fresh' };

delete process.env.GOOGLE_CLIENT_ID;
delete process.env.GOOGLE_CLIENT_SECRET;
delete process.env.GOOGLE_REFRESH_TOKEN;
mock.method(console, 'error', () => undefined);

const fakeDeps = (stored: GoogleCredential | undefined, rejected: boolean) => {
  const writes: GoogleCredential[] = [];
  const seeds: PartialGoogleCredential[] = [];
  const deps: CredentialDeps = {
    readTokenStore: async () => stored,
    writeTokenStore: async (credential) => {
      writes.push(credential);
    },
    runConsent: async (seed) => {
      seeds.push(seed);
      return FRESH;
    },
    refreshTokenRejected: async () => rejected,
  };
  return { deps, writes, seeds };
};

await test('runs consent with the stored client when Google rejects the refresh token', async () => {
  const { deps, writes, seeds } = fakeDeps(STORED, true);
  assert.deepEqual(await resolveGoogleCredential(deps), FRESH);
  assert.deepEqual(seeds, [{ clientId: 'client-1', clientSecret: 'secret-1' }]);
  assert.deepEqual(writes, [FRESH]);
});

await test('keeps an accepted credential without consent or writes', async () => {
  const { deps, writes, seeds } = fakeDeps(STORED, false);
  assert.deepEqual(await resolveGoogleCredential(deps), STORED);
  assert.deepEqual(seeds, []);
  assert.deepEqual(writes, []);
});

await test('runs consent when the store is empty', async () => {
  const { deps, writes, seeds } = fakeDeps(undefined, false);
  assert.deepEqual(await resolveGoogleCredential(deps), FRESH);
  assert.equal(seeds.length, 1);
  assert.deepEqual(writes, [FRESH]);
});

await test('recognizes the invalid_grant error that Google sends', () => {
  assert.equal(
    isInvalidGrant({
      message: 'invalid_grant',
      response: {
        status: 400,
        data: { error: 'invalid_grant', error_description: 'Token has been expired or revoked.' },
      },
    }),
    true
  );
});

await test('does not treat other token errors as invalid_grant', () => {
  assert.equal(isInvalidGrant({ response: { data: { error: 'invalid_client' } } }), false);
  assert.equal(
    isInvalidGrant(Object.assign(new Error('getaddrinfo ENOTFOUND oauth2.googleapis.com'), { code: 'ENOTFOUND' })),
    false
  );
});
