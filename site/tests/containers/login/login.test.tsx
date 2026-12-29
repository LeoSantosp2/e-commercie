import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import LoginPage, { metadata } from '@/app/login/page';
import { loginCustomer } from '@/containers/login/actions';

vi.mock('@/containers/login/actions');

const getEmail = () => screen.getByLabelText('Email');
const getPassword = () => screen.getByLabelText('Senha');
const submit = () =>
  userEvent.click(screen.getByRole('button', { name: 'Entrar' }));

// O comportamento comum do formulário está em account-form.test.tsx
describe('login page', () => {
  beforeEach(() => {
    render(<LoginPage />);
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

  it('should confirm the login and lead to the store', async () => {
    vi.mocked(loginCustomer).mockResolvedValue({ status: 'success' });
    await userEvent.type(getEmail(), 'maria@email.com');
    await userEvent.type(getPassword(), 'senha1234{Enter}');

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Tudo certo, você entrou na sua conta.',
      ),
    );
    expect(
      screen.getByRole('link', { name: 'Ir para a loja' }),
    ).toHaveAttribute('href', '/');
    const data = vi.mocked(loginCustomer).mock.calls[0][0] as FormData;
    expect(Object.fromEntries(data)).toEqual({
      email: 'maria@email.com',
      password: 'senha1234',
    });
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
    expect(
      screen.queryByRole('link', { name: 'Ir para a loja' }),
    ).not.toBeInTheDocument();
  });
});
