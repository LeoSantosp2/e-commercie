import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { Header } from '@/components/header';

// Assíncrono, não renderiza aqui dentro: é testado à parte
vi.mock('@/components/header/account-button', () => ({
  AccountButton: () => <button>Conta</button>,
}));

describe('Header', () => {
  it('should offer home, theme, cart and the account button', () => {
    render(<Header />);

    expect(
      screen.getByRole('link', { name: 'PayCommercie, página inicial' }),
    ).toHaveAttribute('href', '/');
    expect(
      screen.getByRole('button', { name: /mudar para tema/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^carrinho/i })).toHaveAttribute(
      'href',
      '/carrinho',
    );
    expect(screen.getByRole('button', { name: 'Conta' })).toBeInTheDocument();
  });

  it('should show the search field of the page', () => {
    render(
      <Header>
        <input aria-label="Pesquisar" />
      </Header>,
    );

    expect(
      screen.getByRole('textbox', { name: 'Pesquisar' }),
    ).toBeInTheDocument();
  });

  it('should keep only the logo and the theme when minimal', () => {
    render(<Header isMinimal />);

    expect(screen.getAllByRole('link')).toEqual([
      screen.getByRole('link', { name: 'PayCommercie, página inicial' }),
    ]);
    expect(screen.getAllByRole('button')).toEqual([
      screen.getByRole('button', { name: /mudar para tema/i }),
    ]);
  });
});
