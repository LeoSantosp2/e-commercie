import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  savePersonalData,
  type ProfileResult,
} from '@/containers/profile/actions';
import { PersonalDataForm } from '@/containers/profile/personal-data-form';
import type { Customer } from '@/types/customer';

import { createDeferred } from '../../helpers/deferred';
import { buildCustomer } from '../../helpers/factories';
import {
  getToasts,
  getToastTexts,
  renderWithToaster,
} from '../../helpers/toast';

vi.mock('@/containers/profile/actions');

const INVALID_CPF = 'Confira o CPF. Os números não batem.';
const OFFLINE =
  'Não foi possível conectar ao servidor. Tente novamente mais tarde.';

const SAVED = {
  name: 'Maria Silva',
  cpf: '123.456.789-09',
  phoneNumber: '(11) 98765-4321',
  dateOfBirth: '20/05/1990',
};

const open = (changes?: Partial<Customer>) =>
  renderWithToaster(<PersonalDataForm customer={buildCustomer(changes)} />);

const getField = (label: string) =>
  screen.getByLabelText<HTMLInputElement>(label);
const getSubmit = () =>
  screen.getByRole('button', { name: /^(Salvar dados|Salvando\.\.\.)$/ });
const submit = () => userEvent.click(getSubmit());
const getStatus = () => screen.getByRole('status');

async function change(label: string, text: string) {
  await userEvent.clear(getField(label));
  if (text) await userEvent.type(getField(label), text);
}

/** Digita ou apaga com o cursor nessa posição, e devolve onde ele ficou. */
async function editAt(label: string, position: number, keys: string) {
  const field = getField(label);
  await userEvent.click(field);
  field.setSelectionRange(position, position);
  await userEvent.keyboard(keys);

  return field.selectionStart;
}

beforeEach(() => {
  vi.mocked(savePersonalData).mockResolvedValue({ status: 'success' });
});

describe('fields', () => {
  it('should start with the saved data, without errors', () => {
    open();

    expect(screen.getByRole('form')).toHaveAccessibleName('Dados pessoais');
    expect(getField('Nome')).toHaveValue(SAVED.name);
    expect(getField('CPF')).toHaveValue(SAVED.cpf);
    expect(getField('Telefone')).toHaveValue(SAVED.phoneNumber);
    expect(getField('Data de aniversário')).toHaveValue(SAVED.dateOfBirth);
    screen.getAllByRole('textbox').forEach((field) => {
      expect(field).toBeRequired();
      expect(field).toHaveAttribute('aria-invalid', 'false');
    });
  });

  it('should start empty where there is no data', () => {
    open({ cpf: null, phoneNumber: null, dateOfBirth: null });

    expect(getField('CPF')).toHaveValue('');
    expect(getField('Telefone')).toHaveValue('');
    expect(getField('Data de aniversário')).toHaveValue('');
  });

  it('should not send the data in the URL before hydration', () => {
    open();

    expect(screen.getByRole('form')).toHaveAttribute('method', 'post');
  });

  it('should format what is typed', async () => {
    open({ cpf: null, phoneNumber: null, dateOfBirth: null });

    await userEvent.type(getField('CPF'), '52998224725999');
    await userEvent.type(getField('Telefone'), '1133334444');
    await userEvent.type(getField('Data de aniversário'), '25a031990');

    expect(getField('CPF')).toHaveValue('529.982.247-25');
    expect(getField('Telefone')).toHaveValue('(11) 3333-4444');
    expect(getField('Data de aniversário')).toHaveValue('25/03/1990');
  });
});

describe('cursor', () => {
  beforeEach(() => {
    open({ cpf: '123456789' });
  });

  it('should stay after the digit typed in the middle', async () => {
    // 12|3.456.789
    const position = await editAt('CPF', 2, '0');

    expect(getField('CPF')).toHaveValue('120.345.678-9');
    expect(position).toBe(3);
  });

  it('should skip the separator added before the digit', async () => {
    // 123|.456.789
    const position = await editAt('CPF', 3, '0');

    expect(getField('CPF')).toHaveValue('123.045.678-9');
    expect(position).toBe(5);
  });

  it('should stay in place when a digit in the middle is deleted', async () => {
    // 123.4|56.789
    const position = await editAt('CPF', 5, '{Backspace}');

    expect(getField('CPF')).toHaveValue('123.567.89');
    expect(position).toBe(3);
  });

  it('should stay in place when a letter is refused', async () => {
    // 123.4|56.789
    const position = await editAt('CPF', 5, 'x');

    expect(getField('CPF')).toHaveValue('123.456.789');
    expect(position).toBe(5);
  });
});

