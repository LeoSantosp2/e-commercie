import jwt from 'jsonwebtoken';

import env from '@/infrastructure/config/env';
import { JwtAccessTokenProvider } from '@/infrastructure/security/jwt.access.token.provider';

describe('JwtAccessTokenProvider', () => {
  const provider = new JwtAccessTokenProvider();

  it('should sign a HS256 token with the subject and expiration', () => {
    const token = provider.sign({ sub: 'user-id' });

    const decoded = jwt.decode(token, { complete: true });

    expect(decoded?.header.alg).toBe('HS256');
    expect(decoded?.payload).toEqual(
      expect.objectContaining({ sub: 'user-id' }),
    );

    const { iat, exp } = decoded?.payload as jwt.JwtPayload;

    expect(exp! - iat!).toBe(15 * 60);
  });

  it('should verify a token it signed', () => {
    const token = provider.sign({ sub: 'user-id' });

    expect(provider.verify(token)).toEqual({ sub: 'user-id' });
  });

  it('should reject a token signed with another secret', () => {
    const token = jwt.sign({}, 'y'.repeat(64), { subject: 'user-id' });

    expect(() => provider.verify(token)).toThrow(jwt.JsonWebTokenError);
  });

  it('should reject an expired token', () => {
    const token = jwt.sign({}, env.JWT_ACCESS_SECRET, {
      subject: 'user-id',
      expiresIn: -10,
    });

    expect(() => provider.verify(token)).toThrow(jwt.TokenExpiredError);
  });

  it('should reject a token signed with another algorithm', () => {
    const token = jwt.sign({}, env.JWT_ACCESS_SECRET, {
      subject: 'user-id',
      algorithm: 'HS512',
    });

    expect(() => provider.verify(token)).toThrow('invalid algorithm');
  });

  it('should reject a token without subject', () => {
    const token = jwt.sign({ role: 'admin' }, env.JWT_ACCESS_SECRET);

    expect(() => provider.verify(token)).toThrow('Payload do token inválido');
  });

  it('should reject a token whose payload is a string', () => {
    const token = jwt.sign('just-a-string', env.JWT_ACCESS_SECRET);

    expect(() => provider.verify(token)).toThrow('Payload do token inválido');
  });
});
