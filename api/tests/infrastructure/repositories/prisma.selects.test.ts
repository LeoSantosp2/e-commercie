import { flattenUser } from '@/infrastructure/repositories/prisma.selects';

describe('flattenUser', () => {
  it('should move the user id, name and e-mail to the first level', () => {
    const createdAt = new Date('2026-01-01T00:00:00.000Z');

    const result = flattenUser({
      userId: 'user-id',
      user: { name: 'Maria Silva', email: 'maria@email.com' },
      cpf: '52998224725',
      createdAt,
    });

    expect(result).toEqual({
      id: 'user-id',
      name: 'Maria Silva',
      email: 'maria@email.com',
      cpf: '52998224725',
      createdAt,
    });
    expect(result).not.toHaveProperty('user');
    expect(result).not.toHaveProperty('userId');
  });
});
