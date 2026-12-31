import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addProduct,
  editProduct,
  refreshProducts,
  removeImage,
  uploadImage,
} from '@/containers/admin-products/actions';
import { ProductForm } from '@/containers/admin-products/product-form';
import type { SaveResult } from '@/utils/run-as-employee';

import { createDeferred } from '../../helpers/deferred';
import { buildCategory, uuid } from '../../helpers/factories';
import {
  addPhotos,
  buildPhoto,
  getPhotoInput,
  getPhotos,
  getPreviewPhotos,
  MAX_PHOTO_SIZE,
  mockObjectUrls,
} from '../../helpers/photos';
import {
  getToasts,
  getToastTexts,
  renderWithToaster,
} from '../../helpers/toast';

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('@/containers/admin-products/actions');

const CATEGORY = buildCategory();
const FILLED = {
  name: 'Camiseta',
  description: 'De algodão',
  categoryId: CATEGORY.id,
  price: '5990',
  stocks: { P: '10', M: '', G: '', GG: '' },
};
const COUNT_ERROR =
  'Envie até 10 fotos por vez. As que passaram do limite ficaram de fora.';
const PARTIAL =
  'Camiseta foi cadastrado, mas nem todas as mudanças nas fotos deram certo.';
const DELETED =
  'Camiseta foi excluído da loja. Envie de novo para cadastrar outra vez.';

const FAILURE: SaveResult = { status: 'failed', message: 'Fora do ar' };

let openUrls: Set<string>;
let unmount: () => void;

const getButton = (name: string | RegExp) =>
  screen.getByRole('button', { name });
const getForm = (name = 'Novo produto') => screen.getByRole('form', { name });
const getFailure = () => within(screen.getByRole('form')).getByRole('status');
const getName = () => screen.getByLabelText('Nome');

async function fill() {
  await userEvent.type(getName(), FILLED.name);
  await userEvent.type(screen.getByLabelText('Descrição'), FILLED.description);
  await userEvent.selectOptions(
    screen.getByLabelText('Categoria'),
    CATEGORY.name,
  );
  await userEvent.type(screen.getByLabelText('Preço (R$)'), FILLED.price);
  await userEvent.type(screen.getByLabelText('P'), FILLED.stocks.P);
}

const create = () => userEvent.click(getButton('Cadastrar produto'));
const save = () => userEvent.click(getButton('Salvar alterações'));
const buildPhotos = (count: number) =>
  Array.from({ length: count }, (_, index) => buildPhoto(`${index}.png`));

/** Produto e campos de cada envio de foto, na ordem. */
const getUploads = () =>
  vi
    .mocked(uploadImage)
    .mock.calls.map(([id, data]) => [
      id,
      ...[...(data as FormData)].map(([field, file]) => [
        field,
        (file as File).name,
      ]),
    ]);

/** Um resultado por envio. Depois deles, os envios dão certo. */
const mockUploads = (...results: SaveResult[]) =>
  results.forEach((result) =>
    vi.mocked(uploadImage).mockResolvedValueOnce(result),
  );

function expectEmptyForm() {
  expect(getForm()).toBeInTheDocument();
  expect(getName()).toHaveValue('');
  expect(getName()).toHaveFocus();
  expect(getPhotos()).toEqual([]);
  expect(getPreviewPhotos()).toEqual([]);
  expect(openUrls.size).toBe(0);
}

beforeEach(() => {
  history.replaceState(null, '', '/admin/produtos');
  openUrls = mockObjectUrls();
  vi.mocked(addProduct).mockResolvedValue({ status: 'success', id: uuid(1) });
  vi.mocked(editProduct).mockResolvedValue({ status: 'success' });
  vi.mocked(uploadImage).mockResolvedValue({ status: 'success' });
  vi.mocked(refreshProducts).mockResolvedValue({ status: 'success' });
  ({ unmount } = renderWithToaster(<ProductForm categories={[CATEGORY]} />));
});

