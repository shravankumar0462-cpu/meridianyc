import crypto from 'node:crypto';

export interface VerifiedFirebaseToken {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
  signInProvider: string | null;
  issuedAt: number;
  expiresAt: number;
  authTime: number;
  audience: string;
  issuer: string;
}

export interface TokenVerifyResult {
  ok: boolean;
  claims?: VerifiedFirebaseToken;
  error?: string;
}

export type CertMap = Record<string, string>;

const GOOGLE_SECURETOKEN_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts: { certs: CertMap; expiresAtMs: number } | null = null;

function parseMaxAgeSeconds(cacheControl: string | null): number {
  if (!cacheControl) return 3600;
  const match = /max-age=(\d+)/i.exec(cacheControl);
  if (!match) return 3600;
  const parsed = Number(match[1]);
  if (!Number.isFinite(parsed) || parsed < 60) return 300;
  return Math.min(parsed, 86_400);
}

export async function fetchGoogleSecureTokenCerts(): Promise<CertMap> {
  const now = Date.now();
  if (cachedCerts && now < cachedCerts.expiresAtMs) {
    return cachedCerts.certs;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const resp = await fetch(GOOGLE_SECURETOKEN_CERTS_URL, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) {
      throw new Error(`Certificate fetch failed with HTTP ${resp.status}`);
    }
    const body = (await resp.json()) as unknown;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new Error('Unexpected certificate payload format.');
    }
    const certs: CertMap = {};
    for (const [k, v] of Object.entries(body as Record<string, unknown>)) {
      if (typeof k === 'string' && typeof v === 'string' && v.includes('BEGIN CERTIFICATE')) {
        certs[k] = v;
      }
    }
    if (Object.keys(certs).length === 0) {
      throw new Error('No valid signing certificates returned.');
    }
    const maxAge = parseMaxAgeSeconds(resp.headers.get('cache-control'));
    cachedCerts = { certs, expiresAtMs: now + maxAge * 1000 };
    return certs;
  } finally {
    clearTimeout(timer);
  }
}

export function extractBearerToken(authorizationHeader: unknown): string | null {
  if (typeof authorizationHeader !== 'string') return null;
  const match = /^Bearer\s+(\S+)$/.exec(authorizationHeader.trim());
  if (!match) return null;
  const token = match[1].trim();
  if (token.length < 32 || token.length > 8192) return null;
  return token;
}

function decodeBase64UrlJson<T>(segment: string): T | null {
  try {
    if (!/^[A-Za-z0-9\-_]+$/.test(segment)) return null;
    const raw = Buffer.from(segment, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed as T;
  } catch {
    return null;
  }
}

export async function verifyFirebaseIdToken(
  token: string,
  expectedProjectId: string,
  options?: {
    nowSec?: number;
    clockSkewSec?: number;
    getCerts?: () => Promise<CertMap>;
  }
): Promise<TokenVerifyResult> {
  if (!expectedProjectId || typeof expectedProjectId !== 'string') {
    return { ok: false, error: 'Server auth project ID is not configured.' };
  }
  if (!token || typeof token !== 'string') {
    return { ok: false, error: 'Missing authentication token.' };
  }
  const parts = token.split('.');
  if (parts.length !== 3) {
    return { ok: false, error: 'Malformed authentication token.' };
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson<{ alg?: unknown; kid?: unknown; typ?: unknown }>(headerB64);
  if (!header) {
    return { ok: false, error: 'Invalid token header.' };
  }
  if (header.alg !== 'RS256') {
    return { ok: false, error: 'Unsupported token signing algorithm.' };
  }
  if (typeof header.kid !== 'string' || header.kid.length === 0 || header.kid.length > 128) {
    return { ok: false, error: 'Missing token key identifier.' };
  }

  const payload = decodeBase64UrlJson<Record<string, unknown>>(payloadB64);
  if (!payload) {
    return { ok: false, error: 'Invalid token payload.' };
  }

  const nowSec = options?.nowSec ?? Math.floor(Date.now() / 1000);
  const skew = options?.clockSkewSec ?? 60;
  const expectedIssuer = `https://securetoken.google.com/${expectedProjectId}`;

  const iss = payload.iss;
  const aud = payload.aud;
  const sub = payload.sub;
  const iat = payload.iat;
  const exp = payload.exp;
  const authTime = payload.auth_time;

  if (aud !== expectedProjectId) {
    return { ok: false, error: 'Token audience does not match this project.' };
  }
  if (iss !== expectedIssuer) {
    return { ok: false, error: 'Token issuer is invalid.' };
  }
  if (typeof sub !== 'string' || sub.length === 0 || sub.length > 128) {
    return { ok: false, error: 'Token subject is invalid.' };
  }
  if (typeof exp !== 'number' || !Number.isFinite(exp) || exp <= nowSec - skew) {
    return { ok: false, error: 'Session token has expired. Please sign in again.' };
  }
  if (typeof iat !== 'number' || !Number.isFinite(iat) || iat > nowSec + skew) {
    return { ok: false, error: 'Token issued-at timestamp is invalid.' };
  }
  if (typeof authTime !== 'number' || !Number.isFinite(authTime) || authTime > nowSec + skew) {
    return { ok: false, error: 'Token authentication timestamp is invalid.' };
  }

  let certs: CertMap;
  try {
    certs = await (options?.getCerts ?? fetchGoogleSecureTokenCerts)();
  } catch {
    return { ok: false, error: 'Unable to verify session signature right now.' };
  }

  const certPem = certs[header.kid];
  if (!certPem) {
    return { ok: false, error: 'Signing certificate for token was not found.' };
  }

  let signatureValid = false;
  try {
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const signatureBuf = Buffer.from(signatureB64, 'base64url');
    signatureValid = verifier.verify(certPem, signatureBuf);
  } catch {
    signatureValid = false;
  }

  if (!signatureValid) {
    return { ok: false, error: 'Token signature verification failed.' };
  }

  const firebaseMeta =
    payload.firebase && typeof payload.firebase === 'object'
      ? (payload.firebase as Record<string, unknown>)
      : null;

  return {
    ok: true,
    claims: {
      uid: sub,
      email: typeof payload.email === 'string' ? payload.email : null,
      emailVerified: payload.email_verified === true,
      name: typeof payload.name === 'string' ? payload.name : null,
      signInProvider:
        firebaseMeta && typeof firebaseMeta.sign_in_provider === 'string'
          ? firebaseMeta.sign_in_provider
          : null,
      issuedAt: iat,
      expiresAt: exp,
      authTime,
      audience: expectedProjectId,
      issuer: expectedIssuer,
    },
  };
}
