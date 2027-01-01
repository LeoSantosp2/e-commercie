import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import RegisterPage, { metadata } from '@/app/cadastro/page';
import { registerCustomer } from '@/containers/register/actions';

import {
  FAKE_PRODUCT_DESTINATIONS,
  PRODUCT_DESTINATION,
} from '../../helpers/destinations';
import { getToastTexts, renderWithToaster } from '../../helpers/toast';

vi.mock('@/containers/register/actions');

/** A página é assíncrona: a função é chamada e o resultado, renderizado. */
async function open(searchParams: Record<string, string | string[]> = {}) {
  renderWithToaster(
    await RegisterPage({
      params: Promise.resolve({}),
      searchParams: Promise.resolve(searchParams),
    }),
  );
}

// O login, que vem depois do cadastro, é quem abre o destino
describe('destination after the login', () => {
  it.each([
    ['/finalizar-compra', '/login?destino=/finalizar-compra'],
    [PRODUCT_DESTINATION, `/login?destino=${PRODUCT_DESTINATION}`],
    ['https://site-falso.test', '/login'],
    ['//site-falso.test', '/login'],
    ...FAKE_PRODUCT_DESTINATIONS.map((value) => [value, '/login']),
  ])(
    'should turn the destination %j into the link %s',
    async (destino, href) => {
      await open({ destino });

      expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute(
        'href',
        href,
      );
    },
  );
});

// O comportamento comum do formulário está em account-form.test.tsx
describe('sign-up page', () => {
  beforeEach(() => open());

  it('should have a title and lead to login and password recovery', () => {
    expect(metadata.title).toBe('Cadastro');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Crie sua conta' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute(
      'href',
      '/login',
    );
    expect(
      screen.getByRole('link', { name: 'Esqueci minha senha' }),
    ).toHaveAttribute('href', '/esqueci-minha-senha');
    // Cabeçalho mínimo
    expect(
      screen.queryByRole('link', { name: /carrinho/i }),
    ).not.toBeInTheDocument();
  });

  it('should help password managers to create a new password', () => {
    expect(screen.getByLabelText('Senha')).toHaveAttribute(
      'autocomplete',
      'new-password',
    );
    expect(screen.getByLabelText('Email')).toHaveAttribute(
      'autocomplete',
      'email',
    );
  });

  it('should create the account using only the keyboard', async () => {
    vi.mocked(registerCustomer).mockResolvedValue({ status: 'success' });

    await userEvent.click(screen.getByLabelText('Nome'));
    await userEvent.keyboard('Maria Silva{Tab}maria@email.com{Tab}senha1234');
    // O botão de mostrar a senha fica entre os dois campos
    await userEvent.keyboard('{Tab}{Tab}senha1234{Enter}');

    await waitFor(() =>
      expect(getToastTexts()).toEqual([
        'Conta criada. Agora é só entrar com seu email e senha.',
      ]),
    );
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    const data = vi.mocked(registerCustomer).mock.calls[0][0] as FormData;
    expect(Object.fromEntries(data)).toEqual({
      name: 'Maria Silva',
      email: 'maria@email.com',
      password: 'senha1234',
      confirmPassword: 'senha1234',
    });
  });
});
