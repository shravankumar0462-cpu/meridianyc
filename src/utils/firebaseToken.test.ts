import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { extractBearerToken, verifyFirebaseIdToken } from './firebaseToken.ts';

function generateSelfSignedTestKeypair() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  return { publicKey, privateKey };
}

function signTestJwt(
  header: Record<string, unknown>,
  payload: Record<string, unknown>,
  privateKeyPem: string
): string {
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${h}.${p}`);
  signer.end();
  const sig = signer.sign(privateKeyPem).toString('base64url');
  return `${h}.${p}.${sig}`;
}

const PROJECT_ID = 'kingly-notch-bf6jr';
const NOW = 1_800_000_000;

describe('extractBearerToken', () => {
  it('extracts a well-formed Bearer token', () => {
    const sample = 'a'.repeat(64);
    assert.equal(extractBearerToken(`Bearer ${sample}`), sample);
  });

  it('rejects missing, non-Bearer, or too-short values', () => {
    assert.equal(extractBearerToken(undefined), null);
    assert.equal(extractBearerToken('Basic abcdefghijklmnopqrstuvwxyz1234567890'), null);
    assert.equal(extractBearerToken('Bearer short'), null);
    assert.equal(extractBearerToken(''), null);
  });
});

describe('verifyFirebaseIdToken', () => {
  const { publicKey, privateKey } = generateSelfSignedTestKeypair();
  const getCerts = async () => ({ 'test-kid-1': publicKey });

  function basePayload(overrides: Record<string, unknown> = {}) {
    return {
      iss: `https://securetoken.google.com/${PROJECT_ID}`,
      aud: PROJECT_ID,
      sub: 'user_12345',
      iat: NOW - 30,
      exp: NOW + 3600,
      auth_time: NOW - 30,
      email: 'founder@example.com',
      email_verified: true,
      name: 'Ada Founder',
      firebase: { sign_in_provider: 'password' },
      ...overrides,
    };
  }

  it('accepts a valid signed RS256 Firebase ID token', async () => {
    const token = signTestJwt({ alg: 'RS256', kid: 'test-kid-1', typ: 'JWT' }, basePayload(), privateKey);
    const res = await verifyFirebaseIdToken(token, PROJECT_ID, { nowSec: NOW, getCerts });
    assert.equal(res.ok, true);
    assert.equal(res.claims?.uid, 'user_12345');
    assert.equal(res.claims?.email, 'founder@example.com');
    assert.equal(res.claims?.emailVerified, true);
    assert.equal(res.claims?.signInProvider, 'password');
  });

  it('rejects alg=none downgrade attacks', async () => {
    const h = Buffer.from(JSON.stringify({ alg: 'none', kid: 'test-kid-1' })).toString('base64url');
    const p = Buffer.from(JSON.stringify(basePayload())).toString('base64url');
    const res = await verifyFirebaseIdToken(`${h}.${p}.`, PROJECT_ID, { nowSec: NOW, getCerts });
    assert.equal(res.ok, false);
  });

  it('rejects expired tokens', async () => {
    const token = signTestJwt(
      { alg: 'RS256', kid: 'test-kid-1' },
      basePayload({ exp: NOW - 120 }),
      privateKey
    );
    const res = await verifyFirebaseIdToken(token, PROJECT_ID, { nowSec: NOW, getCerts });
    assert.equal(res.ok, false);
    assert.match(res.error ?? '', /expired/i);
  });

  it('rejects mismatched audience or issuer', async () => {
    const badAud = signTestJwt(
      { alg: 'RS256', kid: 'test-kid-1' },
      basePayload({ aud: 'other-project' }),
      privateKey
    );
    const badIss = signTestJwt(
      { alg: 'RS256', kid: 'test-kid-1' },
      basePayload({ iss: 'https://evil.example.com/kingly-notch-bf6jr' }),
      privateKey
    );
    assert.equal((await verifyFirebaseIdToken(badAud, PROJECT_ID, { nowSec: NOW, getCerts })).ok, false);
    assert.equal((await verifyFirebaseIdToken(badIss, PROJECT_ID, { nowSec: NOW, getCerts })).ok, false);
  });

  it('rejects tampered payloads even with valid structure', async () => {
    const token = signTestJwt({ alg: 'RS256', kid: 'test-kid-1' }, basePayload(), privateKey);
    const [h, , sig] = token.split('.');
    const forgedPayload = Buffer.from(JSON.stringify(basePayload({ sub: 'victim_999' }))).toString('base64url');
    const res = await verifyFirebaseIdToken(`${h}.${forgedPayload}.${sig}`, PROJECT_ID, {
      nowSec: NOW,
      getCerts,
    });
    assert.equal(res.ok, false);
  });

  it('rejects unknown signing key IDs', async () => {
    const token = signTestJwt({ alg: 'RS256', kid: 'unknown-kid' }, basePayload(), privateKey);
    const res = await verifyFirebaseIdToken(token, PROJECT_ID, { nowSec: NOW, getCerts });
    assert.equal(res.ok, false);
  });

  it('rejects empty sub claim', async () => {
    const token = signTestJwt({ alg: 'RS256', kid: 'test-kid-1' }, basePayload({ sub: '' }), privateKey);
    const res = await verifyFirebaseIdToken(token, PROJECT_ID, { nowSec: NOW, getCerts });
    assert.equal(res.ok, false);
  });

  it('preserves emailVerified=false so callers can gate protected routes', async () => {
    const token = signTestJwt(
      { alg: 'RS256', kid: 'test-kid-1' },
      basePayload({ email_verified: false }),
      privateKey
    );
    const res = await verifyFirebaseIdToken(token, PROJECT_ID, { nowSec: NOW, getCerts });
    assert.equal(res.ok, true);
    assert.equal(res.claims?.emailVerified, false);
  });
});
