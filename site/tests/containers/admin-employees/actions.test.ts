// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { addEmployee } from '@/containers/admin-employees/actions';
import { ApiError } from '@/services/api';
import { createEmployee, findEmployee } from '@/services/employees';

import { buildAccessToken } from '../../helpers/access-token';
import { buildEmployee, uuid } from '../../helpers/factories';
import { buildFormData } from '../../helpers/form-data';
import { catchRedirect } from '../../helpers/redirect';
import { openSession, resetSessions } from '../../helpers/session';

vi.mock('next/headers', async () => {
  const helpers = await import('../../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/services/employees');

const TOKEN = buildAccessToken({ sub: uuid(500) });

const buildData = (changes: Record<string, string> = {}) =>
  buildFormData({
    name: 'Ana Lima',
    email: 'ana@empresa.com',
    password: 'senha1234',
    confirmPassword: 'senha1234',
    ...changes,
  });

/** O acesso está em admin-actions-access.test.ts: aqui, é um funcionário. */
beforeEach(() => {
  resetSessions();
  openSession('refresh-1', TOKEN);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.mocked(findEmployee).mockResolvedValue(buildEmployee());
  vi.mocked(createEmployee).mockResolvedValue();
});

describe('addEmployee', () => {
  it('should send only the name, the email and the password, with the token', async () => {
    const data = buildData({
      name: ' Ana Lima ',
      email: ' ana@empresa.com ',
      password: ' senha 123 ',
      confirmPassword: ' senha 123 ',
      role: 'admin',
    });

    await expect(addEmployee(data)).resolves.toStrictEqual({
      status: 'success',
    });
    expect(createEmployee).toHaveBeenCalledExactlyOnceWith(
      { name: 'Ana Lima', email: 'ana@empresa.com', password: ' senha 123 ' },
      TOKEN,
    );
  });

  it('should accept the shortest valid name and password', async () => {
    const data = buildData({
      name: 'Lu',
      password: '12345678',
      confirmPassword: '12345678',
    });

    await expect(addEmployee(data)).resolves.toEqual({ status: 'success' });
  });

  it.each([
    [{ name: ' A ' }, { name: 'Digite o nome do funcionário.' }],
    [
      { email: 'ana@empresa' },
      { email: 'Digite um email completo, como nome@exemplo.com.' },
    ],
    [
      { password: '1234567', confirmPassword: '1234567' },
      { password: 'Use pelo menos 8 caracteres.' },
    ],
    [
      { confirmPassword: 'senha1234 ' },
      { confirmPassword: 'Digite a mesma senha nos dois campos.' },
    ],
  ])('should not call the API with %j', async (changes, errors) => {
    await expect(addEmployee(buildData(changes))).resolves.toEqual({
      status: 'invalid',
      errors,
    });
    expect(createEmployee).not.toHaveBeenCalled();
  });

  it.each([
    { input: undefined },
    { input: 'texto' },
    { input: { name: 'Ana Lima', email: 'ana@empresa.com' } },
  ])('should not call the API when it receives $input', async ({ input }) => {
    await expect(addEmployee(input)).resolves.toEqual({
      status: 'invalid',
      errors: {
        name: expect.any(String),
        email: expect.any(String),
        password: expect.any(String),
        confirmPassword: expect.any(String),
      },
    });
    expect(createEmployee).not.toHaveBeenCalled();
  });

  it('should report a registered email on the field', async () => {
    vi.mocked(createEmployee).mockRejectedValue(
      new ApiError(409, 'E-mail já cadastrado'),
    );

    await expect(addEmployee(buildData())).resolves.toEqual({
      status: 'invalid',
      errors: { email: 'E-mail já cadastrado' },
    });
  });

  it('should mark the fields that the API rejected', async () => {
    const details = [
      { code: 'too_small', path: ['name'], message: 'Nome inválido' },
      { code: 'invalid_format', path: ['email'], message: 'Email inválido' },
    ];
    vi.mocked(createEmployee).mockRejectedValue(
      new ApiError(400, 'Erro de validação', { details }),
    );

    await expect(addEmployee(buildData())).resolves.toEqual({
      status: 'invalid',
      errors: {
        name: 'Digite o nome do funcionário.',
        email: 'Digite um email completo, como nome@exemplo.com.',
      },
    });
  });

  // A sessão terminou ou o papel mudou depois da confirmação
  it.each([401, 403])('should go to the login on %i', async (status) => {
    vi.mocked(createEmployee).mockRejectedValue(
      new ApiError(status, 'Acesso negado'),
    );

    await expect(
      catchRedirect(addEmployee(buildData())),
    ).resolves.toMatchObject({ url: '/admin/login' });
  });

  // 503 é também o status de uma API inacessível
  it.each([429, 500, 503])(
    'should report the message of the status %i',
    async (status) => {
      vi.mocked(createEmployee).mockRejectedValue(
        new ApiError(status, 'Mensagem'),
      );

      await expect(addEmployee(buildData())).resolves.toEqual({
        status: 'failed',
        message: 'Mensagem',
      });
    },
  );

  it('should log a failure of the API without the data of the employee', async () => {
    vi.mocked(createEmployee).mockRejectedValue(
      new ApiError(500, 'Erro interno'),
    );

    await addEmployee(buildData());

    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      'Falha ao cadastrar o funcionário: 500 Erro interno',
    );
  });

  // O formulário não conhece o "not-found" e o trataria como sucesso
  it('should be a failure when the route is not found', async () => {
    vi.mocked(createEmployee).mockRejectedValue(
      new ApiError(404, 'Rota não encontrada'),
    );

    await expect(addEmployee(buildData())).resolves.toEqual({
      status: 'failed',
      message:
        'Não foi possível conectar ao servidor. Tente novamente mais tarde.',
    });
  });

  it('should rethrow errors that did not come from the API', async () => {
    vi.mocked(createEmployee).mockRejectedValue(new Error('bug'));

    await expect(addEmployee(buildData())).rejects.toThrow('bug');
  });
});
