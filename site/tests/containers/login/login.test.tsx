import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import LoginPage, { metadata } from '@/app/login/page';
import { loginCustomer } from '@/containers/login/actions';

import { createDeferred } from '../../helpers/deferred';
import {
  getToasts,
  getToastTexts,
  renderWithToaster,
} from '../../helpers/toast';

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));

vi.mock('@/containers/login/actions');
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const getEmail = () => screen.getByLabelText('Email');
const getPassword = () => screen.getByLabelText('Senha');
const submit = () =>
  userEvent.click(screen.getByRole('button', { name: 'Entrar' }));

// O comportamento comum do formulário está em account-form.test.tsx
describe('login page', () => {
  beforeEach(() => {
    renderWithToaster(<LoginPage />);
  });

  it('should have a title and lead to sign-up and password recovery', () => {
    expect(metadata.title).toBe('Entrar');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Acesse sua conta' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cadastre-se' })).toHaveAttribute(
      'href',
      '/cadastro',
    );
    expect(
      screen.getByRole('link', { name: 'Esqueci minha senha' }),
    ).toHaveAttribute('href', '/esqueci-minha-senha');
  });

  it('should help password managers to fill in the saved password', () => {
    expect(getPassword()).toHaveAttribute('autocomplete', 'current-password');
  });

  it('should require the password but accept any length', async () => {
    vi.mocked(loginCustomer).mockResolvedValue({ status: 'success' });
    await userEvent.type(getEmail(), 'maria@email.com');

    await submit();
    expect(getPassword()).toHaveAccessibleDescription('Digite sua senha.');
    expect(getPassword()).toHaveFocus();
    expect(loginCustomer).not.toHaveBeenCalled();

    await userEvent.type(getPassword(), 'x');
    expect(getPassword()).toHaveAttribute('aria-invalid', 'false');
    await submit();
    expect(loginCustomer).toHaveBeenCalledTimes(1);
  });

  it('should confirm the login and open the store, leaving the form behind', async () => {
    vi.mocked(loginCustomer).mockResolvedValue({ status: 'success' });
    await userEvent.type(getEmail(), 'maria@email.com');
    await userEvent.type(getPassword(), 'senha1234{Enter}');

    await waitFor(() =>
      expect(getToastTexts()).toEqual([
        'Tudo certo, você entrou na sua conta.',
      ]),
    );
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    // Com push, o botão voltar do navegador retornaria ao formulário
    expect(router.replace).toHaveBeenCalledExactlyOnceWith('/');
    expect(router.push).not.toHaveBeenCalled();
    const data = vi.mocked(loginCustomer).mock.calls[0][0] as FormData;
    expect(Object.fromEntries(data)).toEqual({
      email: 'maria@email.com',
      password: 'senha1234',
    });
  });

  it('should open the store only after the answer, even with later edits', async () => {
    const { promise, resolve } =
      createDeferred<Awaited<ReturnType<typeof loginCustomer>>>();
    vi.mocked(loginCustomer).mockReturnValue(promise);
    await userEvent.type(getEmail(), 'maria@email.com');
    await userEvent.type(getPassword(), 'senha1234{Enter}');
    await userEvent.type(getEmail(), '.br');
    expect(router.replace).not.toHaveBeenCalled();
    expect(getToasts()).toEqual([]);

    await act(async () => resolve({ status: 'success' }));

    expect(getToastTexts()).toEqual(['Tudo certo, você entrou na sua conta.']);
    expect(router.replace).toHaveBeenCalledExactlyOnceWith('/');
  });

  it('should keep the values and mark no field for wrong credentials', async () => {
    const message = 'E-mail ou senha inválidos';
    vi.mocked(loginCustomer).mockResolvedValue({ status: 'failed', message });
    await userEvent.type(getEmail(), 'maria@email.com');
    await userEvent.type(getPassword(), 'errada');

    await submit();

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(message),
    );
    expect(getEmail()).toHaveValue('maria@email.com');
    expect(getPassword()).toHaveValue('errada');
    expect(getEmail()).toHaveAttribute('aria-invalid', 'false');
    expect(getPassword()).toHaveAttribute('aria-invalid', 'false');
    expect(getToasts()).toEqual([]);
    expect(router.replace).not.toHaveBeenCalled();
  });
});
