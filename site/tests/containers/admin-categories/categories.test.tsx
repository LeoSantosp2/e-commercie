import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { startTransition, useEffect, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addCategory,
  removeCategory,
  renameCategory,
  type DeleteResult,
} from '@/containers/admin-categories/actions';
import { Categories } from '@/containers/admin-categories/categories';
import type { CategoryWithCount } from '@/containers/admin-categories/get-categories';
import type { SaveResult } from '@/utils/run-as-employee';

import { createDeferred } from '../../helpers/deferred';
import { buildCategory, uuid } from '../../helpers/factories';
import {
  getToasts,
  getToastTexts,
  renderWithToaster,
} from '../../helpers/toast';

vi.mock('@/containers/admin-categories/actions');

const EMPTY = 'Digite o nome da categoria.';
const TAKEN = 'Já existe uma categoria com esse nome.';
const OFFLINE =
  'Não foi possível conectar ao servidor. Tente novamente mais tarde.';

const build = (
  number: number,
  name: string,
  productCount: number | null = 0,
): CategoryWithCount => ({
  ...buildCategory({ id: uuid(number), name }),
  productCount,
});

/** As categorias do servidor. A página as recebe de novo com `refresh`. */
let saved: CategoryWithCount[];
let refresh: () => void;
/** Mostra a lista nova antes de a action terminar. */
let refreshEarly: () => void;

function Screen() {
  const [categories, setCategories] = useState(saved);

  useEffect(() => {
    // Como o Next.js, que entrega a página nova junto com o resultado da action
    refresh = () => startTransition(() => setCategories(saved));
    refreshEarly = () => setCategories(saved);
  }, []);

  return <Categories categories={categories} />;
}

function open(...categories: CategoryWithCount[]) {
  saved = categories;
  renderWithToaster(<Screen />);
}

const getButton = (name: string) => screen.getByRole('button', { name });
const getTitle = () => screen.getByRole('heading', { level: 1 });
const getNames = () =>
  screen
    .getAllByRole('heading', { level: 2 })
    .map(({ textContent }) => textContent);
/** A mensagem da página. As dos formulários vêm depois dela. */
const getMessage = () => screen.getAllByRole('status')[0];

/**
 * O resultado de uma action chega à tela em uma transição, depois que o clique
 * terminou. Verificar logo em seguida falharia em uma máquina ocupada.
 */
const waitForMessage = (text: string) =>
  waitFor(() => expect(getMessage()).toHaveTextContent(text));
const waitForToast = (text: string) =>
  waitFor(() => expect(getToastTexts()).toEqual([text]));

const getNewForm = () => screen.getByRole('form', { name: 'Nova categoria' });
const getNewName = () => within(getNewForm()).getByLabelText('Nome');
const getEditForm = () =>
  screen.getByRole('form', { name: 'Editar categoria' });
const getEditName = () => screen.getByLabelText('Nome da categoria');

async function changeName(name: string) {
  await userEvent.clear(getEditName());
  await userEvent.type(getEditName(), name);
}

beforeEach(() => {
  // O jsdom não tem layout, então não implementa a rolagem
  Element.prototype.scrollIntoView = vi.fn();

  vi.mocked(addCategory).mockImplementation(async (name) => {
    saved = [...saved, build(950, String(name).trim())];
    refresh();
    return { status: 'success' };
  });
  vi.mocked(renameCategory).mockImplementation(async (id, name) => {
    saved = saved.map((category) =>
      category.id === id
        ? { ...category, name: String(name).trim() }
        : category,
    );
    refresh();
    return { status: 'success' };
  });
  vi.mocked(removeCategory).mockImplementation(async (id) => {
    saved = saved.filter((category) => category.id !== id);
    refresh();
    return { status: 'success' };
  });
});

/** Outro funcionário excluiu a categoria: a página volta sem ela. */
async function loseCategory(id: unknown) {
  saved = saved.filter((category) => category.id !== id);
  refresh();
  return { status: 'not-found' } as const;
}

describe('list', () => {
  it('should show each category with its products', () => {
    open(
      build(1, 'Vazia', 0),
      build(2, 'Única', 1),
      build(3, 'Várias', 12),
      build(4, 'Sem contagem', null),
    );

    expect(screen.getByText('4 categorias')).toBeInTheDocument();
    expect(getNames()).toEqual([
      'Nova categoria',
      'Vazia',
      'Única',
      'Várias',
      'Sem contagem',
    ]);
    const texts = screen
      .getAllByRole('listitem')
      .slice(1)
      .map(({ textContent }) => textContent);
    expect(texts).toEqual([
      'VaziaNenhum produto',
      'Única1 produto',
      'Várias12 produtos',
      'Sem contagemQuantidade de produtos indisponível',
    ]);
  });

  it('should use the singular for one category', () => {
    open(build(1, 'Calças'));

    expect(screen.getByText('1 categoria')).toBeInTheDocument();
  });

  it('should offer the first category when there are none', async () => {
    open();
    expect(screen.getByText('Nenhuma categoria ainda')).toBeInTheDocument();

    await userEvent.type(getNewName(), 'Calças{Enter}');

    expect(await screen.findByText('1 categoria')).toBeInTheDocument();
    expect(getNames()).toEqual(['Nova categoria', 'Calças']);
  });
});

