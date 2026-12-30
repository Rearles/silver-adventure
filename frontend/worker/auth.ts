import type { Env } from './env';

/** Only what these functions touch, so tests need no fake R2 or Durable Object. */
type AuthEnv = Pick<Env, 'GM_PASSWORD' | 'SESSION_SECRET'>;

const HOUR = 60 * 60;
/** Long enough for a game session. */
export const GM_SESSION_SECONDS = 12 * HOUR;
/** Players stay signed in between games. */
const PLAYER_SESSION_SECONDS = 14 * 24 * HOUR;

/** Subject of the GM's session. Player ids can never take this value. */
export const GM_SUBJECT = 'gm';

export interface SessionPayload {
  /** `gm`, or a player's id. */
  sub: string;
  /** Changes with the password, so a new password ends older sessions. */
  version: string;
  /** Unix seconds. */
  exp: number;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}

function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

async function digest(text: string, env: AuthEnv): Promise<string> {
  const key = await hmacKey(env.SESSION_SECRET);
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text));
  return base64UrlEncode(new Uint8Array(signature));
}

/** Compares without stopping at the first difference, which would leak how much matched. */
function sameDigest(a: string, b: string): boolean {
  let difference = a.length ^ b.length;
  for (let i = 0; i < a.length; i += 1) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

/**
 * What is stored in place of a player's password. It is keyed with SESSION_SECRET,
 * so a copy of the stored file alone is not enough to guess passwords from.
 */
export function hashPassword(password: string, salt: string, env: AuthEnv): Promise<string> {
  return digest(`player-password:${salt}:${password}`, env);
}

export async function checkPlayerPassword(
  candidate: string,
  stored: { salt: string; hash: string },
  env: AuthEnv,
): Promise<boolean> {
  return sameDigest(await hashPassword(candidate, stored.salt, env), stored.hash);
}

export async function checkGmPassword(candidate: string, env: AuthEnv): Promise<boolean> {
  if (candidate === '' || !env.GM_PASSWORD) return false;
  const [a, b] = await Promise.all([
    digest(`gm-password:${candidate}`, env),
    digest(`gm-password:${env.GM_PASSWORD}`, env),
  ]);
  return sameDigest(a, b);
}

export function gmVersion(env: AuthEnv): Promise<string> {
  return digest(`gm-version:${env.GM_PASSWORD}`, env);
}

/** Issues `<payload>.<signature>`, both base64url. */
export async function issueSessionToken(sub: string, version: string, env: AuthEnv): Promise<string> {
  const lifetime = sub === GM_SUBJECT ? GM_SESSION_SECONDS : PLAYER_SESSION_SECONDS;
  const payload: SessionPayload = { sub, version, exp: Math.floor(Date.now() / 1000) + lifetime };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  const signature = await crypto.subtle.sign('HMAC', await hmacKey(env.SESSION_SECRET), bytes);
  return `${base64UrlEncode(bytes)}.${base64UrlEncode(new Uint8Array(signature))}`;
}

/** The payload of a correctly signed, unexpired token, or null. */
export async function readSessionToken(token: string, env: AuthEnv): Promise<SessionPayload | null> {
  const [payloadPart, signaturePart] = token.split('.');
  if (!payloadPart || !signaturePart) return null;

  try {
    const bytes = base64UrlDecode(payloadPart);
    const signature = base64UrlDecode(signaturePart);
    if (!(await crypto.subtle.verify('HMAC', await hmacKey(env.SESSION_SECRET), signature, bytes))) return null;

    const payload = JSON.parse(new TextDecoder().decode(bytes)) as Partial<SessionPayload>;
    if (typeof payload.sub !== 'string' || typeof payload.version !== 'string') return null;
    if (typeof payload.exp !== 'number' || payload.exp <= Date.now() / 1000) return null;
    return payload as SessionPayload;
  } catch {
    return null;
  }
}
