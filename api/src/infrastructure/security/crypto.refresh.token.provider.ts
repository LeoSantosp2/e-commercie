import { createHash, randomBytes } from 'node:crypto';

import { RefreshTokenProvider } from '@/domain/providers/token.provider';

const TOKEN_BYTES = 64;

export class CryptoRefreshTokenProvider implements RefreshTokenProvider {
  generate() {
    return randomBytes(TOKEN_BYTES).toString('hex');
  }

  hash(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }
}
