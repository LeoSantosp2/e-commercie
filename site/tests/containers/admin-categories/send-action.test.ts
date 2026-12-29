import { redirect } from 'next/navigation';
import { describe, expect, it } from 'vitest';

import { sendAction } from '@/containers/admin-categories/send-action';

import { catchRedirect } from '../../helpers/redirect';

describe('sendAction', () => {
  it('should resolve to the result of the action', async () => {
    const result = { status: 'success' };

    await expect(sendAction(Promise.resolve(result))).resolves.toBe(result);
  });

  it('should turn a site without an answer into a message', async () => {
    await expect(
      sendAction(Promise.reject(new TypeError('Failed to fetch'))),
    ).resolves.toEqual({
      status: 'failed',
      message:
        'Não foi possível conectar ao servidor. Tente novamente mais tarde.',
    });
  });

  // Virar uma mensagem impediria a ida para o login
  it('should let a redirect through', async () => {
    const action = async () => redirect('/admin/login');

    await expect(catchRedirect(sendAction(action()))).resolves.toMatchObject({
      url: '/admin/login',
    });
  });
});
