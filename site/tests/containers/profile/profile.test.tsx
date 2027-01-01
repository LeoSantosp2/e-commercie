import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { startTransition, useEffect, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addAddress,
  editAddress,
  removeAddress,
  type ProfileResult,
} from '@/containers/profile/actions';
import { Profile } from '@/containers/profile/profile';
import type { Address } from '@/types/customer';

import { createDeferred } from '../../helpers/deferred';
import {
  buildAddress,
  buildCustomer,
  EMPTY_ADDRESS,
  uuid,
} from '../../helpers/factories';
import {
  getToasts,
  getToastTexts,
  renderWithToaster,
} from '../../helpers/toast';

vi.mock('@/containers/profile/actions');

const OFFLINE =
  'Não foi possível conectar ao servidor. Tente novamente mais tarde.';

const HOME = buildAddress({ id: uuid(301) });
const WORK = buildAddress({
  id: uuid(302),
  address: 'Avenida Paulista',
  number: 1000,
  complement: null,
  neighborhood: 'Bela Vista',
  zipCode: '01310100',
});
const HOME_TITLE = 'Rua das Flores, 123';
const WORK_TITLE = 'Avenida Paulista, 1000';
const HOME_VALUES = {
  address: 'Rua das Flores',
  number: '123',
  complement: 'Apto 45',
  neighborhood: 'Centro',
  zipCode: '01001-000',
  city: 'São Paulo',
  state: 'SP',
};

/** Os endereços do servidor. A página os recebe de novo com `refresh`. */
let saved: Address[];
let refresh: () => void;

function Screen() {
  const [addresses, setAddresses] = useState(saved);

  useEffect(() => {
    // Como o Next.js, que entrega a página nova junto com o resultado da action
    refresh = () => startTransition(() => setAddresses(saved));
  }, []);

  return <Profile customer={buildCustomer({ addresses })} />;
}

function open(...addresses: Address[]) {
  saved = addresses;
  renderWithToaster(<Screen />);
}

/** O endereço que o servidor guardaria a partir do formulário. */
function toSaved(id: string, input: unknown) {
  const { number, zipCode, ...texts } = input as typeof HOME_VALUES;

  return buildAddress({
    ...texts,
    id,
    number: Number(number),
    zipCode: zipCode.replace('-', ''),
  });
}

const getButton = (name: string) => screen.getByRole('button', { name });
const click = (name: string) => userEvent.click(getButton(name));
const getTitle = () => screen.getByRole('heading', { level: 1 });
const getList = () => within(screen.getByRole('region', { name: 'Endereços' }));
const getTitles = () =>
  getList()
    .queryAllByRole('heading', { level: 3 })
    .map(({ textContent }) => textContent);
/** A mensagem da página. As dos formulários vêm depois dela. */
const getMessage = () => screen.getAllByRole('status')[0];

/** O resultado de uma action chega em uma transição, depois do clique. */
const waitForMessage = (text: string) =>
  waitFor(() => expect(getMessage()).toHaveTextContent(text));
const waitForToast = (text: string) =>
  waitFor(() => expect(getToastTexts()).toEqual([text]));

const getForm = () =>
  within(screen.getByRole('form', { name: /^(Novo|Editar) endereço$/ }));
const queryForm = () =>
  screen.queryByRole('form', { name: /^(Novo|Editar) endereço$/ });
const getField = (label: string | RegExp) => getForm().getByLabelText(label);

async function fill(values: Record<string, string>) {
  for (const [label, text] of Object.entries(values)) {
    await userEvent.clear(getField(label));
    await userEvent.type(getField(label), text);
  }
}

async function fillNew() {
  await fill({
    Endereço: 'Rua Nova',
    Número: '10a',
    Bairro: 'Jardim',
    CEP: '04001001',
    Cidade: 'Campinas',
  });
  await userEvent.selectOptions(getField('Estado'), 'SP');
}

beforeEach(() => {
  // O jsdom não tem layout, então não implementa a rolagem
  Element.prototype.scrollIntoView = vi.fn();

  vi.mocked(addAddress).mockImplementation(async (input) => {
    saved = [...saved, toSaved(uuid(350), input)];
    refresh();
    return { status: 'success' };
  });
  vi.mocked(editAddress).mockImplementation(async (id, input) => {
    saved = saved.map((address) =>
      address.id === id ? toSaved(address.id, input) : address,
    );
    refresh();
    return { status: 'success' };
  });
  vi.mocked(removeAddress).mockImplementation(async (id) => {
    saved = saved.filter((address) => address.id !== id);
    refresh();
    return { status: 'success' };
  });
});