describe('choosing photos', () => {
  it('should show them in order, with the first one on the preview', async () => {
    expect(getPreviewPhotos()).toEqual([]);

    await addPhotos(buildPhoto('azul.png'), buildPhoto('verde.png'));
    await addPhotos(buildPhoto('rosa.png'));

    expect(getPhotos()).toEqual([
      ['1-azul.png', 'Principal'],
      ['2-verde.png', ''],
      ['3-rosa.png', ''],
    ]);
    expect(getPreviewPhotos()).toEqual(['1-azul.png']);
  });

  it('should explain each refused file and keep the valid ones', async () => {
    await addPhotos(
      buildPhoto('nota.pdf', { type: 'application/pdf' }),
      buildPhoto('vazia.png', { size: 0 }),
      buildPhoto('limite.png', { size: MAX_PHOTO_SIZE }),
      buildPhoto('grande.png', { size: MAX_PHOTO_SIZE + 1 }),
    );

    expect(getPhotos()).toEqual([['1-limite.png', 'Principal']]);
    [
      'nota.pdf não é uma foto JPEG, PNG ou WebP.',
      'vazia.png está vazio. Escolha outra foto.',
      'grande.png tem mais de 5 MB. Escolha uma foto menor.',
    ].forEach((error) => {
      expect(screen.getByText(error)).toBeInTheDocument();
      expect(getPhotoInput()).toHaveAccessibleDescription(
        expect.stringContaining(error),
      );
    });
    expect(openUrls.size).toBe(1);

    // Os erros são só da última escolha
    await addPhotos(buildPhoto('azul.png'));
    expect(screen.queryByText(/nota\.pdf/)).not.toBeInTheDocument();
  });

  it('should keep at most 10 waiting to be sent', async () => {
    await addPhotos(...buildPhotos(9));
    expect(screen.queryByText(COUNT_ERROR)).not.toBeInTheDocument();

    await addPhotos(buildPhoto('a.png'), buildPhoto('b.png'));
    expect(getPhotos()).toHaveLength(10);
    expect(getPhotos()[9]).toEqual(['10-a.png', '']);
    expect(screen.getByText(COUNT_ERROR)).toBeInTheDocument();

    await userEvent.click(getButton('Remover foto 1'));
    expect(screen.queryByText(COUNT_ERROR)).not.toBeInTheDocument();
    await addPhotos(buildPhoto('c.png'));
    expect(getPhotos()).toHaveLength(10);
    expect(screen.queryByText(COUNT_ERROR)).not.toBeInTheDocument();
  });

  it('should discard a photo and let it be chosen again', async () => {
    const photo = buildPhoto('azul.png');
    await addPhotos(photo, buildPhoto('verde.png'));
    // Com o arquivo ainda no campo, o navegador ignoraria a mesma escolha
    expect(getPhotoInput().files).toHaveLength(0);

    await userEvent.click(getButton('Remover foto 1'));

    expect(getPhotos()).toEqual([['2-verde.png', 'Principal']]);
    expect(getPreviewPhotos()).toEqual(['2-verde.png']);
    expect([...openUrls]).toEqual(['blob:2-verde.png']);
    // O botão usado sumiu
    expect(getPhotoInput()).toHaveFocus();

    await addPhotos(photo);
    expect(getPhotos()).toEqual([
      ['2-verde.png', 'Principal'],
      ['3-azul.png', ''],
    ]);
  });

  it('should free the memory of the photos when the form goes away', async () => {
    await addPhotos(...buildPhotos(2));
    expect(openUrls.size).toBe(2);

    unmount();

    expect(openUrls.size).toBe(0);
  });
});

