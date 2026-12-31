import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { startTransition, useEffect, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  editProduct,
  openProduct,
  removeProduct,
  type EditResult,
  type OpenResult,
} from '@/containers/admin-products/actions';
import { ProductForm } from '@/containers/admin-products/product-form';
import { ProductListSection } from '@/containers/admin-products/product-list-section';
import { ProductManager } from '@/containers/admin-products/product-manager';
import { ProductRowActions } from '@/containers/admin-products/product-row-actions';
import type { SaveResult } from '@/utils/run-as-employee';

import { createDeferred } from '../../helpers/deferred';
import { mockDialog, pressEscape } from '../../helpers/dialog';
import {
  buildCategory,
  buildImage,
  buildProduct,
  uuid,
} from '../../helpers/factories';
import { getPreviewPhotos } from '../../helpers/photos';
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

const CATEGORIES = [buildCategory()];
const SHIRT = buildProduct({ id: uuid(1), name: 'Camiseta' });
const DRESS = buildProduct({ id: uuid(2), name: 'Vestido' });
const OFFLINE =
  'Não foi possível conectar ao servidor. Tente novamente mais tarde.';

/** Entrega a lista nova como o Next.js, junto com o resultado da action. */
let refresh: (products: (typeof SHIRT)[]) => void;

function Screen() {
  const [products, setProducts] = useState([SHIRT, DRESS]);

  useEffect(() => {
    refresh = (next) => startTransition(() => setProducts(next));
  }, []);

  return (
    <ProductManager
      categories={CATEGORIES}
      newProduct={<ProductForm categories={CATEGORIES} />}
      formClassName=""
    >
      <ProductListSection>
        {products.map(({ id, name }) => (
          <ProductRowActions key={id} id={id} name={name} />
        ))}
      </ProductListSection>
    </ProductManager>
  );
}

const getButton = (name: string) => screen.getByRole('button', { name });
const click = (name: string) => userEvent.click(getButton(name));
/** Só o do formulário visível: o cadastro fica escondido durante a edição. */
const getName = () => screen.getByRole('textbox', { name: 'Nome' });
const getListTitle = () => screen.getByRole('heading', { name: 'Produtos' });
const getList = () => screen.getByRole('region', { name: 'Produtos' });
const findForm = (name: string) => screen.findByRole('form', { name });
const getDialog = () => screen.getByRole<HTMLDialogElement>('dialog');

async function edit(name: string) {
  await click(`Editar ${name}`);
  await findForm('Editar produto');
}

function expectLocked(isLocked: boolean) {
  ['Editar', 'Excluir'].forEach((action) =>
    ['Camiseta', 'Vestido'].forEach((name) =>
      expect(getButton(`${action} ${name}`)).toHaveAttribute(
        'aria-disabled',
        String(isLocked),
      ),
    ),
  );
}

beforeEach(() => {
  mockDialog();
  history.replaceState(null, '', '/admin/produtos');
  vi.mocked(openProduct).mockImplementation(async (id) => ({
    status: 'success',
    product: id === SHIRT.id ? SHIRT : DRESS,
    images: [buildImage({ storageKey: `${id}.webp` })],
  }));
  vi.mocked(editProduct).mockResolvedValue({ status: 'success' });
  vi.mocked(removeProduct).mockResolvedValue({ status: 'success' });
  renderWithToaster(<Screen />);
});

