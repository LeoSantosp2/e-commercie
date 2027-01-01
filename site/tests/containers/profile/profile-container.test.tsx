import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ProfilePage, { metadata } from '@/app/perfil/page';
import { ProfileContainer } from '@/containers/profile';
import { ApiError } from '@/services/api';
import { findCustomer } from '@/services/customers';

import { buildAccessToken } from '../../helpers/access-token';
import { buildAddress, buildCustomer, uuid } from '../../helpers/factories';
import { catchRedirect } from '../../helpers/redirect';
import { cookieStore, openSession, resetSessions } from '../../helpers/session';

const router = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock('next/headers', async () => {
  const helpers = await import('../../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => router,
}));
vi.mock('@/containers/profile/actions');
vi.mock('@/services/customers');

const TOKEN = buildAccessToken({ sub: uuid(200) });
const LOAD_ERROR =
  'Não foi possível carregar seu perfil agora. Tente novamente em instantes.';

// Componente assíncrono: a função é chamada e o resultado dela, renderizado
const renderContainer = async () => render(await ProfileContainer());

beforeEach(() => {
  resetSessions();
  openSession('refresh-1', TOKEN);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('ProfilePage', () => {
  it('should be the container, with the title of the page', () => {
    expect(metadata.title).toBe('Meu perfil');
    expect(ProfilePage().type).toBe(ProfileContainer);
  });
});

describe('ProfileContainer', () => {
  it('should show the data and the addresses of the user', async () => {
    vi.mocked(findCustomer).mockResolvedValue(
      buildCustomer({ addresses: [buildAddress()] }),
    );

    await renderContainer();

    expect(findCustomer).toHaveBeenCalledExactlyOnceWith(uuid(200), TOKEN);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    const main = within(screen.getByRole('main'));
    expect(
      main.getByRole('heading', { level: 1, name: 'Meu perfil' }),
    ).toBeInTheDocument();
    expect(main.getByLabelText('Nome')).toHaveValue('Maria Silva');
    expect(
      main.getByRole('heading', { name: 'Rua das Flores, 123' }),
    ).toBeInTheDocument();
  });

  it('should explain when the user has no customer record', async () => {
    vi.mocked(findCustomer).mockResolvedValue(null);

    await renderContainer();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Meu perfil' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/^Sua conta não tem um cadastro de cliente/),
    ).toBeInTheDocument();
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Adicionar endereço' }),
    ).not.toBeInTheDocument();
  });

  it.each([403, 429, 500, 503])(
    'should offer a retry when the API fails with %i',
    async (status) => {
      vi.mocked(findCustomer).mockRejectedValue(new ApiError(status, 'Falha'));

      await renderContainer();

      expect(screen.getByText(LOAD_ERROR)).toBeInTheDocument();
      expect(screen.queryByRole('form')).not.toBeInTheDocument();
      await userEvent.click(
        screen.getByRole('button', { name: 'Tentar novamente' }),
      );
      expect(router.refresh).toHaveBeenCalledTimes(1);
    },
  );

  it('should offer a retry when the session could not be renewed', async () => {
    cookieStore.delete('access_token');

    await renderContainer();

    expect(screen.getByText(LOAD_ERROR)).toBeInTheDocument();
    expect(findCustomer).not.toHaveBeenCalled();
  });

  it('should send a visitor to the login, without calling the API', async () => {
    resetSessions();

    await expect(catchRedirect(ProfileContainer())).resolves.toMatchObject({
      url: '/login',
    });
    expect(findCustomer).not.toHaveBeenCalled();
  });

  it('should go to the login when the API refuses the session', async () => {
    vi.mocked(findCustomer).mockRejectedValue(
      new ApiError(401, 'Token inválido'),
    );

    await expect(catchRedirect(ProfileContainer())).resolves.toMatchObject({
      url: '/login',
    });
  });

  it('should not hide an unexpected error', async () => {
    vi.mocked(findCustomer).mockRejectedValue(new Error('bug'));

    await expect(ProfileContainer()).rejects.toThrow('bug');
  });
});
