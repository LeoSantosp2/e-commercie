// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

import { toSessionCookies } from '@/utils/session-cookies';

const TOKENS = { accessToken: 'access-123', refreshToken: 'refresh-456' };

describe('toSessionCookies', () => {
  it('should build cookies that scripts cannot read', () => {
    const options = {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: false,
    };

    expect(toSessionCookies(TOKENS)).toEqual([
      // Um minuto a menos que o token, para renovar antes de ele expirar
      { ...options, name: 'access_token', value: 'access-123', maxAge: 840 },
      {
        ...options,
        name: 'refresh_token',
        value: 'refresh-456',
        maxAge: 604800,
      },
    ]);
  });

  it('should count the lifetime from the issue of the tokens', () => {
    const issuedAt = Date.UTC(2026, 0, 1);
    vi.spyOn(Date, 'now').mockReturnValue(issuedAt + 5 * 60_000 + 999);

    expect(
      toSessionCookies(TOKENS, issuedAt).map(({ maxAge }) => maxAge),
    ).toEqual([540, 604500]);
  });

  it('should require HTTPS in production', () => {
    vi.stubEnv('NODE_ENV', 'production');

    expect(toSessionCookies(TOKENS).map(({ secure }) => secure)).toEqual([
      true,
      true,
    ]);
  });
});
