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
    const { sub } = jwt.verify(token, env.JWT_ACCESS_SECRET) as jwt.JwtPayload;

    return { sub: sub as string };
  }
}
