import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  ProductSummary,
  ProductTable,
} from '@/containers/admin-products/product-table';
import { ApiError } from '@/services/api';
import { listCategories } from '@/services/categories';
import type { Product, Stock } from '@/types/product';
import type { ProductsPage } from '@/utils/products-page';

import {
  buildCategory,
  buildImage,
  buildProduct,
  buildProducts,
  uuid,
} from '../../helpers/factories';
import { getDecorativePaths } from '../../helpers/image';

const router = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }));

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => router,
}));
vi.mock('@/services/categories');

const LIST_ERROR =
  'Não foi possível carregar os produtos agora. Tente novamente em instantes.';

function buildPage(
  products: Product[],
  changes: Partial<ProductsPage> = {},
): ProductsPage {
  return {
    items: products.map((product) => ({ product })),
    total: products.length,
    page: 1,
    pageCount: 1,
    ...changes,
  };
}

// Componentes assíncronos: a função é chamada e o resultado dela, renderizado
const renderTable = async (page: ProductsPage | null, query = '') =>
  render(await ProductTable({ result: Promise.resolve(page), query }));

/** Categoria, preço, estoque e ações do produto. */
const getCells = (name: string) =>
  within(
    screen.getByRole('row', { name: (text) => text.startsWith(name) }),
  ).getAllByRole('cell');

beforeEach(() => {
  vi.mocked(listCategories).mockResolvedValue([
    buildCategory({ id: uuid(901), name: 'Calças' }),
    buildCategory({ id: uuid(902), name: 'Camisetas' }),
  ]);
});

