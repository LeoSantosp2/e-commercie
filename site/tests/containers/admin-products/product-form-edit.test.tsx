import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addProduct,
  editProduct,
  refreshProducts,
  removeImage,
  uploadImage,
  type EditResult,
} from '@/containers/admin-products/actions';
import { ProductForm } from '@/containers/admin-products/product-form';

import { createDeferred } from '../../helpers/deferred';
import {
  buildCategory,
  buildImage,
  buildProduct,
  uuid,
} from '../../helpers/factories';
import {
  addPhotos,
  buildPhoto,
  getPhotos,
  getPreviewPhotos,
  mockObjectUrls,
} from '../../helpers/photos';
import {
  getToasts,
  getToastTexts,
  renderWithToaster,
} from '../../helpers/toast';

const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => router,
}));
vi.mock('@/containers/admin-products/actions');

const PRODUCT = buildProduct({ name: 'Camiseta', categoryId: uuid(902) });
/** A principal não é a primeira. */
const IMAGES = [
  buildImage({ id: uuid(701), storageKey: 'a.webp', isPrimary: false }),
  buildImage({ id: uuid(702), storageKey: 'b.webp', position: 1 }),
  buildImage({
    id: uuid(703),
    storageKey: 'c.webp',
    position: 2,
    isPrimary: false,
  }),
];
/** O produto como o formulário o envia, sem mudanças. */
const VALUES = {
  name: 'Camiseta',
  description: PRODUCT.description,
  categoryId: uuid(902),
  price: '5990',
  stocks: { P: '10', M: '5', G: '0', GG: '0' },
};
const PARTIAL =
  'Camiseta foi salvo, mas nem todas as mudanças nas fotos deram certo.';

const onClose = vi.fn();
const onNotFound = vi.fn();
/** Chamadas à API, na ordem. */
let steps: string[];

const getButton = (name: string) => screen.getByRole('button', { name });
const getName = () => screen.getByLabelText('Nome');
const getCategory = () => screen.getByLabelText('Categoria');
const getFailure = () =>
  within(screen.getByRole('form', { name: 'Editar produto' })).getByRole(
    'status',
  );
const save = () => userEvent.click(getButton('Salvar alterações'));
const cancel = () => userEvent.click(getButton('Cancelar'));
const toggle = (label: string) => userEvent.click(getButton(label));

function open(images = IMAGES) {
  renderWithToaster(
    <ProductForm
      categories={[
        buildCategory({ id: uuid(901), name: 'Calças' }),
        buildCategory({ id: uuid(902), name: 'Camisetas' }),
      ]}
      product={PRODUCT}
      images={images}
      onClose={onClose}
      onNotFound={onNotFound}
    />,
  );
}

beforeEach(() => {
  steps = [];
  mockObjectUrls();
  // Com uma busca aberta, só um cadastro volta ao início da lista
  history.replaceState(null, '', '/admin/produtos?q=azul');
  vi.mocked(editProduct).mockImplementation(async () => {
    steps.push('product');
    return { status: 'success' };
  });
  vi.mocked(uploadImage).mockImplementation(async (_, data) => {
    steps.push(`upload ${((data as FormData).get('image') as File).name}`);
    return { status: 'success' };
  });
  vi.mocked(removeImage).mockImplementation(async (id) => {
    steps.push(`remove ${id}`);
    return { status: 'success' };
  });
  vi.mocked(refreshProducts).mockImplementation(async () => {
    steps.push('refresh');
    return { status: 'success' };
  });
});

describe('opening', () => {
  it('should show the product as it is, ready to type', () => {
    open();

    expect(getName()).toHaveValue('Camiseta');
    expect(getName()).toHaveFocus();
    expect(screen.getByLabelText('Descrição')).toHaveValue(PRODUCT.description);
    expect(getCategory()).toHaveDisplayValue('Camisetas');
    expect(screen.getByLabelText('Preço (R$)')).toHaveValue('59,90');
    expect(
      ['P', 'M', 'G', 'GG'].map(
        (size) => screen.getByLabelText<HTMLInputElement>(size).value,
      ),
    ).toEqual(['10', '5', '0', '0']);
    expect(getPhotos()).toEqual([
      ['/uploads/a.webp', ''],
      ['/uploads/b.webp', 'Principal'],
      ['/uploads/c.webp', ''],
    ]);
    expect(getPreviewPhotos()).toEqual(['/uploads/b.webp']);
  });

  it('should have an empty hanger for a product without photos', () => {
    open([]);

    expect(getPhotos()).toEqual([]);
    expect(getPreviewPhotos()).toEqual([]);
  });
});

