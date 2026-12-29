import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AdminLoginContainer } from '@/containers/admin-login';
import { loginEmployee } from '@/containers/admin-login/actions';

import {
  getToasts,
  getToastTexts,
  renderWithToaster,
} from '../../helpers/toast';

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));

vi.mock('@/containers/admin-login/actions');
vi.mock('next/navigation', () => ({ useRouter: () => router }));

async function signIn() {
  await userEvent.type(screen.getByLabelText('Email'), 'joao@empresa.com');
  await userEvent.type(screen.getByLabelText('Senha'), 'senha1234{Enter}');
}

// O comportamento comum do formulário está em account-form.test.tsx
describe('AdminLoginContainer', () => {
  beforeEach(() => {
    renderWithToaster(<AdminLoginContainer />);
  });

  it('should lead customers to their login, and to password recovery', () => {
    expect(
      screen.getByRole('link', { name: 'Entre por aqui' }),
    ).toHaveAttribute('href', '/login');
    expect(
      screen.getByRole('link', { name: 'Esqueci minha senha' }),
    ).toHaveAttribute('href', '/esqueci-minha-senha');
  });

  it('should confirm the login and open the products', async () => {
    vi.mocked(loginEmployee).mockResolvedValue({ status: 'success' });

    await signIn();

    await waitFor(() => expect(getToastTexts()).toEqual(['Acesso liberado.']));
    expect(router.replace).toHaveBeenCalledExactlyOnceWith('/admin/produtos');
    expect(router.push).not.toHaveBeenCalled();
    const data = vi.mocked(loginEmployee).mock.calls[0][0] as FormData;
    expect(Object.fromEntries(data)).toEqual({
      email: 'joao@empresa.com',
      password: 'senha1234',
    });
  });

  it('should stay on the form, without a toast, when it is refused', async () => {
    const message = 'Esta conta não é de funcionário.';
    vi.mocked(loginEmployee).mockResolvedValue({ status: 'failed', message });

    await signIn();

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(message),
    );
    expect(getToasts()).toEqual([]);
    expect(router.replace).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Email')).toHaveValue('joao@empresa.com');
  });
});