describe('sending photos', () => {
  it('should send one at a time after the product, then refresh once', async () => {
    const steps: string[] = [];
    vi.mocked(addProduct).mockImplementation(async () => {
      steps.push('product');
      return { status: 'success', id: uuid(1) };
    });
    vi.mocked(uploadImage).mockImplementation(async () => {
      steps.push('photo');
      return { status: 'success' };
    });
    vi.mocked(refreshProducts).mockImplementation(async () => {
      steps.push('refresh');
      return { status: 'success' };
    });
    await fill();
    await addPhotos(buildPhoto('azul.png'), buildPhoto('verde.png'));

    await create();

    await waitFor(() =>
      expect(getToastTexts()).toEqual(['Camiseta foi cadastrado.']),
    );
    expect(steps).toEqual(['product', 'photo', 'photo', 'refresh']);
    expect(addProduct).toHaveBeenCalledExactlyOnceWith(FILLED);
    expect(getUploads()).toEqual([
      [uuid(1), ['image', 'azul.png']],
      [uuid(1), ['image', 'verde.png']],
    ]);
    expect(editProduct).not.toHaveBeenCalled();
    expect(removeImage).not.toHaveBeenCalled();
    expectEmptyForm();
  });

  it('should not send or refresh photos when there are none', async () => {
    await fill();

    await create();

    await waitFor(() => expect(getToasts()).toHaveLength(1));
    expect(uploadImage).not.toHaveBeenCalled();
    // `addProduct` já atualizou as páginas
    expect(refreshProducts).not.toHaveBeenCalled();
  });

  it('should send no photo of an invalid product', async () => {
    await addPhotos(buildPhoto('azul.png'));

    await create();

    expect(addProduct).not.toHaveBeenCalled();
    expect(uploadImage).not.toHaveBeenCalled();
    expect(getPhotos()).toHaveLength(1);
  });

  it('should keep the photos when the product is refused', async () => {
    vi.mocked(addProduct).mockResolvedValue({
      status: 'failed',
      message: 'Fora do ar',
    });
    await fill();
    await addPhotos(buildPhoto('azul.png'));

    await create();

    await waitFor(() => expect(getFailure()).toHaveTextContent('Fora do ar'));
    expect(uploadImage).not.toHaveBeenCalled();
    expect(getPhotos()).toEqual([['1-azul.png', 'Principal']]);
    expect(getForm()).toBeInTheDocument();
  });

  it('should tell the progress and block the photos meanwhile', async () => {
    const first = createDeferred<SaveResult>();
    const second = createDeferred<SaveResult>();
    vi.mocked(uploadImage)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    await fill();
    await addPhotos(...buildPhotos(2));
    await create();

    expect(
      await screen.findByRole('button', { name: 'Enviando foto 1 de 2...' }),
    ).toHaveAttribute('aria-disabled', 'true');
    expect(getPhotoInput()).toBeDisabled();
    const remove = getButton('Remover foto 2');
    expect(remove).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(remove);
    expect(getPhotos()).toHaveLength(2);

    await act(async () => first.resolve({ status: 'success' }));
    expect(
      await screen.findByRole('button', { name: 'Enviando foto 2 de 2...' }),
    ).toBeInTheDocument();

    await act(async () => second.resolve({ status: 'success' }));
    await waitFor(() => expect(getToasts()).toHaveLength(1));
    expect(getButton('Cadastrar produto')).toHaveAttribute(
      'aria-disabled',
      'false',
    );
    expect(getPhotoInput()).toBeEnabled();
  });
});

