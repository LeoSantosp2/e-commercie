import { BcryptPasswordHasher } from '@/infrastructure/security/bcrypt.password.hasher';

describe('BcryptPasswordHasher', () => {
  const hasher = new BcryptPasswordHasher();

  it('should hash the password with bcrypt and 10 salt rounds', async () => {
    const hash = await hasher.hash('secret123');

    expect(hash).not.toBe('secret123');
    expect(hash).toMatch(/^\$2[aby]\$10\$/);
  });

  it('should generate a different hash each time', async () => {
    const [first, second] = await Promise.all([
      hasher.hash('secret123'),
      hasher.hash('secret123'),
    ]);

    expect(first).not.toBe(second);
  });

  it('should validate the correct password and reject a wrong one', async () => {
    const hash = await hasher.hash('secret123');

    await expect(hasher.compare('secret123', hash)).resolves.toBe(true);
    await expect(hasher.compare('wrong-password', hash)).resolves.toBe(false);
  });
});
