import { render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import CartPage, { metadata as cartMetadata } from '@/app/carrinho/page';
import CategoryPage, {
  generateMetadata as generateCategoryMetadata,
} from '@/app/categoria/[id]/page';
import RootLayout from '@/app/layout';
import NotFound, { metadata as notFoundMetadata } from '@/app/not-found';
import Home from '@/app/page';
import ProductPage, {
  generateMetadata as generateProductMetadata,
} from '@/app/produto/[id]/page';
import { CategoryContainer } from '@/containers/category';
import { HomeContainer } from '@/containers/home';
import { ProductContainer } from '@/containers/product';
import { ApiError } from '@/services/api';
import { listCategories } from '@/services/categories';
import { getProduct } from '@/services/products';

import { buildCategory, buildProduct, uuid } from '../helpers/factories';

// A fonte só existe no build do Next.js
vi.mock('next/font/google', () => ({
  Inter: () => ({ variable: 'font-inter' }),
}));
vi.mock('@/services/categories');
vi.mock('@/services/products');
// Estes containers têm os próprios testes. Aqui só importa o que recebem
vi.mock('@/containers/home', () => ({ HomeContainer: vi.fn(() => null) }));
vi.mock('@/containers/category', () => ({
  CategoryContainer: vi.fn(() => null),
}));
vi.mock('@/containers/product', () => ({
  ProductContainer: vi.fn(() => null),
}));

const NOT_FOUND = 'NEXT_HTTP_ERROR_FALLBACK;404';

function buildProps(id: string, searchParams: Record<string, string> = {}) {
  return {
    params: Promise.resolve({ id }),
    searchParams: Promise.resolve(searchParams),
  };
}

function silenceLog() {
  vi.spyOn(console, 'error').mockImplementation(() => {});
}

describe('RootLayout', () => {
  it('should declare the language and apply the theme before the content', () => {
    const html = renderToStaticMarkup(
      <RootLayout>
        <main>Conteúdo</main>
      </RootLayout>,
    );
    const page = new DOMParser().parseFromString(html, 'text/html');

    expect(page.documentElement.lang).toBe('pt-BR');
    expect(page.head.querySelector('script')?.textContent).toContain('theme');
    expect(page.body.textContent).toBe('Conteúdo');
  });

  it('should have the container of the toasts in every page', () => {
    const html = renderToStaticMarkup(<RootLayout>Conteúdo</RootLayout>);
    const page = new DOMParser().parseFromString(html, 'text/html');

    expect(
      page.body.querySelectorAll('[aria-label="Avisos (Alt+T)"]'),
    ).toHaveLength(1);
  });
});

describe('Home', () => {
  it.each([
    { searchParams: { q: '  azul ' }, query: 'azul' },
    { searchParams: {}, query: '' },
    { searchParams: { q: ['a', 'b'] }, query: '' },
  ])(
    'should turn $searchParams into the search "$query"',
    async ({ searchParams, query }) => {
      render(
        await Home({
          params: Promise.resolve({}),
          searchParams: Promise.resolve(searchParams),
        }),
      );

      expect(vi.mocked(HomeContainer).mock.calls[0][0]).toEqual({ query });
    },
  );
});

describe('CategoryPage', () => {
  it('should pass the id and the filters of the URL', async () => {
    render(await CategoryPage(buildProps(uuid(900), { tamanho: 'M' })));

    expect(vi.mocked(CategoryContainer).mock.calls[0][0]).toEqual({
      id: uuid(900),
      searchParams: { tamanho: 'M' },
    });
  });

  it('should use the category name as the title', async () => {
    vi.mocked(listCategories).mockResolvedValue([
      buildCategory({ id: uuid(901), name: 'Calças' }),
      buildCategory(),
    ]);

    await expect(
      generateCategoryMetadata(buildProps(uuid(900))),
    ).resolves.toEqual({ title: 'Camisetas' });
  });

  it('should respond 404 for an unknown category', async () => {
    vi.mocked(listCategories).mockResolvedValue([buildCategory()]);

    await expect(generateCategoryMetadata(buildProps('x'))).rejects.toThrow(
      NOT_FOUND,
    );
  });

  it('should keep the default title when the API fails', async () => {
    silenceLog();
    vi.mocked(listCategories).mockRejectedValue(new ApiError(503, 'Falha'));

    await expect(
      generateCategoryMetadata(buildProps(uuid(900))),
    ).resolves.toEqual({});
  });
});

describe('ProductPage', () => {
  it('should pass the id', async () => {
    render(await ProductPage(buildProps(uuid(1))));

    expect(vi.mocked(ProductContainer).mock.calls[0][0]).toEqual({
      id: uuid(1),
    });
  });

  it('should use the name and the description as metadata', async () => {
    vi.mocked(getProduct).mockResolvedValue(buildProduct());

    await expect(generateProductMetadata(buildProps(uuid(1)))).resolves.toEqual(
      {
        title: 'Camiseta básica',
        description: 'Camiseta de algodão com gola redonda',
      },
    );
  });

  it('should respond 404 for an unknown product', async () => {
    vi.mocked(getProduct).mockRejectedValue(
      new ApiError(404, 'Produto não encontrado'),
    );

    await expect(generateProductMetadata(buildProps('x'))).rejects.toThrow(
      NOT_FOUND,
    );
  });

  it('should keep the default metadata when the API fails', async () => {
    silenceLog();
    vi.mocked(getProduct).mockRejectedValue(new ApiError(503, 'Falha'));

    await expect(generateProductMetadata(buildProps(uuid(1)))).resolves.toEqual(
      {},
    );
  });
});

describe('CartPage', () => {
  it('should show the cart', () => {
    render(<CartPage />);

    expect(cartMetadata.title).toBe('Carrinho');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Seu carrinho' }),
    ).toBeInTheDocument();
  });
});

describe('NotFound', () => {
  it('should explain the problem and lead back to the store', () => {
    render(<NotFound />);

    expect(notFoundMetadata.title).toBe('Página não encontrada');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Página não encontrada' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Este endereço não existe ou não está mais disponível.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Ver todas as roupas' }),
    ).toHaveAttribute('href', '/');
  });
});
