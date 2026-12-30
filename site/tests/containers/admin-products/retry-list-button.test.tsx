import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ProductListErrorContainer } from '@/containers/admin-products/product-list-error';
import { ProductListSection } from '@/containers/admin-products/product-list-section';
import { RetryListButton } from '@/containers/admin-products/retry-list-button';

const router = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => router }));

const getTitle = () => screen.getByRole('heading', { name: 'Produtos' });
const retry = () =>
  userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));

beforeEach(() => {
  history.replaceState(null, '', '/admin/produtos?q=azul+claro&pagina=2');
});

describe('RetryListButton', () => {
  it('should fetch only the page again, on the same address', async () => {
    render(
      <ProductListSection>
        <RetryListButton />
      </ProductListSection>,
    );

    await retry();

    expect(router.replace).toHaveBeenCalledExactlyOnceWith(
      '/admin/produtos?q=azul+claro&pagina=2',
      { scroll: false },
    );
    // Buscaria também o layout, e o que foi digitado poderia se perder
    expect(router.refresh).not.toHaveBeenCalled();
    expect(getTitle()).toHaveFocus();
  });

  describe('on the error page', () => {
    const reset = vi.fn();

    /** O formulário fica no layout. A página inteira é trocada após o erro. */
    function Screen({ hasFailed }: { hasFailed: boolean }) {
      return (
        <>
          <input aria-label="Nome" />
          {hasFailed ? (
            <ProductListErrorContainer key="error" reset={reset} />
          ) : (
            <ProductListSection key="list">Tabela</ProductListSection>
          )}
        </>
      );
    }

    function open() {
      const { rerender } = render(<Screen hasFailed />);

      return { recover: () => rerender(<Screen hasFailed={false} />) };
    }

    it('should ask for new data and leave the error', async () => {
      open();

      await retry();

      expect(router.replace).toHaveBeenCalledTimes(1);
      expect(reset).toHaveBeenCalledTimes(1);
      expect(router.refresh).not.toHaveBeenCalled();
    });

    it('should move the focus to the title that replaces the old one', async () => {
      const { recover } = open();
      await retry();
      const oldTitle = getTitle();
      expect(oldTitle).toHaveFocus();

      recover();

      expect(oldTitle).not.toBeInTheDocument();
      await waitFor(() => expect(getTitle()).toHaveFocus());
    });

    it('should not take the focus from a field used in the meantime', async () => {
      const { recover } = open();
      await retry();
      await userEvent.click(screen.getByLabelText('Nome'));

      recover();

      expect(screen.getByText('Tabela')).toBeInTheDocument();
      expect(screen.getByLabelText('Nome')).toHaveFocus();
    });

    it('should not move the focus when the button was not used', () => {
      const { recover } = open();

      recover();

      expect(document.body).toHaveFocus();
    });
  });
});
