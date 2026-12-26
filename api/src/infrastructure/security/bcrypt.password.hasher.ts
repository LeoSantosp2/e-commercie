import bcrypt from 'bcrypt';

import { PasswordHasher } from '@/domain/providers/password.hasher';

const SALT_ROUNDS = 10;

export class BcryptPasswordHasher implements PasswordHasher {
  async hash(password: string) {
    return await bcrypt.hash(password, SALT_ROUNDS);
  }

  async compare(password: string, hash: string) {
    return await bcrypt.compare(password, hash);
  }
}
