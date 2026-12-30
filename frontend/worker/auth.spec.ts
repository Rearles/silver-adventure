import { describe, expect, it } from 'vitest';
import {
  checkGmPassword,
  checkPlayerPassword,
  hashPassword,
  issueSessionToken,
  readSessionToken,
} from './auth';

const env = { GM_PASSWORD: 'gm-password', SESSION_SECRET: 'signing-key' };

describe('passwords', () => {
  it('accepts only the right GM password', async () => {
    expect(await checkGmPassword('gm-password', env)).toBe(true);
    expect(await checkGmPassword('nope', env)).toBe(false);
    expect(await checkGmPassword('', env)).toBe(false);
    expect(await checkGmPassword('', { ...env, GM_PASSWORD: '' })).toBe(false);
  });

  it('accepts only the right player password, and stores nothing readable', async () => {
    const stored = { salt: 's', hash: await hashPassword('player-password', 's', env) };
    expect(stored.hash).not.toContain('player-password');
    expect(await checkPlayerPassword('player-password', stored, env)).toBe(true);
    expect(await checkPlayerPassword('other', stored, env)).toBe(false);
  });
});

describe('session tokens', () => {
  it('reads back who a token was issued to', async () => {
    const token = await issueSessionToken('someone', 'v1', env);
    expect(await readSessionToken(token, env)).toMatchObject({ sub: 'someone', version: 'v1' });
  });

  it('rejects changed, foreign and garbage tokens', async () => {
    const token = await issueSessionToken('someone', 'v1', env);
    const forged = btoa(JSON.stringify({ sub: 'gm', version: 'v1', exp: 9999999999 }));
    expect(await readSessionToken(`${forged}.${token.split('.')[1]}`, env)).toBeNull();
    expect(await readSessionToken(token, { ...env, SESSION_SECRET: 'other' })).toBeNull();
    for (const garbage of ['', 'x', 'x.y', '..']) expect(await readSessionToken(garbage, env)).toBeNull();
  });
});