/** Excluído em outra aba: a página volta sem ele. */
async function loseAddress(id: unknown): Promise<ProfileResult> {
  saved = saved.filter((address) => address.id !== id);
  refresh();
  return { status: 'not-found', message: 'Endereço não encontrado' };
}

describe('list', () => {
  it('should show the data of each address, in order', () => {
    open(HOME, WORK);

    const [home, work, add] = getList().getAllByRole('listitem');
    expect(home).toHaveTextContent(
      `${HOME_TITLE}Apto 45CentroSão Paulo, SPCEP 01001-000`,
    );
    expect(work).toHaveTextContent(
      `${WORK_TITLE}Bela VistaSão Paulo, SPCEP 01310-100`,
    );
    expect(add).toHaveTextContent(/^Adicionar endereço$/);
  });

  it('should show only what exists of an incomplete address', () => {
    open(buildAddress({ ...EMPTY_ADDRESS, city: 'Recife' }));

    expect(getTitles()).toEqual(['Endereço incompleto']);
    const [item] = getList().getAllByRole('listitem');
    expect(item).toHaveTextContent(/^Endereço incompletoRecifeEditarExcluir$/);
  });

  it('should show the personal data next to the addresses', () => {
    open();

    const data = within(screen.getByRole('region', { name: 'Dados pessoais' }));
    expect(data.getByLabelText('Nome')).toHaveValue('Maria Silva');
    expect(getTitles()).toEqual([]);
    expect(getButton('Adicionar endereço')).toBeInTheDocument();
  });
});