describe('new category', () => {
  beforeEach(() => {
    open(build(1, 'Calças'), build(2, 'Camisetas'));
  });

  it('should add it and be ready for the next one', async () => {
    await userEvent.type(getNewName(), ' Vestidos ');
    await userEvent.click(getButton('Cadastrar'));

    expect(addCategory).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(getNames()).toContain('Vestidos'));
    await waitForToast('Vestidos foi cadastrada.');
    expect(getMessage()).toBeEmptyDOMElement();
    expect(getNewName()).toHaveValue('');
    expect(getNewName()).toHaveFocus();
    expect(getNewName()).toHaveAttribute('aria-invalid', 'false');
  });

  it.each([
    ['', EMPTY],
    ['   ', EMPTY],
    [' calcas ', TAKEN],
  ])('should refuse "%s" without calling the server', async (name, error) => {
    if (name) await userEvent.type(getNewName(), name);
    expect(getNewName()).toHaveAttribute('aria-invalid', 'false');

    await userEvent.click(getButton('Cadastrar'));

    expect(getNewName()).toHaveAccessibleDescription(error);
    expect(getNewName()).toHaveAttribute('aria-invalid', 'true');
    expect(getNewName()).toHaveFocus();
    expect(addCategory).not.toHaveBeenCalled();

    await userEvent.type(getNewName(), 'novo');
    expect(getNewName()).toHaveAttribute('aria-invalid', 'false');
  });

  it('should keep the refusal of the server until the name changes', async () => {
    // Outro funcionário cadastrou o nome depois que a página foi aberta
    vi.mocked(addCategory).mockResolvedValue({
      status: 'invalid',
      errors: { name: TAKEN },
    });

    await userEvent.type(getNewName(), 'Vestidos');
    await userEvent.click(getButton('Cadastrar'));

    await waitFor(() =>
      expect(getNewName()).toHaveAccessibleDescription(TAKEN),
    );
    expect(getNewName()).toHaveValue('Vestidos');
    expect(getNewName()).toHaveFocus();
    expect(getToasts()).toEqual([]);

    await userEvent.type(getNewName(), 's');
    expect(getNewName()).toHaveAttribute('aria-invalid', 'false');
  });

  it.each([
    [
      'the API fails',
      async (): Promise<SaveResult> => ({
        status: 'failed',
        message: 'Fora do ar',
      }),
      'Fora do ar',
    ],
    ['the site does not answer', () => Promise.reject(new Error()), OFFLINE],
  ])('should keep the text when %s', async (_, respond, message) => {
    vi.mocked(addCategory).mockImplementationOnce(respond);

    await userEvent.type(getNewName(), 'Vestidos{Enter}');

    await waitFor(() =>
      expect(within(getNewForm()).getByRole('status')).toHaveTextContent(
        message,
      ),
    );
    expect(getNewName()).toHaveValue('Vestidos');
    expect(getToasts()).toEqual([]);

    await userEvent.click(getButton('Cadastrar'));
    await waitForToast('Vestidos foi cadastrada.');
    expect(within(getNewForm()).getByRole('status')).toBeEmptyDOMElement();
  });

  it('should send it only once', async () => {
    const { promise, resolve } = createDeferred<SaveResult>();
    vi.mocked(addCategory).mockReturnValue(promise);
    await userEvent.type(getNewName(), 'Vestidos{Enter}');

    expect(getButton('Cadastrando...')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await userEvent.click(getButton('Cadastrando...'));
    await userEvent.type(getNewName(), 'x{Enter}');

    expect(addCategory).toHaveBeenCalledExactlyOnceWith('Vestidos');
    // O texto não muda durante o envio, então nada digitado se perde
    expect(getNewName()).toHaveValue('Vestidos');

    // A lista pode já ter a própria categoria, que não é um nome repetido
    saved = [...saved, build(3, 'Vestidos')];
    act(() => refreshEarly());
    expect(getNames()).toContain('Vestidos');
    expect(getNewName()).toHaveAttribute('aria-invalid', 'false');

    await act(async () => resolve({ status: 'success' }));
    expect(getButton('Cadastrar')).toHaveAttribute('aria-disabled', 'false');
  });
});

