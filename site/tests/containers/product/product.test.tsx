import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ProductContainer } from '@/containers/product';
import { Gallery } from '@/containers/product/gallery';
import { loadProduct } from '@/containers/product/load-product';
import { RelatedProducts } from '@/containers/product/related-products';
import { ApiError } from '@/services/api';
import { listCategories } from '@/services/categories';
import {
  addMainImages,
  getProduct,
  listProductImages,
  listProducts,
} from '@/services/products';

import {
  buildCategory,
  buildImage,
  buildProduct,
  buildProducts,
  uuid,
} from '../../helpers/factories';
import { getImagePath } from '../../helpers/image';

vi.mock('next/navigation', async (importOriginal) => ({
  // O notFound original já lança o erro, como em produção
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({}),
}));
vi.mock('@/services/categories');
vi.mock('@/services/products');
// Assíncrono, não renderiza aqui dentro da página: é testado à parte
vi.mock('@/containers/product/related-products', async (importOriginal) => {
  const original =
    await importOriginal<
      typeof import('@/containers/product/related-products')
    >();

  return { RelatedProducts: vi.fn(original.RelatedProducts) };
});

const NOT_FOUND = 'NEXT_HTTP_ERROR_FALLBACK;404';
const IMAGES = [
  buildImage({ id: uuid(701), storageKey: 'frente.webp' }),
  buildImage({ id: uuid(702), storageKey: 'costas.webp', isPrimary: false }),
];

function silenceLog() {
  vi.spyOn(console, 'error').mockImplementation(() => {});
}