describe('when a photo fails after the product was created', () => {
  /** A primeira foto é enviada, a segunda falha e a terceira nem é tentada. */
  async function failSecond() {
    mockUploads({ status: 'success' }, FAILURE);
    await fill();
    await addPhotos(
      buildPhoto('azul.png'),
      buildPhoto('verde.png'),
      buildPhoto('rosa.png'),
    );
    await create();
    await waitFor(() => expect(getFailure()).toHaveTextContent(PARTIAL));
  }

  it('should turn into the edition of that product, telling what is missing', async () => {
    await failSecond();

    expect(getForm('Editar produto')).toBeInTheDocument();
    expect(getFailure()).toHaveTextContent('Motivo: Fora do ar');
    expect(getName()).toHaveValue('Camiseta');
    expect(getUploads()).toHaveLength(2);
    expect(getPhotos()).toEqual([
      ['1-azul.png', 'Principal, Enviada'],
      ['2-verde.png', ''],
      ['3-rosa.png', ''],
    ]);
    // A que já foi enviada não pode mais ser descartada
    expect(
      screen.queryByRole('button', { name: 'Remover foto 1' }),
    ).not.toBeInTheDocument();
    expect(getToasts()).toEqual([]);
    // Após uma falha, a página também falharia
    expect(refreshProducts).not.toHaveBeenCalled();
  });

  it('should send only what is missing on a retry, without a second product', async () => {
    await failSecond();
    vi.mocked(uploadImage).mockClear();

    await save();

    await waitFor(() =>
      expect(getToastTexts()).toEqual(['Camiseta foi cadastrado.']),
    );
    expect(addProduct).toHaveBeenCalledTimes(1);
    expect(editProduct).toHaveBeenCalledExactlyOnceWith(uuid(1), FILLED);
    expect(getUploads()).toEqual([
      [uuid(1), ['image', 'verde.png']],
      [uuid(1), ['image', 'rosa.png']],
    ]);
    expect(refreshProducts).toHaveBeenCalledTimes(1);
    expectEmptyForm();

    // O próximo é um produto novo
    await fill();
    await create();
    expect(addProduct).toHaveBeenCalledTimes(2);
  });

  it('should still refresh when the missing photos are discarded', async () => {
    await failSecond();
    vi.mocked(uploadImage).mockClear();
    await userEvent.click(getButton('Remover foto 3'));
    await userEvent.click(getButton('Remover foto 2'));

    await save();

    await waitFor(() => expect(getToasts()).toHaveLength(1));
    expect(uploadImage).not.toHaveBeenCalled();
    expect(refreshProducts).toHaveBeenCalledTimes(1);
  });

  it('should also recover when the site does not answer', async () => {
    vi.mocked(uploadImage).mockRejectedValueOnce(new Error('Failed to fetch'));
    await fill();
    await addPhotos(buildPhoto('azul.png'));

    await create();

    await waitFor(() =>
      expect(getFailure()).toHaveTextContent(
        'Motivo: Não foi possível conectar ao servidor.',
      ),
    );
    await save();
    await waitFor(() => expect(getToasts()).toHaveLength(1));
    expect(addProduct).toHaveBeenCalledTimes(1);
  });

  it('should be possible to finish without the missing photos', async () => {
    await failSecond();
    vi.mocked(uploadImage).mockClear();

    await userEvent.click(getButton('Concluir sem as fotos que faltam'));

    await waitFor(expectEmptyForm);
    // A lista ainda não mostrava a foto que foi enviada
    expect(refreshProducts).toHaveBeenCalledTimes(1);
    expect(uploadImage).not.toHaveBeenCalled();
    expect(editProduct).not.toHaveBeenCalled();
    expect(
      screen.queryByRole('button', { name: /^Concluir/ }),
    ).not.toBeInTheDocument();
  });

  it('should finish without a refresh when no photo was sent', async () => {
    mockUploads(FAILURE);
    await fill();
    await addPhotos(buildPhoto('azul.png'));
    await create();
    await waitFor(() => expect(getFailure()).toHaveTextContent(PARTIAL));

    await userEvent.click(getButton('Concluir sem as fotos que faltam'));

    await waitFor(expectEmptyForm);
    expect(refreshProducts).not.toHaveBeenCalled();
  });

  /** Tudo é enviado de novo, para o produto que substitui o excluído. */
  async function expectNewProduct(photos: string[]) {
    expect(getForm()).toBeInTheDocument();
    expect(getName()).toHaveValue('Camiseta');
    expect(getPhotos().map(([, note]) => note)).toEqual(
      photos.map((_, index) => (index === 0 ? 'Principal' : '')),
    );
    vi.mocked(uploadImage).mockClear();
    vi.mocked(addProduct).mockResolvedValue({ status: 'success', id: uuid(2) });

    await create();

    await waitFor(() => expect(getToasts()).toHaveLength(1));
    expect(addProduct).toHaveBeenCalledTimes(2);
    expect(getUploads()).toEqual(
      photos.map((name) => [uuid(2), ['image', name]]),
    );
  }

  it('should start over when the product was deleted before the retry', async () => {
    await failSecond();
    vi.mocked(editProduct).mockResolvedValue({ status: 'not-found' });

    await save();

    await waitFor(() => expect(getFailure()).toHaveTextContent(DELETED));
    await expectNewProduct(['azul.png', 'verde.png', 'rosa.png']);
  });

  it('should start over when the product was deleted between photos', async () => {
    mockUploads({ status: 'success' }, { status: 'not-found' });
    await fill();
    await addPhotos(buildPhoto('azul.png'), buildPhoto('verde.png'));

    await create();

    await waitFor(() => expect(getFailure()).toHaveTextContent(DELETED));
    await expectNewProduct(['azul.png', 'verde.png']);
  });

  it('should accept no photo over the limit after starting over', async () => {
    // 9 enviadas e 1 por enviar: ainda cabem 9
    mockUploads(
      ...Array.from({ length: 9 }, (): SaveResult => ({ status: 'success' })),
      FAILURE,
    );
    await fill();
    await addPhotos(...buildPhotos(10));
    await create();
    await waitFor(() => expect(getFailure()).toHaveTextContent(PARTIAL));
    await addPhotos(...buildPhotos(9));
    vi.mocked(editProduct).mockResolvedValue({ status: 'not-found' });
    await save();
    await waitFor(() => expect(getFailure()).toHaveTextContent(DELETED));
    expect(getPhotos()).toHaveLength(19);

    await addPhotos(...buildPhotos(10));

    expect(screen.getByText(COUNT_ERROR)).toBeInTheDocument();
    expect(getPhotos()).toHaveLength(19);
  });
});