describe('edition', () => {
  beforeEach(async () => {
    open(build(1, 'Calças', 3), build(2, 'Camisetas'));
    await userEvent.click(getButton('Editar Calças'));
  });

  it('should start with the current name, ready to type', () => {
    expect(getEditName()).toHaveValue('Calças');
    expect(getEditName()).toHaveFocus();
    expect(
      screen.queryByRole('heading', { name: 'Calças' }),
    ).not.toBeInTheDocument();
  });

  it('should rename and return the focus to the category', async () => {
    await changeName(' Jeans ');
    await userEvent.click(getButton('Salvar'));

    expect(renameCategory).toHaveBeenCalledExactlyOnceWith(uuid(1), ' Jeans ');
    await waitFor(() => expect(getButton('Editar Jeans')).toHaveFocus());
    expect(getNames()).toEqual(['Nova categoria', 'Jeans', 'Camisetas']);
    await waitForToast('Jeans foi atualizada.');
    expect(getMessage()).toBeEmptyDOMElement();
  });

  it('should accept its own name, but not the name of another', async () => {
    await changeName('camisetas{Enter}');
    expect(getEditName()).toHaveAccessibleDescription(TAKEN);
    expect(renameCategory).not.toHaveBeenCalled();

    await changeName('CALÇAS{Enter}');
    expect(renameCategory).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(getNames()).toContain('CALÇAS'));
  });

  it.each([
    ['Cancelar', () => userEvent.click(getButton('Cancelar'))],
    ['Escape', () => userEvent.keyboard('{Escape}')],
  ])('should discard the changes with %s', async (_, cancel) => {
    await changeName('Jeans');

    await cancel();

    expect(renameCategory).not.toHaveBeenCalled();
    expect(getNames()).toEqual(['Nova categoria', 'Calças', 'Camisetas']);
    expect(getButton('Editar Calças')).toHaveFocus();

    await userEvent.click(getButton('Editar Calças'));
    expect(getEditName()).toHaveValue('Calças');
  });

  it('should edit one category at a time', async () => {
    await userEvent.click(getButton('Editar Camisetas'));

    expect(getEditName()).toHaveValue('Camisetas');
    expect(getNames()).toEqual([
      'Nova categoria',
      'Calças',
      'Editar categoria',
    ]);
  });

  it('should keep the form open while sending and after a failure', async () => {
    const { promise, resolve } = createDeferred<SaveResult>();
    vi.mocked(renameCategory).mockReturnValue(promise);
    await changeName('Jeans{Enter}');

    expect(getButton('Salvando...')).toHaveAttribute('aria-disabled', 'true');
    expect(getButton('Cancelar')).toBeDisabled();
    await userEvent.keyboard('{Escape}{Enter}');
    expect(renameCategory).toHaveBeenCalledTimes(1);

    await act(async () => resolve({ status: 'failed', message: 'Falhou' }));

    expect(within(getEditForm()).getByRole('status')).toHaveTextContent(
      'Falhou',
    );
    expect(getEditName()).toHaveValue('Jeans');
    expect(getToasts()).toEqual([]);
  });

  it('should not close another category opened while sending', async () => {
    const { promise, resolve } = createDeferred<SaveResult>();
    vi.mocked(renameCategory).mockReturnValue(promise);
    await changeName('Jeans{Enter}');
    await userEvent.click(getButton('Editar Camisetas'));

    await act(async () => resolve({ status: 'success' }));

    expect(getEditName()).toHaveValue('Camisetas');
  });

  it('should say when another employee has deleted it', async () => {
    vi.mocked(renameCategory).mockImplementation(loseCategory);

    await changeName('Jeans{Enter}');

    await waitForMessage('Calças não existe mais. A lista foi atualizada.');
    expect(getNames()).toEqual(['Nova categoria', 'Camisetas']);
    await waitFor(() => expect(getTitle()).toHaveFocus());
    expect(getToasts()).toEqual([]);
  });
});

