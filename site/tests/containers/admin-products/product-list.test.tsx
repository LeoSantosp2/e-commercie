import { act, render, screen, within } from '@testing-library/react';
import { startTransition, use, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ProductListContainer } from '@/containers/admin-products/product-list';
import {
  ProductSummary,
  ProductTable,
} from '@/containers/admin-products/product-table';
import { ApiError } from '@/services/api';
import { getProductsPage, type ProductsPage } from '@/utils/products-page';
import type { SearchParams } from '@/utils/search-params';

vi.mock('@/utils/products-page');
// Assíncronos, não renderizam aqui: estão em product-table.test.tsx
vi.mock('@/containers/admin-products/product-table', () => ({
  ProductSummary: vi.fn(),
  ProductTable: vi.fn(),
}));

const PAGE: ProductsPage = { items: [], total: 0, page: 1, pageCount: 1 };
const LOADING = 'Carregando os produtos...';

const mockTable = (render: () => React.ReactNode) =>
  vi.mocked(ProductTable as () => unknown).mockImplementation(render);
/** No servidor, a função roda uma vez por requisição. */
const request = (searchParams: SearchParams = {}) =>
  ProductListContainer({ searchParams });
const getList = () => within(screen.getByRole('region', { name: 'Produtos' }));

beforeEach(() => {
  vi.mocked(getProductsPage).mockResolvedValue(PAGE);
  vi.mocked(ProductSummary as () => unknown).mockReturnValue('Resumo');
  mockTable(() => 'Tabela');
});

describe('ProductListContainer', () => {
  it('should load 8 products of the page and the search in the URL', async () => {
    render(request({ q: ' azul ', pagina: '2' }));

    expect(getProductsPage).toHaveBeenCalledExactlyOnceWith(
      { name: 'azul' },
      2,
      8,
    );
    expect(getList().getByRole('searchbox')).toHaveValue('azul');
    expect(getList().getByText('Tabela')).toBeInTheDocument();
    // Lido em voz alta quando muda
    expect(getList().getByText('Resumo')).toHaveAttribute(
      'aria-live',
      'polite',
    );
    const props = vi.mocked(ProductTable).mock.calls[0][0];
    expect(props.query).toBe('azul');
    await expect(props.result).resolves.toBe(PAGE);
  });

  // Com um nome vazio, a lista sairia sempre vazia
  it.each<SearchParams>([{}, { q: '  ' }, { q: ['a', 'b'], pagina: 'x' }])(
    'should load the first page, without a name, for %j',
    (searchParams) => {
      render(request(searchParams));

      expect(getProductsPage).toHaveBeenCalledExactlyOnceWith(
        { name: undefined },
        1,
        8,
      );
      expect(getList().getByRole('searchbox')).toHaveValue('');
    },
  );

  it('should hand over a failure of the API, and log it', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(getProductsPage).mockRejectedValue(new ApiError(503, 'Falha'));

    render(request());

    const { result } = vi.mocked(ProductTable).mock.calls[0][0];
    await expect(result).resolves.toBeNull();
    expect(log).toHaveBeenCalledExactlyOnceWith(
      'Falha ao carregar a lista de produtos: 503 Falha',
    );
  });

  // Sem isto, após um cadastro, o formulário ficaria ocupado até a lista chegar
  it('should show the loading again when the same page is refreshed', async () => {
    let refresh!: () => void;
    function Page() {
      const [list, setList] = useState(() => request());
      refresh = () => startTransition(() => setList(request()));

      return list;
    }
    render(<Page />);
    expect(screen.getByText('Tabela')).toBeInTheDocument();
    expect(screen.queryByText(LOADING)).not.toBeInTheDocument();

    const pending = new Promise<string>(() => {});
    mockTable(() => use(pending));
    await act(async () => refresh());

    expect(screen.getByRole('status')).toHaveTextContent(LOADING);
    expect(getList().getByRole('searchbox')).toBeInTheDocument();
  });
});