describe('Gallery', () => {
  it('should show a single photo without controls', () => {
    render(<Gallery images={[IMAGES[0]]} productName="Camiseta" />);

    const photo = screen.getByRole('img', { name: 'Camiseta' });
    expect(getImagePath(photo)).toBe('/uploads/frente.webp');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('should switch to the chosen photo', async () => {
    render(<Gallery images={IMAGES} productName="Camiseta" />);
    const first = screen.getByRole('button', { name: 'Ver foto 1' });
    const second = screen.getByRole('button', { name: 'Ver foto 2' });
    expect(
      getImagePath(screen.getByRole('img', { name: 'Camiseta, foto 1 de 2' })),
    ).toBe('/uploads/frente.webp');
    expect(first).toHaveAttribute('aria-pressed', 'true');
    expect(second).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(second);

    expect(
      getImagePath(screen.getByRole('img', { name: 'Camiseta, foto 2 de 2' })),
    ).toBe('/uploads/costas.webp');
    expect(first).toHaveAttribute('aria-pressed', 'false');
    expect(second).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('loadProduct', () => {
  it('should return the product', async () => {
    vi.mocked(getProduct).mockResolvedValue(buildProduct());

    await expect(loadProduct(uuid(1))).resolves.toEqual(buildProduct());
    expect(getProduct).toHaveBeenCalledWith(uuid(1));
  });

  it('should respond 404 when the product does not exist', async () => {
    vi.mocked(getProduct).mockRejectedValue(
      new ApiError(404, 'Produto não encontrado'),
    );

    await expect(loadProduct(uuid(1))).rejects.toThrow(NOT_FOUND);
  });

  it('should be null for other API failures', async () => {
    silenceLog();
    vi.mocked(getProduct).mockRejectedValue(new ApiError(503, 'Falha'));

    await expect(loadProduct(uuid(1))).resolves.toBeNull();
  });
});

// Componente assíncrono: a função é chamada e o resultado dela, renderizado
describe('RelatedProducts', () => {
  const renderRelated = async () =>
    render(<>{await RelatedProducts({ product: buildProduct() })}</>);
  const getNames = () =>
    screen.getAllByRole('link').map((link) => link.textContent);

  beforeEach(() => {
    vi.mocked(addMainImages).mockImplementation(async (products) =>
      products.map((product) => ({ product })),
    );
  });

  it('should show four products of the category, without the current one', async () => {
    // O produto atual é a "Peça 1"
    vi.mocked(listProducts).mockResolvedValue({
      data: buildProducts(5),
      total: 9,
    });

    await renderRelated();

    expect(
      screen.getByRole('region', { name: 'Veja também' }),
    ).toBeInTheDocument();
    expect(getNames()).toEqual(['Peça 2', 'Peça 3', 'Peça 4', 'Peça 5']);
    expect(listProducts).toHaveBeenCalledWith({
      skip: 0,
      limit: 5,
      categoryId: uuid(900),
    });
  });

  it('should still show four when the current product is not listed', async () => {
    vi.mocked(listProducts).mockResolvedValue({
      data: buildProducts(6).slice(1),
      total: 9,
    });

    await renderRelated();

    expect(getNames()).toEqual(['Peça 2', 'Peça 3', 'Peça 4', 'Peça 5']);
  });

  it('should show nothing when there is no other product', async () => {
    vi.mocked(listProducts).mockResolvedValue({
      data: buildProducts(1),
      total: 1,
    });

    const { container } = await renderRelated();

    expect(container).toBeEmptyDOMElement();
  });

  it('should show nothing when the API fails', async () => {
    silenceLog();
    vi.mocked(listProducts).mockRejectedValue(new ApiError(503, 'Falha'));

    const { container } = await renderRelated();

    expect(container).toBeEmptyDOMElement();
  });
});

describe('ProductContainer', () => {
  const renderPage = async () =>
    render(await ProductContainer({ id: uuid(1) }));

  beforeEach(() => {
    vi.mocked(getProduct).mockResolvedValue(buildProduct());
    vi.mocked(listProductImages).mockResolvedValue(IMAGES);
    vi.mocked(listCategories).mockResolvedValue([buildCategory()]);
    vi.mocked(RelatedProducts as () => unknown).mockReturnValue('Relacionados');
  });

  it('should show the product, its price, photos and sizes', async () => {
    await renderPage();

    expect(listProductImages).toHaveBeenCalledWith(uuid(1));
    const details = within(
      screen.getByRole('region', { name: 'Camiseta básica' }),
    );
    expect(
      details.getByRole('heading', { level: 1, name: 'Camiseta básica' }),
    ).toBeInTheDocument();
    expect(
      details.getByText('Camiseta de algodão com gola redonda'),
    ).toBeInTheDocument();
    expect(details.getByText('R$ 59,90')).toBeInTheDocument();
    expect(details.getByRole('radio', { name: 'Tamanho M' })).toBeEnabled();
    expect(
      screen.getByRole('img', { name: 'Camiseta básica, foto 1 de 2' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Camisetas' })).toHaveAttribute(
      'href',
      `/categoria/${uuid(900)}`,
    );
    expect(screen.getByText('Relacionados')).toBeInTheDocument();
    expect(vi.mocked(RelatedProducts).mock.calls[0][0]).toEqual({
      product: buildProduct(),
    });
  });

  it.each([
    ['there are none', () => Promise.resolve([])],
    ['they fail to load', () => Promise.reject(new ApiError(503, 'Falha'))],
  ])('should still sell the product when, for photos, %s', async (_, load) => {
    silenceLog();
    vi.mocked(listProductImages).mockImplementation(load);

    await renderPage();

    const photos = screen.getByRole('region', { name: 'Fotos' });
    expect(within(photos).queryByRole('img')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Adicionar ao carrinho' }),
    ).toBeEnabled();
  });

  it('should use a generic link when the categories fail to load', async () => {
    silenceLog();
    vi.mocked(listCategories).mockRejectedValue(new ApiError(503, 'Falha'));

    await renderPage();

    expect(
      screen.getByRole('link', { name: 'Voltar para a categoria' }),
    ).toHaveAttribute('href', `/categoria/${uuid(900)}`);
  });

  it('should show an error page when the API fails', async () => {
    silenceLog();
    vi.mocked(getProduct).mockRejectedValue(new ApiError(503, 'Falha'));

    await renderPage();

    expect(
      screen.getByText(
        'Não foi possível carregar o produto agora. Tente novamente em instantes.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Tentar novamente' }),
    ).toBeInTheDocument();
  });

  it('should respond 404 when the product does not exist', async () => {
    const error = new ApiError(404, 'Produto não encontrado');
    silenceLog();
    vi.mocked(getProduct).mockRejectedValue(error);
    vi.mocked(listProductImages).mockRejectedValue(error);

    await expect(ProductContainer({ id: uuid(1) })).rejects.toThrow(NOT_FOUND);
  });
});