describe('photos', () => {
  it('should mark a photo to be removed and undo it, sending nothing', async () => {
    open();

    await toggle('Remover foto 2');
    // Sem a principal, a API passa à primeira que restar
    expect(getPhotos()).toEqual([
      ['/uploads/a.webp', 'Principal'],
      ['/uploads/b.webp', 'Vai sair'],
      ['/uploads/c.webp', ''],
    ]);
    expect(getPreviewPhotos()).toEqual(['/uploads/a.webp']);

    await toggle('Manter foto 2');
    expect(getPhotos()[1]).toEqual(['/uploads/b.webp', 'Principal']);
    expect(getPreviewPhotos()).toEqual(['/uploads/b.webp']);
    expect(removeImage).not.toHaveBeenCalled();

    await save();
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(steps).toEqual(['product']);
  });

  it('should preview a new photo only when no stored one stays', async () => {
    open(IMAGES.slice(0, 2));

    await addPhotos(buildPhoto('nova.png'));
    expect(getPreviewPhotos()).toEqual(['/uploads/b.webp']);

    await toggle('Remover foto 1');
    await toggle('Remover foto 2');
    expect(getPhotos()).toEqual([
      ['/uploads/a.webp', 'Vai sair'],
      ['/uploads/b.webp', 'Vai sair'],
      ['1-nova.png', 'Principal'],
    ]);
    expect(getPreviewPhotos()).toEqual(['1-nova.png']);

    await toggle('Remover foto 3');
    expect(getPreviewPhotos()).toEqual([]);
  });

  // Nesta ordem, uma falha não deixa o produto sem foto
  it('should send the new ones before removing the marked ones', async () => {
    open();
    await toggle('Remover foto 1');
    await toggle('Remover foto 3');
    await addPhotos(buildPhoto('x.png'), buildPhoto('y.png'));

    await save();

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(steps).toEqual([
      'product',
      'upload x.png',
      'upload y.png',
      `remove ${uuid(701)}`,
      `remove ${uuid(703)}`,
      'refresh',
    ]);
    expect(vi.mocked(uploadImage).mock.calls.map(([id]) => id)).toEqual([
      PRODUCT.id,
      PRODUCT.id,
    ]);
  });

  it('should remove nothing when a new photo fails', async () => {
    vi.mocked(uploadImage).mockResolvedValueOnce({
      status: 'failed',
      message: 'Fora do ar',
    });
    open();
    await toggle('Remover foto 1');
    await addPhotos(buildPhoto('x.png'));

    await save();

    await waitFor(() => expect(getFailure()).toHaveTextContent(PARTIAL));
    expect(getFailure()).toHaveTextContent('Motivo: Fora do ar');
    expect(removeImage).not.toHaveBeenCalled();
    expect(getPhotos()[0]).toEqual(['/uploads/a.webp', 'Vai sair']);
    expect(onClose).not.toHaveBeenCalled();
    expect(getToasts()).toEqual([]);
  });

  describe('when a removal fails after another worked', () => {
    beforeEach(async () => {
      vi.mocked(removeImage)
        .mockResolvedValueOnce({ status: 'success' })
        .mockResolvedValueOnce({ status: 'failed', message: 'Fora do ar' });
      open();
      await toggle('Remover foto 1');
      await toggle('Remover foto 3');
      await addPhotos(buildPhoto('x.png'));
      await save();
      await waitFor(() => expect(getFailure()).toHaveTextContent(PARTIAL));
      steps = [];
    });

    it('should repeat only what is missing', async () => {
      expect(getPhotos()).toEqual([
        ['/uploads/b.webp', 'Principal'],
        ['/uploads/c.webp', 'Vai sair'],
        ['1-x.png', 'Enviada'],
      ]);

      await save();

      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(steps).toEqual(['product', `remove ${uuid(703)}`, 'refresh']);
    });

    it('should show on the list what worked when giving up', async () => {
      await cancel();

      await waitFor(() =>
        expect(onClose).toHaveBeenCalledExactlyOnceWith(true),
      );
      expect(steps).toEqual(['refresh']);
    });
  });
});

