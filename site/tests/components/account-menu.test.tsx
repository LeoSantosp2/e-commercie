import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AccountMenu } from '@/components/header/account-menu';
import { logoutCustomer } from '@/components/header/actions';

import { createDeferred } from '../helpers/deferred';
import { createRouter } from '../helpers/router';

vi.mock('@/components/header/actions');

const getMenuButton = () => screen.getByRole('button', { name: 'Minha conta' });
const getProfileLink = () => screen.getByRole('link', { name: 'Perfil' });
const getLogout = () => screen.getByRole('button', { name: 'Sair' });

function expectClosed() {
  expect(getMenuButton()).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('link', { name: 'Perfil' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Sair' })).toBeNull();
}

function expectOpen() {
  expect(getMenuButton()).toHaveAttribute('aria-expanded', 'true');
  expect(getProfileLink()).toBeInTheDocument();
  expect(getLogout()).toBeInTheDocument();
}

/** Renderiza junto com outros elementos da página e abre o menu. */
async function openMenu() {
  const router = createRouter();
  render(
    <>
      <AccountMenu />
      <button>Depois</button>
      <p>Texto da página</p>
    </>,
    { wrapper: router.wrapper },
  );
  expectClosed();
  await userEvent.click(getMenuButton());
  expectOpen();

  return router;
}

describe('AccountMenu', () => {
  it('should close with a second click on the button', async () => {
    await openMenu();

    await userEvent.click(getMenuButton());

    expectClosed();
  });

  it('should point the button to the menu it opens', async () => {
    await openMenu();

    const menu = document.getElementById(
      getMenuButton().getAttribute('aria-controls') ?? '',
    );
    expect(menu).toContainElement(getProfileLink());
    expect(menu).toContainElement(getLogout());
  });

  it('should open and close with the keyboard', async () => {
    render(<AccountMenu />);

    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expectOpen();

    await userEvent.keyboard(' ');
    expectClosed();
  });

  it('should close with Escape and return the focus to the button', async () => {
    await openMenu();
    await userEvent.tab();
    expect(getProfileLink()).toHaveFocus();

    await userEvent.keyboard('{Escape}');

    expectClosed();
    expect(getMenuButton()).toHaveFocus();
  });

  it('should ignore the other keys', async () => {
    await openMenu();

    await userEvent.keyboard('a{ArrowDown}');

    expectOpen();
  });

  it('should close with a click outside, but not inside', async () => {
    await openMenu();

    await userEvent.pointer({
      keys: '[MouseLeft]',
      target: getProfileLink().parentElement!,
    });
    expectOpen();

    await userEvent.click(screen.getByText('Texto da página'));
    expectClosed();
  });

  it('should close only when the focus leaves the menu', async () => {
    await openMenu();

    await userEvent.tab();
    await userEvent.tab();
    expect(getLogout()).toHaveFocus();
    await userEvent.tab({ shift: true });
    expectOpen();

    await userEvent.tab();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Depois' })).toHaveFocus();
    expectClosed();
  });

  it('should go to the profile and close', async () => {
    const { push } = await openMenu();
    expect(getProfileLink()).toHaveAttribute('href', '/perfil');

    await userEvent.click(getProfileLink());

    expect(push).toHaveBeenCalledTimes(1);
    expect(push.mock.calls[0][0]).toBe('/perfil');
    expectClosed();
  });

  it('should keep the logout available for a retry after a failure', async () => {
    const { promise, resolve } = createDeferred<void>();
    vi.mocked(logoutCustomer)
      .mockRejectedValueOnce(new Error('offline'))
      .mockReturnValueOnce(promise);
    await openMenu();

    await userEvent.click(getLogout());
    expectOpen();
    expect(getLogout()).toBeEnabled();

    await userEvent.click(getLogout());
    expect(logoutCustomer).toHaveBeenCalledTimes(2);
    expect(getLogout()).toBeDisabled();
    await act(async () => resolve());
  });
});