describe('Delete', () => {
  beforeEach(() => {
    open({ cpf: '85427632549' });
  });

  /** Seleciona esse trecho, aperta Delete e devolve onde o cursor ficou. */
  async function deleteRange(label: string, start: number, end = start) {
    const field = getField(label);
    await userEvent.click(field);
    field.setSelectionRange(start, end);
    await userEvent.keyboard('{Delete}');
    expect(field.selectionEnd).toBe(field.selectionStart);

    return field.selectionStart;
  }

  it.each([
    // 854|.276.325-49
    ['CPF', 3, '854.276.325-49', 4, '854.763.254-9', 4],
    // 854.276.325|-49
    ['CPF', 11, '854.276.325-49', 12, '854.276.325-9', 12],
    // (11|) 98765-4321
    ['Telefone', 3, '(11) 98765-4321', 5, '(11) 8765-4321', 5],
    // |(11) 98765-4321
    ['Telefone', 0, '(11) 98765-4321', 1, '(19) 8765-4321', 1],
    // (11) 98765|-4321: com um dígito a menos, o hífen muda de lugar
    ['Telefone', 10, '(11) 98765-4321', 11, '(11) 9876-5321', 11],
    // 20|/05/1990
    ['Data de aniversário', 2, '20/05/1990', 3, '20/51/990', 3],
  ])(
    'should pass the separator of "%s" at %i, and then delete the digit',
    async (label, start, kept, skipped, value, position) => {
      await expect(deleteRange(label, start)).resolves.toBe(skipped);
      expect(getField(label)).toHaveValue(kept);

      await userEvent.keyboard('{Delete}');
      expect(getField(label)).toHaveValue(value);
      expect(getField(label).selectionStart).toBe(position);
    },
  );

  it('should let Backspace go back over the separator', async () => {
    // 854.|276.325-49
    const position = await editAt('CPF', 4, '{Backspace}');
    expect(getField('CPF')).toHaveValue('854.276.325-49');
    expect(position).toBe(3);

    await userEvent.keyboard('{Backspace}');
    expect(getField('CPF')).toHaveValue('852.763.254-9');
    expect(getField('CPF').selectionStart).toBe(2);
  });

  it('should delete a digit away from the separators', async () => {
    // 8|54.276.325-49
    await expect(deleteRange('CPF', 1)).resolves.toBe(1);

    expect(getField('CPF')).toHaveValue('842.763.254-9');
  });

  it.each([
    // 8[54.2]76.325-49
    ['across a separator', 1, 5, '876.325.49', 1],
    // 854.[276].325-49
    ['between separators', 4, 7, '854.325.49', 4],
    // 854.276.[325-49]
    ['until the end', 8, 14, '854.276', 7],
    ['of everything', 0, 14, '', 0],
  ])(
    'should delete only the selection %s',
    async (_, start, end, value, position) => {
      await expect(deleteRange('CPF', start, end)).resolves.toBe(position);

      expect(getField('CPF')).toHaveValue(value);
    },
  );

  it('should do nothing at the end of the value', async () => {
    await expect(deleteRange('CPF', 14)).resolves.toBe(14);

    expect(getField('CPF')).toHaveValue('854.276.325-49');
  });

  // O user-event não apaga palavras. O navegador decide o que sai, e avisa assim
  it.each([
    // 854.|276.325-49, sem o 276
    ['854..325-49', 4, '854.325.49', 4],
    // 854|.276.325-49, sem o resto
    ['854', 3, '854', 3],
  ])(
    'should format what Ctrl+Delete leaves: "%s"',
    (left, caret, value, position) => {
      const field = getField('CPF');
      // Por fora do React, como o navegador, para ele notar a mudança
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )?.set?.call(field, left);
      field.setSelectionRange(caret, caret);
      fireEvent(
        field,
        new InputEvent('input', {
          bubbles: true,
          inputType: 'deleteWordForward',
        }),
      );

      expect(field).toHaveValue(value);
      expect(field.selectionStart).toBe(position);
    },
  );
});

describe('phone with the country code', () => {
  beforeEach(() => {
    open({ phoneNumber: null });
  });

  it.each([
    [
      'pasted',
      async () => {
        await userEvent.click(getField('Telefone'));
        await userEvent.paste('+55 11 98765-4321');
      },
    ],
    ['typed', () => userEvent.type(getField('Telefone'), '+55 11 98765-4321')],
  ])('should save the right number when %s', async (_, enter) => {
    await enter();
    expect(getField('Telefone')).toHaveValue('(11) 98765-4321');

    await submit();

    expect(savePersonalData).toHaveBeenCalledExactlyOnceWith(SAVED);
  });
});

