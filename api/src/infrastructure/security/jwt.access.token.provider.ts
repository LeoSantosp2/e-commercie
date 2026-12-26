import jwt, { SignOptions } from 'jsonwebtoken';

import env from '@/infrastructure/config/env';

import {
  AccessTokenPayload,
  AccessTokenProvider,
} from '@/domain/providers/token.provider';

export class JwtAccessTokenProvider implements AccessTokenProvider {
  sign({ sub }: AccessTokenPayload) {
    return jwt.sign({}, env.JWT_ACCESS_SECRET, {
      subject: sub,
      expiresIn: env.JWT_ACCESS_EXPIRES_IN as NonNullable<
        SignOptions['expiresIn']
      >,
    });
  }

  verify(token: string) {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      algorithms: ['HS256'],
    });

    if (typeof payload === 'string' || typeof payload.sub !== 'string') {
      throw new Error('Payload do token inválido');
    }

    return { sub: payload.sub };
  }
}
