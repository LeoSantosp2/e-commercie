import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CategoryContainer } from '@/containers/category';
import { CategoryLayout } from '@/containers/category/category-layout';
import { FilterTag } from '@/containers/category/filter-tag';
import type { Filters } from '@/containers/category/filters';
import { getProducts } from '@/containers/category/get-products';
import { Pagination } from '@/containers/category/pagination';
import { ProductCount, Products } from '@/containers/category/products';
import { SearchForm } from '@/containers/category/search-form';
import { SortSelect } from '@/containers/category/sort-select';
import { ApiError } from '@/services/api';
import { listCategories } from '@/services/categories';
import type { ProductsPage } from '@/utils/products-page';

import { buildCategory, buildProducts, uuid } from '../../helpers/factories';

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));

vi.mock('next/navigation', async (importOriginal) => ({
  // O notFound original já lança o erro, como em produção
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => router,
}));
vi.mock('@/services/categories');
vi.mock('@/containers/category/get-products');
// Assíncronos, não renderizam aqui dentro da página: são testados à parte
vi.mock('@/containers/category/products', async (importOriginal) => {
  const original =
    await importOriginal<typeof import('@/containers/category/products')>();

  return {
    ProductCount: vi.fn(original.ProductCount),
    Products: vi.fn(original.Products),
  };
});

const EMPTY: Filters = { query: '', size: '', price: '', sort: '', page: 1 };

function buildPage(count: number, changes: Partial<ProductsPage> = {}) {
  return Promise.resolve({
    items: buildProducts(count).map((product) => ({ product })),
    total: count,
    page: 1,
    pageCount: 1,
    ...changes,
  });
}

describe('FilterTag', () => {
  const renderTag = (changes: Partial<Filters> = {}) =>
    render(<FilterTag categoryId="abc" filters={{ ...EMPTY, ...changes }} />);

  it('should list the sizes and price ranges, with none active', () => {
    renderTag();

    const getNames = (name: string) =>
      within(screen.getByRole('region', { name }))
        .getAllByRole('link')
        .map((link) => link.textContent);
    expect(getNames('Tamanho')).toEqual(['P', 'M', 'G', 'GG']);
    expect(getNames('Preço')).toEqual([
      'Até R$ 100',
      'De R$ 100 a R$ 200',
      'Acima de R$ 200',
    ]);
    screen
      .getAllByRole('link')
      .forEach((link) => expect(link).not.toHaveAttribute('aria-current'));
    expect(
      screen.queryByRole('link', { name: 'Limpar filtros' }),
    ).not.toBeInTheDocument();
  });

  it('should add an option while keeping the other filters', () => {
    renderTag({ size: 'P', sort: 'menor-preco', page: 4 });

    expect(screen.getByRole('link', { name: 'Até R$ 100' })).toHaveAttribute(
      'href',
      '/categoria/abc?tamanho=P&preco=ate-100&ordem=menor-preco',
    );
  });

  it('should mark the active options and remove them when clicked', () => {
    renderTag({ size: 'P', price: 'ate-100' });

    const size = screen.getByRole('link', { name: 'P' });
    expect(size).toHaveAttribute('aria-current', 'true');
    expect(size).toHaveAttribute('href', '/categoria/abc?preco=ate-100');
    const price = screen.getByRole('link', { name: 'Até R$ 100' });
    expect(price).toHaveAttribute('aria-current', 'true');
    expect(price).toHaveAttribute('href', '/categoria/abc?tamanho=P');
  });

  it('should clear the filters but keep the sorting', () => {
    renderTag({
      query: 'azul',
      size: 'P',
      price: 'ate-100',
      sort: 'maior-preco',
    });

    expect(
      screen.getByRole('link', { name: 'Limpar filtros' }),
    ).toHaveAttribute('href', '/categoria/abc?ordem=maior-preco');
  });
});