describe('new address', () => {
  beforeEach(async () => {
    open(HOME);
    await click('Adicionar endereço');
  });

  it('should open an empty form, ready to type', () => {
    expect(getTitles()).toEqual([HOME_TITLE, 'Novo endereço']);
    expect(getField('Endereço')).toHaveFocus();
    getForm()
      .getAllByRole('textbox')
      .forEach((field) => expect(field).toHaveValue(''));
    expect(getField('Estado')).toHaveValue('');
    expect(getField('Estado')).toBeRequired();
    expect(getField('Complemento (opcional)')).not.toBeRequired();
    expect(
      screen.queryByRole('button', { name: 'Adicionar endereço' }),
    ).not.toBeInTheDocument();
  });

  it('should add it and return the focus to the button', async () => {
    await fillNew();
    await click('Salvar endereço');

    await waitForToast('Rua Nova, 10 foi adicionado.');
    expect(addAddress).toHaveBeenCalledExactlyOnceWith({
      address: 'Rua Nova',
      number: '10',
      complement: '',
      neighborhood: 'Jardim',
      zipCode: '04001-001',
      city: 'Campinas',
      state: 'SP',
    });
    expect(getTitles()).toEqual([HOME_TITLE, 'Rua Nova, 10']);
    await waitFor(() => expect(getButton('Adicionar endereço')).toHaveFocus());
    expect(getMessage()).toBeEmptyDOMElement();
  });

  // Como nas categorias, cujo aviso usa o nome sem os espaços
  it('should name it in the message without the spaces around', async () => {
    await fillNew();
    await fill({ Endereço: 'Rua Nova ' });
    await click('Salvar endereço');

    await waitFor(() => expect(getToasts()).toHaveLength(1));
    expect(getToastTexts()).toEqual(['Rua Nova, 10 foi adicionado.']);
  });

  it('should describe the invalid fields and focus the first', async () => {
    await fill({ Endereço: 'Rua Nova', Número: '0' });

    await click('Salvar endereço');

    expect(getField('Endereço')).toHaveAttribute('aria-invalid', 'false');
    expect(getField('Número')).toHaveAccessibleDescription('Digite o número.');
    expect(getField('Número')).toHaveFocus();
    expect(getField('Complemento (opcional)')).toHaveAttribute(
      'aria-invalid',
      'false',
    );
    expect(getField('Estado')).toHaveAccessibleDescription('Escolha.');
    expect(getField('Estado')).toHaveAttribute('aria-invalid', 'true');
    expect(addAddress).not.toHaveBeenCalled();
  });

  it('should focus the state when only it is missing', async () => {
    await fillNew();
    await userEvent.selectOptions(getField('Estado'), '');

    await click('Salvar endereço');
    expect(getField('Estado')).toHaveFocus();

    await userEvent.selectOptions(getField('Estado'), 'RJ');
    expect(getField('Estado')).toHaveAttribute('aria-invalid', 'false');
  });

  it('should discard it with Cancelar', async () => {
    await fill({ Endereço: 'Rua Nova' });

    await click('Cancelar');

    expect(queryForm()).not.toBeInTheDocument();
    expect(addAddress).not.toHaveBeenCalled();
    expect(getButton('Adicionar endereço')).toHaveFocus();

    await click('Adicionar endereço');
    expect(getField('Endereço')).toHaveValue('');
  });

  it('should show the refusal of the API on the field until it changes', async () => {
    vi.mocked(addAddress).mockResolvedValue({
      status: 'invalid',
      errors: { zipCode: 'O CEP tem 8 números.' },
    });
    await fillNew();

    await click('Salvar endereço');

    await waitFor(() =>
      expect(getField('CEP')).toHaveAccessibleDescription(
        'O CEP tem 8 números.',
      ),
    );
    expect(getField('CEP')).toHaveFocus();
    expect(getToasts()).toEqual([]);

    await fill({ CEP: '04001002' });
    expect(getField('CEP')).toHaveAttribute('aria-invalid', 'false');
  });

  it.each<[string, () => Promise<ProfileResult>, string]>([
    [
      'the API fails',
      async () => ({ status: 'failed', message: 'Fora do ar' }),
      'Fora do ar',
    ],
    [
      'the route is not found',
      async () => ({ status: 'not-found', message: 'Não encontrado' }),
      'Não encontrado',
    ],
    ['the site does not answer', () => Promise.reject(new Error()), OFFLINE],
  ])('should keep what was typed when %s', async (_, respond, message) => {
    vi.mocked(addAddress).mockImplementationOnce(respond);
    await fillNew();

    await click('Salvar endereço');

    await waitFor(() =>
      expect(getForm().getByRole('status')).toHaveTextContent(message),
    );
    expect(getField('Endereço')).toHaveValue('Rua Nova');
    expect(getField('CEP')).toHaveValue('04001-001');
    expect(getField('Estado')).toHaveValue('SP');
    expect(getToasts()).toEqual([]);

    await click('Salvar endereço');
    await waitForToast('Rua Nova, 10 foi adicionado.');
  });

  it('should block the form and the other buttons while sending', async () => {
    const { promise, resolve } = createDeferred<ProfileResult>();
    vi.mocked(addAddress).mockReturnValue(promise);
    await fillNew();
    await click('Salvar endereço');

    expect(getButton('Salvando...')).toHaveAttribute('aria-disabled', 'true');
    expect(getButton('Cancelar')).toBeDisabled();
    for (const name of [
      `Editar endereço ${HOME_TITLE}`,
      `Excluir endereço ${HOME_TITLE}`,
    ]) {
      expect(getButton(name)).toHaveAttribute('aria-disabled', 'true');
      await click(name);
    }
    await click('Salvando...');
    await userEvent.type(getField('Endereço'), 'x');
    await userEvent.selectOptions(getField('Estado'), 'RJ');

    expect(addAddress).toHaveBeenCalledTimes(1);
    expect(removeAddress).not.toHaveBeenCalled();
    expect(getTitles()).toEqual([HOME_TITLE, 'Novo endereço']);
    expect(getField('Endereço')).toHaveValue('Rua Nova');
    expect(getField('Estado')).toHaveValue('SP');

    await act(async () => resolve({ status: 'failed', message: 'Falhou' }));
    expect(getButton(`Editar endereço ${HOME_TITLE}`)).toHaveAttribute(
      'aria-disabled',
      'false',
    );
  });
});

