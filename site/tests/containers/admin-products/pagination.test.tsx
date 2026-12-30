import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import {
  getVisiblePages,
  Pagination,
} from '@/containers/admin-products/pagination';
import { ProductListSection } from '@/containers/admin-products/product-list-section';

import { createRouter } from '../../helpers/router';

describe('getVisiblePages', () => {
  it.each([
    [1, 1, '1'],
    [1, 2, '1 2'],
    [2, 3, '1 2 3'],
    [1, 4, '1 2 3 4'],
    [1, 5, '1 2 … 5'],
    [1, 10, '1 2 … 10'],
    [3, 10, '1 2 3 4 … 10'],
    // No lugar de uma única página, a reticência não economizaria espaço
    [4, 10, '1 2 3 4 5 … 10'],
    [5, 10, '1 … 4 5 6 … 10'],
    [6, 10, '1 … 5 6 7 … 10'],
    [7, 10, '1 … 6 7 8 9 10'],
    [8, 10, '1 … 7 8 9 10'],
    [10, 10, '1 … 9 10'],
    [4, 7, '1 2 3 4 5 6 7'],
  ])('should show, on page %i of %i, %s', (page, pageCount, expected) => {
    const pages = getVisiblePages(page, pageCount);

    expect(pages.map((number) => number ?? '…').join(' ')).toBe(expected);
  });
});

describe('Pagination', () => {
  const getLink = (name: string) => screen.getByRole('link', { name });

  function open(page: number, pageCount: number, query = '') {
    const router = createRouter();
    render(
      <ProductListSection>
        <Pagination query={query} page={page} pageCount={pageCount} />
      </ProductListSection>,
      { wrapper: router.wrapper },
    );

    return router;
  }

  it('should not appear for a single page', () => {
    open(1, 1);

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('should lead to each page, keeping the search', () => {
    open(3, 5, 'azul & cia');

    const links = screen
      .getAllByRole('link')
      .map((link) => [
        link.getAttribute('aria-label'),
        link.getAttribute('href'),
      ]);
    const base = '/admin/produtos?q=azul+%26+cia';
    expect(links).toEqual([
      ['Página anterior', `${base}&pagina=2`],
      ['Página 1', base],
      ['Página 2', `${base}&pagina=2`],
      ['Página 3', `${base}&pagina=3`],
      ['Página 4', `${base}&pagina=4`],
      ['Página 5', `${base}&pagina=5`],
      ['Próxima página', `${base}&pagina=4`],
    ]);
    expect(screen.getByRole('navigation')).toHaveAccessibleName('Páginas');
  });

  it('should show where pages were left out, without a link', () => {
    open(5, 10);

    const items = screen
      .getAllByRole('listitem')
      .map(({ textContent }) => textContent);
    // As pontas são as setas, sem texto
    expect(items).toEqual(['', '1', '…', '4', '5', '6', '…', '10', '']);
    expect(screen.getAllByRole('link')).toHaveLength(7);
  });

  it('should mark only the current page', () => {
    open(2, 3);

    const current = screen
      .getAllByRole('link')
      .filter((link) => link.hasAttribute('aria-current'));
    expect(current).toEqual([getLink('Página 2')]);
    expect(current[0]).toHaveAttribute('aria-current', 'page');
  });

  it.each([
    [1, 'Página anterior', 'Próxima página'],
    [3, 'Próxima página', 'Página anterior'],
  ])(
    'should disable, on page %i of 3, only "%s"',
    async (page, disabled, enabled) => {
      const { push } = open(page, 3);

      expect(getLink(disabled)).toHaveAttribute('aria-disabled', 'true');
      expect(getLink(disabled)).not.toHaveAttribute('href');
      expect(getLink(enabled)).not.toHaveAttribute('aria-disabled');
      expect(getLink(enabled)).toHaveAttribute('href');

      await userEvent.click(getLink(disabled));
      expect(push).not.toHaveBeenCalled();
    },
  );

  it('should keep the focus on the list when changing pages', async () => {
    const { getNavigations } = open(1, 3, 'azul');
    getLink('Próxima página').focus();

    await userEvent.keyboard('{Enter}');

    expect(getNavigations()).toEqual([
      ['/admin/produtos?q=azul&pagina=2', false],
    ]);
    expect(screen.getByRole('heading', { name: 'Produtos' })).toHaveFocus();
  });
});