describe('ProductTable', () => {
  it('should show each product in the order received', async () => {
    const { container } = await renderTable(
      buildPage([], {
        items: [
          {
            product: buildProduct({
              id: uuid(1),
              name: 'Camiseta azul',
              price: 125990,
              categoryId: uuid(902),
            }),
            image: buildImage({ storageKey: 'azul.webp' }),
          },
          {
            product: buildProduct({
              id: uuid(2),
              name: 'Calça jeans',
              categoryId: uuid(901),
            }),
          },
        ],
        total: 2,
      }),
    );

    const headers = screen.getAllByRole('columnheader');
    expect(headers.map(({ textContent }) => textContent)).toEqual([
      'Produto',
      'Categoria',
      'Preço',
      'Estoque',
      'Ações',
    ]);
    const names = screen.getAllByRole('rowheader');
    expect(names.map(({ textContent }) => textContent)).toEqual([
      'Camiseta azul',
      'Calça jeans',
    ]);
    expect(getCells('Camiseta azul')[0]).toHaveTextContent('Camisetas');
    expect(getCells('Camiseta azul')[1]).toHaveTextContent('R$ 1.259,90');
    expect(getCells('Calça jeans')[0]).toHaveTextContent('Calças');
    expect(getCells('Calça jeans')[1]).toHaveTextContent('R$ 59,90');
    // O produto sem foto não pede nenhuma
    expect(getDecorativePaths(container)).toEqual(['/uploads/azul.webp']);
    // Uma miniatura não baixa a foto grande
    expect(screen.getByRole('presentation')).toHaveAttribute('sizes', '48px');
  });

  it('should offer to edit and delete each product, by its name', async () => {
    await renderTable(buildPage(buildProducts(2)));

    const getNames = (name: string) =>
      within(getCells(name)[3])
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label'));
    expect(getNames('Peça 1')).toEqual(['Editar Peça 1', 'Excluir Peça 1']);
    expect(getNames('Peça 2')).toEqual(['Editar Peça 2', 'Excluir Peça 2']);
  });

  it.each<[string, Stock[], string, string]>([
    ['no size', [], 'Esgotado', 'P 0, M 0, G 0, GG 0'],
    [
      'only an empty size',
      [{ size: 'P', quantity: 0 }],
      'Esgotado',
      'P 0, M 0, G 0, GG 0',
    ],
    [
      '5 pieces',
      [
        { size: 'P', quantity: 2 },
        { size: 'GG', quantity: 3 },
      ],
      '5',
      'P 2, M 0, G 0, GG 3',
    ],
    [
      '6 pieces, out of order',
      [
        { size: 'GG', quantity: 3 },
        { size: 'G', quantity: 1 },
        { size: 'M', quantity: 2 },
      ],
      '6',
      'P 0, M 2, G 1, GG 3',
    ],
  ])('should add up the stock with %s', async (_, stocks, total, sizes) => {
    await renderTable(buildPage([buildProduct({ stocks })]));

    const stock = within(getCells('Camiseta básica')[2]);
    expect(stock.getByText(total)).toBeInTheDocument();
    expect(stock.getByText(sizes)).toBeInTheDocument();
  });

  it('should say when the category of a product is unknown', async () => {
    await renderTable(buildPage([buildProduct({ categoryId: uuid(999) })]));

    expect(getCells('Camiseta básica')[0]).toHaveTextContent('Indisponível');
  });

  it('should still list the products when the categories fail', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(listCategories).mockRejectedValue(new ApiError(503, 'Falha'));

    await renderTable(buildPage([buildProduct({ categoryId: uuid(901) })]));

    expect(getCells('Camiseta básica')[0]).toHaveTextContent('Indisponível');
    expect(getCells('Camiseta básica')[1]).toHaveTextContent('R$ 59,90');
  });

  it.each([
    [1, { total: 1 }, '1 a 1 de 1 produto'],
    [2, { total: 2 }, '1 a 2 de 2 produtos'],
    [8, { total: 20, page: 2, pageCount: 3 }, '9 a 16 de 20 produtos'],
    [4, { total: 20, page: 3, pageCount: 3 }, '17 a 20 de 20 produtos'],
    [1, { total: 9, page: 2, pageCount: 2 }, '9 a 9 de 9 produtos'],
  ])('should tell the range with %i of %j', async (count, page, text) => {
    await renderTable(buildPage(buildProducts(count), page));

    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('should paginate the search on the screen', async () => {
    await renderTable(
      buildPage(buildProducts(8), { total: 20, page: 2, pageCount: 3 }),
      'peça',
    );

    expect(screen.getByRole('link', { name: 'Página 2' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      screen.getByRole('link', { name: 'Próxima página' }),
    ).toHaveAttribute('href', '/admin/produtos?q=pe%C3%A7a&pagina=3');
  });

  // Em telas estreitas, é assim que se rola a tabela pelo teclado
  it('should let the keyboard reach the table', async () => {
    await renderTable(buildPage(buildProducts(1)));

    await userEvent.tab();

    const region = screen.getByRole('region', { name: 'Tabela de produtos' });
    expect(region).toHaveFocus();
    expect(within(region).getByRole('table')).toBeInTheDocument();
  });

  it.each([
    ['', 'Ainda não há produtos cadastrados.'],
    ['vestido', 'Nenhum produto com esse nome. Tente outra palavra.'],
  ])('should explain an empty list for "%s"', async (query, text) => {
    await renderTable(buildPage([]), query);

    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('should allow a retry that keeps the form when the list fails', async () => {
    await renderTable(null, 'azul');

    expect(screen.getByText(LIST_ERROR)).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Tentar novamente' }),
    );
    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(router.refresh).not.toHaveBeenCalled();
  });
});

describe('ProductSummary', () => {
  it.each([
    [{ total: 0 }, 'Nenhum produto encontrado'],
    [{ total: 1 }, '1 produto encontrado'],
    [{ total: 8 }, '8 produtos encontrados'],
    [
      { total: 20, page: 2, pageCount: 3 },
      '20 produtos encontrados, página 2 de 3',
    ],
  ])('should announce %j as "%s"', async (changes, text) => {
    await expect(
      ProductSummary({ result: Promise.resolve(buildPage([], changes)) }),
    ).resolves.toBe(text);
  });

  it('should announce a failure', async () => {
    await expect(
      ProductSummary({ result: Promise.resolve(null) }),
    ).resolves.toBe(LIST_ERROR);
  });
});