describe('saving', () => {
  it('should send the changes and close', async () => {
    open();
    await userEvent.clear(getName());
    await userEvent.type(getName(), ' Camiseta azul ');
    await userEvent.selectOptions(getCategory(), 'Calças');

    await save();

    await waitFor(() =>
      expect(getToastTexts()).toEqual(['Camiseta azul foi atualizado.']),
    );
    expect(editProduct).toHaveBeenCalledExactlyOnceWith(PRODUCT.id, {
      ...VALUES,
      name: ' Camiseta azul ',
      categoryId: uuid(901),
    });
    expect(onClose).toHaveBeenCalledExactlyOnceWith(true);
    expect(addProduct).not.toHaveBeenCalled();
    // A busca continua aberta
    expect(router.push).not.toHaveBeenCalled();
  });

  it('should refuse invalid values without calling the API', async () => {
    open();
    await userEvent.clear(getName());

    await save();

    expect(getName()).toHaveAccessibleDescription('Digite o nome do produto.');
    expect(getName()).toHaveFocus();
    expect(editProduct).not.toHaveBeenCalled();
  });

  it('should block a second save and the cancel while waiting', async () => {
    const { promise, resolve } = createDeferred<EditResult>();
    vi.mocked(editProduct).mockReturnValue(promise);
    open();
    await save();

    const button = await screen.findByRole('button', { name: 'Salvando...' });
    expect(getButton('Cancelar')).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(button);
    await cancel();
    expect(editProduct).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();

    await act(async () => resolve({ status: 'success' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledExactlyOnceWith(true));
  });

  it('should keep the changes when the API fails', async () => {
    vi.mocked(editProduct).mockResolvedValue({
      status: 'failed',
      message: 'Fora do ar',
    });
    open();
    await userEvent.type(getName(), ' azul');
    await toggle('Remover foto 1');

    await save();

    await waitFor(() => expect(getFailure()).toHaveTextContent('Fora do ar'));
    expect(getName()).toHaveValue('Camiseta azul');
    expect(getPhotos()[0]).toEqual(['/uploads/a.webp', 'Vai sair']);
    expect(removeImage).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('should point out the field that the server refused', async () => {
    vi.mocked(editProduct).mockResolvedValue({
      status: 'invalid',
      errors: { price: 'Digite um preço maior que zero.' },
    });
    open();

    await save();

    const price = screen.getByLabelText('Preço (R$)');
    await waitFor(() =>
      expect(price).toHaveAccessibleDescription(
        'Digite um preço maior que zero.',
      ),
    );
    expect(price).toHaveFocus();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('should ask for another category when the chosen one is gone', async () => {
    vi.mocked(editProduct).mockResolvedValue({ status: 'category-not-found' });
    open();

    await save();

    await waitFor(() =>
      expect(getCategory()).toHaveAccessibleDescription(
        'Essa categoria não existe mais. Escolha outra.',
      ),
    );
    expect(getCategory()).toHaveValue('');
    expect(getCategory()).toHaveFocus();
    expect(getName()).toHaveValue('Camiseta');
    expect(onNotFound).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it.each([
    [
      'before the save',
      () => vi.mocked(editProduct).mockResolvedValue({ status: 'not-found' }),
    ],
    [
      'before a photo',
      () => vi.mocked(uploadImage).mockResolvedValue({ status: 'not-found' }),
    ],
  ])('should warn when the product was deleted %s', async (_, prepare) => {
    prepare();
    open();
    await addPhotos(buildPhoto('x.png'));

    await save();

    await waitFor(() => expect(onNotFound).toHaveBeenCalledTimes(1));
    expect(onClose).not.toHaveBeenCalled();
    expect(getToasts()).toEqual([]);
  });
});

describe('canceling', () => {
  it('should close without saving anything', async () => {
    open();
    await userEvent.type(getName(), ' azul');
    await toggle('Remover foto 1');
    await addPhotos(buildPhoto('x.png'));

    await cancel();

    await waitFor(() => expect(onClose).toHaveBeenCalledExactlyOnceWith(false));
    expect(steps).toEqual([]);
  });
});