describe('editing', () => {
  it('should open the product, telling it and blocking the list meanwhile', async () => {
    const { promise, resolve } = createDeferred<OpenResult>();
    vi.mocked(openProduct).mockReturnValue(promise);
    expectLocked(false);

    await click('Editar Camiseta');

    const message = await within(getList()).findByText('Abrindo Camiseta...');
    // Lido em voz alta quando muda
    expect(message).toHaveAttribute('aria-live', 'polite');
    expectLocked(true);
    await click('Editar Vestido');
    await click('Excluir Vestido');
    expect(openProduct).toHaveBeenCalledExactlyOnceWith(SHIRT.id);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await act(async () =>
      resolve({
        status: 'success',
        product: { ...SHIRT, name: 'Camiseta nova' },
        images: [buildImage({ storageKey: 'azul.webp' })],
      }),
    );

    await findForm('Editar produto');
    // O que a API tem agora, e não o que a lista mostrava
    expect(getName()).toHaveValue('Camiseta nova');
    expect(getName()).toHaveFocus();
    expect(getPreviewPhotos()).toEqual(['/uploads/azul.webp']);
    expect(message).toBeEmptyDOMElement();
    expectLocked(false);
  });

  it('should keep the draft of a new product during the edition', async () => {
    await userEvent.type(getName(), 'Rascunho');

    await edit('Camiseta');
    expect(
      screen.queryByRole('form', { name: 'Novo produto' }),
    ).not.toBeInTheDocument();
    expect(getName()).toHaveValue('Camiseta');
    await userEvent.type(getName(), ' azul');
    await click('Cancelar');

    await findForm('Novo produto');
    expect(getName()).toHaveValue('Rascunho');
    expect(
      screen.queryByRole('form', { name: 'Editar produto' }),
    ).not.toBeInTheDocument();
    expect(editProduct).not.toHaveBeenCalled();
    // Volta para onde estava na lista
    expect(getButton('Editar Camiseta')).toHaveFocus();
  });

  it('should go back to the open product, without losing what was typed', async () => {
    await edit('Camiseta');
    await userEvent.type(getName(), ' azul');

    await click('Editar Camiseta');

    expect(getName()).toHaveFocus();
    expect(getName()).toHaveValue('Camiseta azul');
    expect(openProduct).toHaveBeenCalledTimes(1);
  });

  it('should replace the open product with another one', async () => {
    await edit('Camiseta');
    await userEvent.type(getName(), ' azul');

    await click('Editar Vestido');

    await waitFor(() => expect(getName()).toHaveValue('Vestido'));
    expect(getName()).toHaveFocus();
    expect(getPreviewPhotos()).toEqual([`/uploads/${DRESS.id}.webp`]);
  });

  it.each<[string, () => Promise<OpenResult>, string]>([
    [
      'the API fails',
      async () => ({ status: 'failed', message: 'Fora do ar' }),
      'Não foi possível abrir Camiseta. Fora do ar',
    ],
    [
      'the site does not answer',
      () => Promise.reject(new Error('Failed to fetch')),
      `Não foi possível abrir Camiseta. ${OFFLINE}`,
    ],
    [
      'the product is gone',
      async () => ({ status: 'not-found' }),
      'Camiseta não existe mais. A lista foi atualizada.',
    ],
  ])('should explain above the list when %s', async (_, respond, text) => {
    vi.mocked(openProduct).mockImplementationOnce(respond);

    await click('Editar Camiseta');

    const message = await within(getList()).findByText(text);
    expect(screen.getByRole('form', { name: 'Novo produto' })).toBeVisible();
    expectLocked(false);

    // Outra tentativa apaga a mensagem
    await edit('Vestido');
    expect(message).toBeEmptyDOMElement();
  });

  it('should save, blocking the list meanwhile, and go to the new list', async () => {
    const { promise, resolve } = createDeferred<EditResult>();
    vi.mocked(editProduct).mockReturnValue(promise);
    await userEvent.type(getName(), 'Rascunho');
    await edit('Camiseta');

    await click('Salvar alterações');

    await waitFor(() => expectLocked(true));
    await click('Editar Vestido');
    await click('Excluir Vestido');
    expect(openProduct).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await act(async () => resolve({ status: 'success' }));

    await findForm('Novo produto');
    expect(getToastTexts()).toEqual(['Camiseta foi atualizado.']);
    expect(getName()).toHaveValue('Rascunho');
    expect(getListTitle()).toHaveFocus();
    expectLocked(false);
  });

  it('should unlock the list when the save fails', async () => {
    vi.mocked(editProduct).mockResolvedValue({
      status: 'failed',
      message: 'Fora do ar',
    });
    await edit('Camiseta');

    await click('Salvar alterações');

    expect(await screen.findByText('Fora do ar')).toBeInTheDocument();
    expect(
      screen.getByRole('form', { name: 'Editar produto' }),
    ).toBeInTheDocument();
    expectLocked(false);
  });

  it('should close when someone else deleted the product', async () => {
    vi.mocked(editProduct).mockImplementation(async () => {
      refresh([DRESS]);
      return { status: 'not-found' };
    });
    await edit('Camiseta');

    await click('Salvar alterações');

    expect(
      await within(getList()).findByText(
        'Camiseta não existe mais. A lista foi atualizada.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('form', { name: 'Novo produto' }),
    ).toBeInTheDocument();
    expect(getListTitle()).toHaveFocus();
    expect(getToasts()).toEqual([]);
  });
});

describe('deleting', () => {
  const confirm = () => click('Excluir produto');

  it('should ask first, with the focus on the safe option', async () => {
    await click('Excluir Camiseta');

    expect(getDialog()).toHaveAccessibleName('Excluir Camiseta?');
    expect(getDialog()).toHaveAccessibleDescription(/Não dá para desfazer/);
    expect(getButton('Cancelar')).toHaveFocus();
    expect(removeProduct).not.toHaveBeenCalled();
  });

  it.each([
    ['the button', () => click('Cancelar')],
    ['Esc', async () => act(async () => pressEscape(getDialog()))],
  ])('should give up with %s, deleting nothing', async (_, giveUp) => {
    await click('Excluir Camiseta');

    await giveUp();

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(getButton('Excluir Camiseta')).toHaveFocus();
    expect(removeProduct).not.toHaveBeenCalled();

    // Pode ser aberta de novo, para outro produto
    await click('Excluir Vestido');
    expect(getDialog()).toHaveAccessibleName('Excluir Vestido?');
  });

  it('should delete once, staying open until it is done', async () => {
    const { promise, resolve } = createDeferred<SaveResult>();
    vi.mocked(removeProduct).mockReturnValue(promise);
    await click('Excluir Camiseta');
    await confirm();

    const button = await screen.findByRole('button', { name: 'Excluindo...' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(button);
    await click('Cancelar');
    await act(async () => pressEscape(getDialog()));
    expect(getDialog()).toBeInTheDocument();
    expect(removeProduct).toHaveBeenCalledExactlyOnceWith(SHIRT.id);

    await act(async () => {
      refresh([DRESS]);
      resolve({ status: 'success' });
    });

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(getToastTexts()).toEqual(['Camiseta foi excluído.']);
    // O botão usado sumiu junto com o produto
    expect(getListTitle()).toHaveFocus();
    expect(getButton('Editar Vestido')).toHaveAttribute(
      'aria-disabled',
      'false',
    );
  });

  it.each<[string, () => Promise<SaveResult>, string]>([
    [
      'the API refuses',
      async () => ({ status: 'failed', message: 'Fora do ar' }),
      'O produto não foi excluído. Fora do ar',
    ],
    [
      'the site does not answer',
      () => Promise.reject(new Error('Failed to fetch')),
      `O produto não foi excluído. ${OFFLINE}`,
    ],
  ])('should explain in the dialog when %s', async (_, respond, text) => {
    vi.mocked(removeProduct).mockImplementationOnce(respond);
    await click('Excluir Camiseta');

    await confirm();

    const status = within(getDialog()).getByRole('status');
    await waitFor(() => expect(status).toHaveTextContent(text));
    expect(getToasts()).toEqual([]);

    // A falha não passa para a próxima exclusão
    await click('Cancelar');
    await click('Excluir Vestido');
    expect(within(getDialog()).getByRole('status')).toBeEmptyDOMElement();

    await confirm();
    await waitFor(() =>
      expect(getToastTexts()).toEqual(['Vestido foi excluído.']),
    );
    expect(removeProduct).toHaveBeenLastCalledWith(DRESS.id);
  });

  it('should tell when the product was already gone', async () => {
    vi.mocked(removeProduct).mockResolvedValue({ status: 'not-found' });
    await click('Excluir Camiseta');

    await confirm();

    expect(
      await within(getList()).findByText(
        'Camiseta não existe mais. A lista foi atualizada.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(getListTitle()).toHaveFocus();
    expect(getToasts()).toEqual([]);
  });

  it('should close the edition of the deleted product', async () => {
    await userEvent.type(getName(), 'Rascunho');
    await edit('Camiseta');
    await click('Excluir Camiseta');

    await confirm();

    await findForm('Novo produto');
    expect(getName()).toHaveValue('Rascunho');
    expect(
      screen.queryByRole('form', { name: 'Editar produto' }),
    ).not.toBeInTheDocument();
  });

  it('should keep the edition of another product', async () => {
    await edit('Camiseta');
    await userEvent.type(getName(), ' azul');
    await click('Excluir Vestido');

    await confirm();

    await waitFor(() => expect(getToasts()).toHaveLength(1));
    expect(getName()).toHaveValue('Camiseta azul');
  });
});