describe('edition', () => {
  beforeEach(async () => {
    open(HOME, WORK);
    await click(`Editar endereço ${HOME_TITLE}`);
  });

  it('should start with the current data', () => {
    expect(getTitles()).toEqual(['Editar endereço', WORK_TITLE]);
    expect(getField('Endereço')).toHaveFocus();
    expect(getField('Endereço')).toHaveValue('Rua das Flores');
    expect(getField('Número')).toHaveValue('123');
    expect(getField('Complemento (opcional)')).toHaveValue('Apto 45');
    expect(getField('Bairro')).toHaveValue('Centro');
    expect(getField('CEP')).toHaveValue('01001-000');
    expect(getField('Cidade')).toHaveValue('São Paulo');
    expect(getField('Estado')).toHaveValue('SP');
  });

  // Os outros campos com máscara estão em personal-data-form.test.tsx
  it('should pass the hyphen of the CEP with Delete', async () => {
    const field = getForm().getByLabelText<HTMLInputElement>('CEP');
    await userEvent.click(field);
    // 01001|-000
    field.setSelectionRange(5, 5);

    await userEvent.keyboard('{Delete}');
    expect(field).toHaveValue('01001-000');
    expect(field.selectionStart).toBe(6);

    await userEvent.keyboard('{Delete}');
    expect(field).toHaveValue('01001-00');
    expect(field.selectionStart).toBe(6);
  });

  it('should save and return the focus to the address', async () => {
    await fill({ Número: '200' });
    await userEvent.clear(getField('Complemento (opcional)'));
    await click('Salvar endereço');

    await waitForToast('Rua das Flores, 200 foi atualizado.');
    expect(editAddress).toHaveBeenCalledExactlyOnceWith(HOME.id, {
      ...HOME_VALUES,
      number: '200',
      complement: '',
    });
    expect(addAddress).not.toHaveBeenCalled();
    expect(getTitles()).toEqual(['Rua das Flores, 200', WORK_TITLE]);
    await waitFor(() =>
      expect(getButton('Editar endereço Rua das Flores, 200')).toHaveFocus(),
    );
  });

  it('should discard the changes with Cancelar', async () => {
    await fill({ Número: '200' });

    await click('Cancelar');

    expect(editAddress).not.toHaveBeenCalled();
    expect(getTitles()).toEqual([HOME_TITLE, WORK_TITLE]);
    expect(getButton(`Editar endereço ${HOME_TITLE}`)).toHaveFocus();
  });

  it('should open one form at a time', async () => {
    await click(`Editar endereço ${WORK_TITLE}`);

    expect(getTitles()).toEqual([HOME_TITLE, 'Editar endereço']);
    expect(getField('Endereço')).toHaveValue('Avenida Paulista');

    await click('Adicionar endereço');
    expect(getTitles()).toEqual([HOME_TITLE, WORK_TITLE, 'Novo endereço']);
  });

  it('should say when it was deleted elsewhere', async () => {
    vi.mocked(editAddress).mockImplementation(loseAddress);

    await click('Salvar endereço');

    await waitForMessage(
      `${HOME_TITLE} não existe mais. A lista foi atualizada.`,
    );
    expect(getTitles()).toEqual([WORK_TITLE]);
    expect(
      screen.queryByRole('button', { name: 'Desfazer' }),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(getTitle()).toHaveFocus());
    expect(getToasts()).toEqual([]);
  });
});