describe('Pagination', () => {
  const renderPagination = (page: number, pageCount: number) =>
    render(
      <Pagination
        categoryId="abc"
        filters={{ ...EMPTY, size: 'P', page }}
        page={page}
        pageCount={pageCount}
      />,
    );
  const getLink = (name: string) => screen.queryByRole('link', { name });

  it('should not appear for a single page', () => {
    renderPagination(1, 1);

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('should offer only the next page on the first one', () => {
    renderPagination(1, 3);

    expect(screen.getByText('Página 1 de 3')).toBeInTheDocument();
    expect(getLink('Anterior')).not.toBeInTheDocument();
    expect(getLink('Próxima')).toHaveAttribute(
      'href',
      '/categoria/abc?tamanho=P&pagina=2',
    );
  });

  it('should offer both directions in the middle, keeping the filters', () => {
    renderPagination(2, 3);

    expect(getLink('Anterior')).toHaveAttribute(
      'href',
      '/categoria/abc?tamanho=P',
    );
    expect(getLink('Próxima')).toHaveAttribute(
      'href',
      '/categoria/abc?tamanho=P&pagina=3',
    );
  });

  it('should offer only the previous page on the last one', () => {
    renderPagination(3, 3);

    expect(getLink('Anterior')).toBeInTheDocument();
    expect(getLink('Próxima')).not.toBeInTheDocument();
  });
});

describe('SearchForm', () => {
  it('should search in the category and keep the other filters', async () => {
    render(
      <SearchForm
        categoryId="abc"
        filters={{
          query: 'azul',
          size: 'P',
          price: 'ate-100',
          sort: 'menor-preco',
          page: 5,
        }}
      />,
    );
    const field = screen.getByRole('searchbox', {
      name: 'Pesquisar nesta categoria',
    });
    expect(field).toHaveValue('azul');

    await userEvent.clear(field);
    await userEvent.type(field, 'verde');

    const form = screen.getByRole<HTMLFormElement>('search');
    expect(form).toHaveAttribute('action', '/categoria/abc');
    // Sem `pagina`: uma nova busca volta à primeira
    expect(Object.fromEntries(new FormData(form))).toEqual({
      q: 'verde',
      tamanho: 'P',
      preco: 'ate-100',
      ordem: 'menor-preco',
    });
  });

  it('should show the new search after a navigation', () => {
    const { rerender } = render(
      <SearchForm categoryId="abc" filters={{ ...EMPTY, query: 'azul' }} />,
    );

    rerender(<SearchForm categoryId="abc" filters={EMPTY} />);

    expect(screen.getByRole('searchbox')).toHaveValue('');
  });
});

describe('SortSelect', () => {
  it('should navigate to the chosen order without scrolling', async () => {
    render(
      <SortSelect
        value=""
        options={[
          { value: '', label: 'Mais recentes', href: '/categoria/abc' },
          {
            value: 'menor-preco',
            label: 'Menor preço',
            href: '/categoria/abc?ordem=menor-preco',
          },
        ]}
      />,
    );
    const select = screen.getByRole('combobox', { name: 'Ordenar' });
    expect(select).toHaveDisplayValue('Mais recentes');

    await userEvent.selectOptions(select, 'Menor preço');

    expect(router.push).toHaveBeenCalledExactlyOnceWith(
      '/categoria/abc?ordem=menor-preco',
      { scroll: false },
    );
  });
});

describe('CategoryLayout', () => {
  it('should tell whether the filters are open', async () => {
    render(
      <CategoryLayout heading="Título" tools="Ordem" filters="Opções">
        Lista
      </CategoryLayout>,
    );
    const button = screen.getByRole('button', { name: 'Filtrar' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveAttribute(
      'aria-controls',
      screen.getByRole('complementary', { name: 'Filtros' }).id,
    );

    await userEvent.click(button);
    expect(button).toHaveAccessibleName('Fechar filtros');
    expect(button).toHaveAttribute('aria-expanded', 'true');

    await userEvent.click(button);
    expect(button).toHaveAccessibleName('Filtrar');
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });
});

// Componentes assíncronos: a função é chamada e o resultado dela, renderizado
describe('ProductCount', () => {
  it.each([
    [0, '0 peças'],
    [1, '1 peça'],
    [30, '30 peças'],
  ])('should show the total %i as "%s"', async (total, text) => {
    await expect(
      ProductCount({ result: buildPage(0, { total }) }),
    ).resolves.toBe(text);
  });

  it('should show nothing when the API failed', async () => {
    await expect(
      ProductCount({ result: Promise.resolve(null) }),
    ).resolves.toBeNull();
  });
});

describe('Products', () => {
  const renderProducts = async (
    result: Promise<ProductsPage | null>,
    filters = EMPTY,
  ) => render(await Products({ result, categoryId: 'abc', filters }));

  it('should list the products with the pagination', async () => {
    await renderProducts(buildPage(2, { total: 26, page: 2, pageCount: 3 }));

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Peça 2' })).toHaveAttribute(
      'href',
      `/produto/${uuid(2)}`,
    );
    expect(screen.getByText('Página 2 de 3')).toBeInTheDocument();
  });

  it('should explain an empty category', async () => {
    await renderProducts(buildPage(0), { ...EMPTY, sort: 'menor-preco' });

    expect(
      screen.getByText('Ainda não há roupas nesta categoria.'),
    ).toBeInTheDocument();
  });

  it('should suggest removing filters when they hide everything', async () => {
    await renderProducts(buildPage(0), { ...EMPTY, size: 'P' });

    expect(
      screen.getByText(
        'Nenhuma peça com esses filtros. Tire algum filtro para ver mais opções.',
      ),
    ).toBeInTheDocument();
  });

  it('should allow a retry when the API failed', async () => {
    await renderProducts(Promise.resolve(null));

    expect(
      screen.getByText(
        'Não foi possível carregar as roupas agora. Tente novamente em instantes.',
      ),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Tentar novamente' }),
    );
    expect(router.refresh).toHaveBeenCalledTimes(1);
  });
});

describe('CategoryContainer', () => {
  const pants = buildCategory({ id: uuid(901), name: 'Calças' });

  /** Substitui os componentes assíncronos por versões síncronas. */
  async function renderCategory(
    searchParams: Record<string, string> = {},
    id = pants.id,
  ) {
    vi.mocked(ProductCount as () => unknown).mockReturnValue('30 peças');
    vi.mocked(Products as () => unknown).mockReturnValue('Lista de roupas');

    return render(await CategoryContainer({ id, searchParams }));
  }

  beforeEach(() => {
    vi.mocked(listCategories).mockResolvedValue([buildCategory(), pants]);
    vi.mocked(getProducts).mockReturnValue(buildPage(1));
  });

  it('should show the category and mark it among the others', async () => {
    await renderCategory();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Calças' }),
    ).toBeInTheDocument();
    const nav = within(screen.getByRole('navigation', { name: 'Categorias' }));
    expect(nav.getByRole('link', { name: 'Calças' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    const other = nav.getByRole('link', { name: 'Camisetas' });
    expect(other).not.toHaveAttribute('aria-current');
    expect(other).toHaveAttribute('href', `/categoria/${uuid(900)}`);
    expect(screen.getByText('30 peças')).toBeInTheDocument();
    expect(screen.getByText('Lista de roupas')).toBeInTheDocument();
  });

  it('should apply the filters of the URL to the list and the controls', async () => {
    await renderCategory({ q: 'azul', tamanho: 'M', ordem: 'maior-preco' });

    const filters: Filters = {
      query: 'azul',
      size: 'M',
      price: '',
      sort: 'maior-preco',
      page: 1,
    };
    expect(getProducts).toHaveBeenCalledExactlyOnceWith(pants.id, filters);
    const props = vi.mocked(Products).mock.calls[0][0];
    expect(props).toMatchObject({ categoryId: pants.id, filters });
    await expect(props.result).resolves.toEqual(await buildPage(1));
    expect(screen.getByRole('searchbox')).toHaveValue('azul');
    expect(screen.getByRole('link', { name: 'M' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(screen.getByRole('combobox')).toHaveDisplayValue('Maior preço');

    await userEvent.selectOptions(
      screen.getByRole('combobox'),
      'Mais recentes',
    );
    expect(router.push).toHaveBeenCalledWith(
      `/categoria/${pants.id}?q=azul&tamanho=M`,
      { scroll: false },
    );
  });

  it('should keep the page when only the products fail', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(getProducts).mockRejectedValue(new ApiError(503, 'Falha'));

    await renderCategory();

    await expect(
      vi.mocked(Products).mock.calls[0][0].result,
    ).resolves.toBeNull();
    expect(log).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Calças' }),
    ).toBeInTheDocument();
  });

  it('should respond 404 for an unknown category, without fetching products', async () => {
    await expect(renderCategory({}, 'outra')).rejects.toThrow(
      'NEXT_HTTP_ERROR_FALLBACK;404',
    );
    expect(getProducts).not.toHaveBeenCalled();
  });

  it('should show an error instead of a 404 when the API fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(listCategories).mockRejectedValue(new ApiError(503, 'Falha'));

    await renderCategory();

    expect(
      screen.getByText(
        'Não foi possível carregar a categoria agora. Tente novamente em instantes.',
      ),
    ).toBeInTheDocument();
    expect(getProducts).not.toHaveBeenCalled();
  });
});