describe('validation', () => {
  it('should describe every invalid field and focus the first', async () => {
    open({ cpf: null, phoneNumber: null, dateOfBirth: null });

    await submit();

    expect(getField('Nome')).toHaveAttribute('aria-invalid', 'false');
    expect(getField('CPF')).toHaveAccessibleDescription(INVALID_CPF);
    expect(getField('CPF')).toHaveAttribute('aria-invalid', 'true');
    expect(getField('CPF')).toHaveFocus();
    expect(getField('Telefone')).toHaveAccessibleDescription(
      'Digite o telefone com DDD.',
    );
    expect(getField('Data de aniversário')).toHaveAccessibleDescription(
      'Digite uma data válida, como 25/03/1990.',
    );
    expect(savePersonalData).not.toHaveBeenCalled();
  });

  it('should show no errors before the first submit', async () => {
    open();

    await change('Nome', '');

    expect(getField('Nome')).toHaveAttribute('aria-invalid', 'false');
  });

  it('should clear the error when the field is corrected', async () => {
    open();
    await change('CPF', '11111111111');
    await submit();
    expect(getField('CPF')).toHaveAccessibleDescription(INVALID_CPF);

    await change('CPF', '52998224725');

    expect(getField('CPF')).toHaveAttribute('aria-invalid', 'false');
    await submit();
    expect(savePersonalData).toHaveBeenCalledExactlyOnceWith({
      ...SAVED,
      cpf: '529.982.247-25',
    });
  });

  // Como nos formulários de acesso e de produto
  it('should keep the error while the edited field is still invalid', async () => {
    open();
    await change('CPF', '11111111111');
    await submit();
    expect(getField('CPF')).toHaveAccessibleDescription(INVALID_CPF);

    await userEvent.type(getField('CPF'), '{Backspace}');

    expect(getField('CPF')).toHaveValue('111.111.111-1');
    expect(getField('CPF')).toHaveAttribute('aria-invalid', 'true');
    expect(getField('CPF')).toHaveAccessibleDescription(INVALID_CPF);
  });
});

describe('submit', () => {
  it('should save, show the message and keep the data on the screen', async () => {
    open();
    await change('Nome', 'Maria Souza');

    await submit();

    await waitFor(() => expect(getToastTexts()).toEqual(['Dados salvos.']));
    expect(savePersonalData).toHaveBeenCalledExactlyOnceWith({
      ...SAVED,
      name: 'Maria Souza',
    });
    expect(getField('Nome')).toHaveValue('Maria Souza');
    expect(getSubmit()).toHaveFocus();

    // Os erros voltam a aparecer só depois do próximo envio
    await change('Nome', '');
    expect(getField('Nome')).toHaveAttribute('aria-invalid', 'false');
  });

  it('should send it only once, without losing what is typed', async () => {
    const { promise, resolve } = createDeferred<ProfileResult>();
    vi.mocked(savePersonalData).mockReturnValue(promise);
    open();
    await submit();

    expect(getSubmit()).toHaveAccessibleName('Salvando...');
    expect(getSubmit()).toHaveAttribute('aria-disabled', 'true');
    await submit();
    await userEvent.type(getField('Nome'), 'x{Enter}');

    expect(savePersonalData).toHaveBeenCalledTimes(1);
    expect(getField('Nome')).toHaveValue(SAVED.name);

    await act(async () => resolve({ status: 'success' }));
    expect(getSubmit()).toHaveAccessibleName('Salvar dados');
    expect(getSubmit()).toHaveAttribute('aria-disabled', 'false');
  });

  it('should show the refusal of the API on the field until it changes', async () => {
    vi.mocked(savePersonalData).mockResolvedValue({
      status: 'invalid',
      errors: { cpf: 'CPF já cadastrado' },
    });
    open();

    await submit();

    await waitFor(() =>
      expect(getField('CPF')).toHaveAccessibleDescription('CPF já cadastrado'),
    );
    expect(getField('CPF')).toHaveFocus();
    expect(getField('CPF')).toHaveValue(SAVED.cpf);
    expect(getToasts()).toEqual([]);

    // Mudar outro campo não resolve a recusa
    await userEvent.type(getField('Nome'), 'a');
    expect(getField('CPF')).toHaveAccessibleDescription('CPF já cadastrado');

    await change('CPF', '52998224725');
    expect(getField('CPF')).toHaveAttribute('aria-invalid', 'false');
  });

  it.each<[string, () => Promise<ProfileResult>, string]>([
    [
      'the API fails',
      async () => ({ status: 'failed', message: 'Fora do ar' }),
      'Fora do ar',
    ],
    [
      'the customer no longer exists',
      async () => ({ status: 'not-found', message: 'Cliente não encontrado' }),
      'Cliente não encontrado',
    ],
    ['the site does not answer', () => Promise.reject(new Error()), OFFLINE],
  ])('should keep the data when %s', async (_, respond, message) => {
    vi.mocked(savePersonalData).mockImplementationOnce(respond);
    open();
    await change('Nome', 'Maria Souza');

    await submit();

    await waitFor(() => expect(getStatus()).toHaveTextContent(message));
    expect(getField('Nome')).toHaveValue('Maria Souza');
    expect(getToasts()).toEqual([]);

    await userEvent.type(getField('Nome'), 's');
    expect(getStatus()).toBeEmptyDOMElement();

    await submit();
    await waitFor(() => expect(getToastTexts()).toEqual(['Dados salvos.']));
  });
});
