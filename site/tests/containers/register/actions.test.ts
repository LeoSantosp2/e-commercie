// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

import { registerCustomer } from '@/containers/register/actions';
import { ApiError } from '@/services/api';
import { createCustomer } from '@/services/customers';

import { buildFormData } from '../../helpers/form-data';

vi.mock('@/services/customers');

const buildData = (changes: Record<string, string> = {}) =>
  buildFormData({
    name: 'Maria Silva',
    email: 'maria@email.com',
    password: 'senha1234',
    confirmPassword: 'senha1234',
    ...changes,
  });

describe('registerCustomer', () => {
  it('should send only the name, the email and the password', async () => {
    const data = buildData({
      name: ' Maria Silva ',
      password: ' senha 123 ',
      confirmPassword: ' senha 123 ',
      cpf: '12345678909',
    });

    await expect(registerCustomer(data)).resolves.toEqual({
      status: 'success',
    });
    expect(createCustomer).toHaveBeenCalledExactlyOnceWith({
      name: 'Maria Silva',
      email: 'maria@email.com',
      password: ' senha 123 ',
    });
  });

  it.each([
    [{ name: ' M ' }, { name: 'Digite seu nome.' }],
    [
      { email: 'maria@email' },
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
    await expect(registerCustomer(buildData(changes))).resolves.toEqual({
      status: 'invalid',
      errors,
    });
    expect(createCustomer).not.toHaveBeenCalled();
  });

  it('should accept the shortest valid name and password', async () => {
    const data = buildData({
      name: 'Lu',
      password: '12345678',
      confirmPassword: '12345678',
    });

    await expect(registerCustomer(data)).resolves.toEqual({
      status: 'success',
    });
  });

  it.each([
    { input: undefined },
    { input: 'texto' },
    { input: { name: 'Maria Silva', email: 'maria@email.com' } },
  ])('should not call the API when it receives $input', async ({ input }) => {
    const result = await registerCustomer(input);

    expect(result).toEqual({
      status: 'invalid',
      errors: {
        name: expect.any(String),
        email: expect.any(String),
        password: expect.any(String),
        confirmPassword: expect.any(String),
      },
    });
    expect(createCustomer).not.toHaveBeenCalled();
  });

  it('should report a registered email on the field', async () => {
    vi.mocked(createCustomer).mockRejectedValue(
      new ApiError(409, 'E-mail já cadastrado'),
    );

    await expect(registerCustomer(buildData())).resolves.toEqual({
      status: 'invalid',
      errors: { email: 'E-mail já cadastrado' },
    });
  });

  it('should mark the fields that the API rejected', async () => {
    const details = [
      { code: 'invalid_format', path: ['email'], message: 'Email inválido' },
      { code: 'too_small', path: ['password'], message: 'Senha curta' },
    ];
    vi.mocked(createCustomer).mockRejectedValue(
      new ApiError(400, 'Erro de validação', { details }),
    );

    await expect(registerCustomer(buildData())).resolves.toEqual({
      status: 'invalid',
      errors: {
        email: 'Digite um email completo, como nome@exemplo.com.',
        password: 'Use pelo menos 8 caracteres.',
      },
    });
  });

  it.each([429, 500, 503])(
    'should report the message of the status %i',
    async (status) => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.mocked(createCustomer).mockRejectedValue(
        new ApiError(status, 'Mensagem'),
      );

      await expect(registerCustomer(buildData())).resolves.toEqual({
        status: 'failed',
        message: 'Mensagem',
      });
    },
  );

  it('should rethrow errors that did not come from the API', async () => {
    vi.mocked(createCustomer).mockRejectedValue(new Error('bug'));

    await expect(registerCustomer(buildData())).rejects.toThrow('bug');
  });
});
