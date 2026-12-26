import { createHash } from 'node:crypto';

import { CryptoRefreshTokenProvider } from '@/infrastructure/security/crypto.refresh.token.provider';

describe('CryptoRefreshTokenProvider', () => {
  const provider = new CryptoRefreshTokenProvider();

  it('should generate a random 64 bytes token in hex', () => {
    const token = provider.generate();

    expect(token).toMatch(/^[0-9a-f]{128}$/);
    expect(provider.generate()).not.toBe(token);
  });

  it('should hash the token with SHA-256', () => {
    const expected = createHash('sha256').update('token').digest('hex');

    expect(provider.hash('token')).toBe(expected);
    expect(provider.hash('token')).toMatch(/^[0-9a-f]{64}$/);
  });
});