describe('deletion', () => {
  const remove = () => click(`Excluir endereço ${HOME_TITLE}`);
  const queryUndo = () => screen.queryByRole('button', { name: 'Desfazer' });
  /** Exclui e espera a tela mudar, para o próximo passo partir dela. */
  async function removeAndWait() {
    await remove();
    await waitForMessage(`${HOME_TITLE} foi excluído.`);
    await waitFor(() => expect(getTitle()).toHaveFocus());
  }

  beforeEach(() => {
    open(HOME, WORK);
  });

  it('should remove it and offer to undo, on the page', async () => {
    await removeAndWait();

    expect(removeAddress).toHaveBeenCalledExactlyOnceWith(HOME.id);
    expect(getTitles()).toEqual([WORK_TITLE]);
    expect(queryUndo()).toBeInTheDocument();
    expect(getToasts()).toEqual([]);
    // A mensagem fica no topo, e o endereço podia estar bem abaixo
    expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts).toContain(
      getMessage(),
    );
  });

  it('should say when it was already deleted elsewhere', async () => {
    vi.mocked(removeAddress).mockImplementation(loseAddress);

    await remove();

    await waitForMessage(
      `${HOME_TITLE} não existe mais. A lista foi atualizada.`,
    );
    expect(getTitles()).toEqual([WORK_TITLE]);
    expect(queryUndo()).not.toBeInTheDocument();
    await waitFor(() => expect(getTitle()).toHaveFocus());
  });

  it.each<[string, () => Promise<ProfileResult>, string]>([
    [
      'the API fails',
      async () => ({ status: 'failed', message: 'Fora do ar' }),
      'Fora do ar',
    ],
    ['the site does not answer', () => Promise.reject(new Error()), OFFLINE],
  ])('should keep it when %s', async (_, respond, message) => {
    vi.mocked(removeAddress).mockImplementation(respond);

    await remove();

    await waitForMessage(`${HOME_TITLE} não foi excluído. ${message}`);
    expect(getTitles()).toEqual([HOME_TITLE, WORK_TITLE]);
    expect(queryUndo()).not.toBeInTheDocument();
    expect(getButton(`Excluir endereço ${HOME_TITLE}`)).toHaveFocus();
  });

  it('should block the other buttons while deleting', async () => {
    const { promise, resolve } = createDeferred<ProfileResult>();
    vi.mocked(removeAddress).mockReturnValue(promise);
    await remove();

    for (const name of [
      `Excluir endereço ${HOME_TITLE}`,
      `Excluir endereço ${WORK_TITLE}`,
      `Editar endereço ${WORK_TITLE}`,
      'Adicionar endereço',
    ]) {
      expect(getButton(name)).toHaveAttribute('aria-disabled', 'true');
      await click(name);
    }

    expect(removeAddress).toHaveBeenCalledTimes(1);
    expect(queryForm()).not.toBeInTheDocument();

    await act(async () => resolve({ status: 'success' }));
    expect(getButton('Adicionar endereço')).toHaveAttribute(
      'aria-disabled',
      'false',
    );
  });

  it('should bring it back with undo, at the end of the list', async () => {
    await removeAndWait();

    await click('Desfazer');

    await waitForToast(`${HOME_TITLE} voltou para a lista.`);
    expect(addAddress).toHaveBeenCalledExactlyOnceWith(HOME_VALUES);
    await waitFor(() => expect(getMessage()).toBeEmptyDOMElement());
    expect(getTitles()).toEqual([WORK_TITLE, HOME_TITLE]);
    await waitFor(() => expect(getTitle()).toHaveFocus());
  });

  it('should undo only once', async () => {
    const { promise, resolve } = createDeferred<ProfileResult>();
    await removeAndWait();
    vi.mocked(addAddress).mockReturnValue(promise);

    await click('Desfazer');
    await click('Desfazer');

    expect(getButton('Desfazer')).toHaveAttribute('aria-disabled', 'true');
    expect(addAddress).toHaveBeenCalledTimes(1);
    await act(async () => resolve({ status: 'success' }));
  });

  it.each<[string, () => Promise<ProfileResult>, string]>([
    [
      'the API fails',
      async () => ({ status: 'failed', message: 'Fora do ar' }),
      'Fora do ar',
    ],
    [
      'the API refuses a field',
      async () => ({ status: 'invalid', errors: { zipCode: 'Inválido' } }),
      '',
    ],
    ['the site does not answer', () => Promise.reject(new Error()), OFFLINE],
  ])('should allow undoing again when %s', async (_, respond, message) => {
    await removeAndWait();
    vi.mocked(addAddress).mockImplementationOnce(respond);

    await click('Desfazer');

    await waitForMessage(`${HOME_TITLE} não voltou para a lista. ${message}`);
    expect(getToasts()).toEqual([]);
    expect(getButton('Desfazer')).toHaveFocus();

    await click('Desfazer');
    await waitForToast(`${HOME_TITLE} voltou para a lista.`);
  });

  it.each([`Editar endereço ${WORK_TITLE}`, 'Adicionar endereço'])(
    'should clear the message with "%s"',
    async (name) => {
      await removeAndWait();

      await click(name);

      expect(getMessage()).toBeEmptyDOMElement();
    },
  );
});

describe('deletion of an incomplete address', () => {
  it.each([
    ['all data', EMPTY_ADDRESS, 'Endereço incompleto'],
    ['only the state', { state: null }, HOME_TITLE],
  ])('should not offer to undo without %s', async (_, missing, title) => {
    open(buildAddress(missing));

    await click(`Excluir endereço ${title}`);

    await waitForMessage(`${title} foi excluído.`);
    expect(
      screen.queryByRole('button', { name: 'Desfazer' }),
    ).not.toBeInTheDocument();
  });

  it('should offer to undo when only the complement is missing', async () => {
    open(buildAddress({ complement: null }));

    await click(`Excluir endereço ${HOME_TITLE}`);

    await waitForMessage(`${HOME_TITLE} foi excluído.`);
    expect(getButton('Desfazer')).toBeInTheDocument();
  });
});