describe('deletion', () => {
  beforeEach(() => {
    open(build(1, 'Calças'), build(2, 'Camisetas'));
  });

  const remove = () => userEvent.click(getButton('Excluir Calças'));
  /** Exclui e espera a tela mudar, para o próximo passo partir dela. */
  async function removeAndWait() {
    await remove();
    await waitForMessage('Calças foi excluída.');
    await waitFor(() => expect(getTitle()).toHaveFocus());
  }
  const undo = () => userEvent.click(getButton('Desfazer'));
  const queryUndo = () => screen.queryByRole('button', { name: 'Desfazer' });

  it('should remove it and offer to undo, on the page', async () => {
    await removeAndWait();

    expect(removeCategory).toHaveBeenCalledExactlyOnceWith(uuid(1));
    expect(getNames()).toEqual(['Nova categoria', 'Camisetas']);
    expect(queryUndo()).toBeInTheDocument();
    expect(getToasts()).toEqual([]);
    // A mensagem fica no topo, e a categoria podia estar bem abaixo
    expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts).toContain(
      getMessage(),
    );
  });

  it.each([
    [1, 'Calças tem 1 produto. Mude a categoria dele antes de excluir.'],
    [3, 'Calças tem 3 produtos. Mude a categoria deles antes de excluir.'],
  ])(
    'should explain why it stays with %i product(s)',
    async (productCount, message) => {
      vi.mocked(removeCategory).mockResolvedValue({
        status: 'has-products',
        productCount,
      });

      await remove();

      await waitForMessage(message);
      expect(queryUndo()).not.toBeInTheDocument();
      expect(getNames()).toContain('Calças');
      expect(getButton('Excluir Calças')).toHaveFocus();
    },
  );

  it('should say when another employee has already deleted it', async () => {
    vi.mocked(removeCategory).mockImplementation(loseCategory);

    await remove();

    await waitForMessage('Calças não existe mais. A lista foi atualizada.');
    expect(queryUndo()).not.toBeInTheDocument();
    await waitFor(() => expect(getTitle()).toHaveFocus());
  });

  it.each([
    [
      async (): Promise<DeleteResult> => ({
        status: 'failed',
        message: 'Fora do ar',
      }),
      'Calças não foi excluída. Fora do ar',
    ],
    [() => Promise.reject(new Error()), `Calças não foi excluída. ${OFFLINE}`],
  ])('should keep it after a failure', async (respond, message) => {
    vi.mocked(removeCategory).mockImplementation(respond);

    await remove();

    await waitForMessage(message);
    expect(queryUndo()).not.toBeInTheDocument();
    expect(getNames()).toContain('Calças');
  });

  it('should make one deletion at a time', async () => {
    const { promise, resolve } = createDeferred<DeleteResult>();
    vi.mocked(removeCategory).mockReturnValue(promise);
    await remove();

    await remove();
    expect(getButton('Excluir Camisetas')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await userEvent.click(getButton('Excluir Camisetas'));

    expect(removeCategory).toHaveBeenCalledTimes(1);
    await act(async () => resolve({ status: 'success' }));
    expect(getButton('Excluir Camisetas')).toHaveAttribute(
      'aria-disabled',
      'false',
    );
  });

  it('should not offer to undo the previous one while deleting another', async () => {
    const { promise, resolve } = createDeferred<DeleteResult>();
    await removeAndWait();
    vi.mocked(removeCategory).mockReturnValue(promise);

    await userEvent.click(getButton('Excluir Camisetas'));

    expect(getMessage()).toBeEmptyDOMElement();
    await act(async () => resolve({ status: 'success' }));
    expect(getMessage()).toHaveTextContent('Camisetas foi excluída.');
  });

  it('should bring it back with undo', async () => {
    await removeAndWait();

    await undo();

    expect(addCategory).toHaveBeenCalledExactlyOnceWith('Calças');
    await waitForToast('Calças voltou para a lista.');
    await waitFor(() => expect(getMessage()).toBeEmptyDOMElement());
    expect(getNames()).toEqual(['Nova categoria', 'Camisetas', 'Calças']);
    await waitFor(() => expect(getTitle()).toHaveFocus());
  });

  it('should undo only once', async () => {
    const { promise, resolve } = createDeferred<SaveResult>();
    await removeAndWait();
    vi.mocked(addCategory).mockReturnValue(promise);

    await undo();
    await undo();

    expect(getButton('Desfazer')).toHaveAttribute('aria-disabled', 'true');
    expect(addCategory).toHaveBeenCalledTimes(1);
    await act(async () => resolve({ status: 'success' }));
  });

  it('should not insist on undoing when the name was taken', async () => {
    await removeAndWait();
    vi.mocked(addCategory).mockResolvedValue({
      status: 'invalid',
      errors: { name: TAKEN },
    });

    await undo();

    await waitForMessage(
      'Calças não voltou para a lista: já existe uma categoria com esse nome.',
    );
    expect(queryUndo()).not.toBeInTheDocument();
    await waitFor(() => expect(getTitle()).toHaveFocus());
    expect(getToasts()).toEqual([]);
  });

  it('should allow undoing again after a failure', async () => {
    await removeAndWait();
    vi.mocked(addCategory).mockRejectedValueOnce(new Error('offline'));

    await undo();

    await waitForMessage(`Calças não voltou para a lista. ${OFFLINE}`);
    expect(getToasts()).toEqual([]);
    expect(getButton('Desfazer')).toHaveFocus();

    await undo();
    await waitForToast('Calças voltou para a lista.');
  });

  it.each([
    ['editing', () => userEvent.click(getButton('Editar Camisetas'))],
    ['adding', () => userEvent.type(getNewName(), 'Vestidos{Enter}')],
  ])('should clear the message when %s another', async (_, act) => {
    await removeAndWait();

    await act();

    await waitFor(() => expect(getMessage()).toBeEmptyDOMElement());
  });
});
