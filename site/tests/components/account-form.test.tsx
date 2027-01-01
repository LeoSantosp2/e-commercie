import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { redirect } from 'next/navigation';
import { Component, Suspense, use, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AccountForm } from '@/components/account-form';
import { REGISTER_FIELDS } from '@/containers/register/register-fields';
import type { FormResult } from '@/utils/form-fields';

import { createDeferred } from '../helpers/deferred';
import { catchRedirect } from '../helpers/redirect';
import { getToasts, getToastTexts, renderWithToaster } from '../helpers/toast';

const TAKEN = 'E-mail já cadastrado';
const EMAIL_ERROR = 'Digite um email completo, como nome@exemplo.com.';
const PASSWORD_ERROR = 'Use pelo menos 8 caracteres.';
const CONFIRM_ERROR = 'Digite a mesma senha nos dois campos.';

const action = vi.fn<(data: FormData) => Promise<FormResult>>();

const getName = () => screen.getByLabelText('Nome');
const getEmail = () => screen.getByLabelText('Email');
const getPassword = () => screen.getByLabelText('Senha');
const getConfirm = () => screen.getByLabelText('Confirmar senha');
const getFields = () => [getName(), getEmail(), getPassword(), getConfirm()];
const getButton = (name: string) => screen.getByRole('button', { name });
// Sem CSS, o jsdom ignora o espaço antes do texto só para leitores de tela
const getVisibilityButton = (verb: string) =>
  screen.getByRole('button', { name: new RegExp(`^${verb}\\s*senha$`) });
const getStatus = () => screen.getByRole('status');
const submit = () => userEvent.click(getButton('Enviar'));

async function fillForm() {
  await userEvent.type(getName(), 'Maria Silva');
  await userEvent.type(getEmail(), 'maria@email.com');
  await userEvent.type(getPassword(), 'senha1234');
  await userEvent.type(getConfirm(), 'senha1234');
}

const renderForm = (onSuccess?: () => void) => (
  <AccountForm
    fields={REGISTER_FIELDS}
    action={action}
    submitLabel="Enviar"
    pendingLabel="Enviando..."
    successMessage="Deu certo."
    onSuccess={onSuccess}
  />
);

let view: ReturnType<typeof renderWithToaster>;

beforeEach(() => {
  view = renderWithToaster(renderForm());
});

describe('validation', () => {
  it('should announce every field as required, without an error', () => {
    getFields().forEach((field) => {
      expect(field).toBeRequired();
      expect(field).not.toHaveAttribute('aria-describedby');
    });
    expect(getEmail()).toHaveAttribute('type', 'email');
  });

  it('should not show errors before the first submit', async () => {
    await userEvent.type(getEmail(), 'maria');
    await userEvent.tab();

    expect(getEmail()).toHaveAttribute('aria-invalid', 'false');
    expect(screen.queryByText(EMAIL_ERROR)).not.toBeInTheDocument();
  });

  it('should describe every invalid field and focus the first', async () => {
    await submit();

    expect(getName()).toHaveFocus();
    expect(getName()).toHaveAccessibleDescription('Digite seu nome.');
    expect(getEmail()).toHaveAccessibleDescription(EMAIL_ERROR);
    expect(getPassword()).toHaveAccessibleDescription(PASSWORD_ERROR);
    expect(getConfirm()).toHaveAccessibleDescription(CONFIRM_ERROR);
    getFields().forEach((field) =>
      expect(field).toHaveAttribute('aria-invalid', 'true'),
    );
    expect(action).not.toHaveBeenCalled();
  });

  it('should skip the valid fields when moving the focus', async () => {
    await fillForm();
    await userEvent.type(getConfirm(), 'x');

    await submit();

    expect(getConfirm()).toHaveFocus();
    expect(getName()).toHaveAttribute('aria-invalid', 'false');
    expect(action).not.toHaveBeenCalled();
  });

  it('should update the errors while typing after the first submit', async () => {
    await submit();

    await userEvent.type(getPassword(), 'senha123');
    expect(screen.queryByText(PASSWORD_ERROR)).not.toBeInTheDocument();
    expect(screen.getByText(CONFIRM_ERROR)).toBeInTheDocument();

    await userEvent.type(getConfirm(), 'senha123');
    expect(screen.queryByText(CONFIRM_ERROR)).not.toBeInTheDocument();

    // Mudar a senha invalida a confirmação
    await userEvent.type(getPassword(), '4');
    expect(screen.getByText(CONFIRM_ERROR)).toBeInTheDocument();
  });
});

describe('submit', () => {
  it('should send the values, clear the form and show the message', async () => {
    action.mockResolvedValue({ status: 'success' });
    await fillForm();
    await userEvent.click(getVisibilityButton('Mostrar'));

    await submit();

    await waitFor(() => expect(getToastTexts()).toEqual(['Deu certo.']));
    expect(getStatus()).toBeEmptyDOMElement();
    expect(Object.fromEntries(action.mock.calls[0][0])).toEqual({
      name: 'Maria Silva',
      email: 'maria@email.com',
      password: 'senha1234',
      confirmPassword: 'senha1234',
    });
    getFields().forEach((field) => expect(field).toHaveValue(''));
    expect(getPassword()).toHaveAttribute('type', 'password');

    // Um novo preenchimento começa sem erros
    await userEvent.type(getName(), 'J');
    getFields().forEach((field) =>
      expect(field).toHaveAttribute('aria-invalid', 'false'),
    );
  });

  it('should make a single call while waiting, even with Enter', async () => {
    const { promise, resolve } = createDeferred<FormResult>();
    action.mockReturnValue(promise);
    await fillForm();

    await userEvent.dblClick(getButton('Enviar'));

    const button = getButton('Enviando...');
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveFocus();
    await userEvent.type(getConfirm(), '{Enter}');
    expect(action).toHaveBeenCalledTimes(1);

    await act(async () => resolve({ status: 'success' }));
    expect(getButton('Enviar')).toHaveAttribute('aria-disabled', 'false');
  });

  it('should not send the password in the URL before hydration', () => {
    expect(getPassword().closest('form')).toHaveAttribute('method', 'post');
  });
});

describe('failures', () => {
  it('should keep a refused email marked until it changes', async () => {
    action.mockResolvedValue({ status: 'invalid', errors: { email: TAKEN } });
    await fillForm();

    await submit();

    await waitFor(() => expect(getEmail()).toHaveAccessibleDescription(TAKEN));
    expect(getEmail()).toHaveFocus();
    expect(getEmail()).toHaveValue('maria@email.com');
    expect(getPassword()).toHaveValue('senha1234');

    await userEvent.type(getName(), ' Souza');
    expect(getEmail()).toHaveAccessibleDescription(TAKEN);

    await userEvent.type(getEmail(), '.br');
    expect(getEmail()).toHaveAttribute('aria-invalid', 'false');
    expect(screen.queryByText(TAKEN)).not.toBeInTheDocument();
  });

  it('should not mark an email that was corrected while waiting', async () => {
    const { promise, resolve } = createDeferred<FormResult>();
    action.mockReturnValue(promise);
    await fillForm();
    await submit();

    await userEvent.type(getEmail(), '.br');
    await act(async () =>
      resolve({ status: 'invalid', errors: { email: TAKEN } }),
    );

    // A recusa vale para o email enviado, e não para o que está no campo
    expect(getEmail()).toHaveValue('maria@email.com.br');
    expect(getEmail()).not.toHaveAccessibleDescription(TAKEN);
  });

  it('should show the message, keep the values and allow a retry', async () => {
    const message = 'Muitas tentativas. Tente novamente em 20 minutos';
    action.mockResolvedValueOnce({ status: 'failed', message });
    await fillForm();

    await submit();

    await waitFor(() => expect(getStatus()).toHaveTextContent(message));
    expect(getToasts()).toEqual([]);
    expect(getName()).toHaveValue('Maria Silva');
    expect(getEmail()).toHaveValue('maria@email.com');
    expect(getPassword()).toHaveValue('senha1234');
    expect(getConfirm()).toHaveValue('senha1234');

    action.mockResolvedValueOnce({ status: 'success' });
    await submit();
    await waitFor(() => expect(getToastTexts()).toEqual(['Deu certo.']));
    expect(getStatus()).toBeEmptyDOMElement();
  });

  it('should show the connection message when the action is rejected', async () => {
    action.mockRejectedValue(new Error('offline'));
    await fillForm();

    await submit();

    await waitFor(() =>
      expect(getStatus()).toHaveTextContent(
        'Não foi possível conectar ao servidor. Tente novamente mais tarde.',
      ),
    );
    expect(getToasts()).toEqual([]);
    expect(getEmail()).toHaveValue('maria@email.com');
  });
});

describe('redirect', () => {
  /** No site, é o Next.js que recebe o erro e abre a outra página. */
  class Boundary extends Component<{
    onError: (error: unknown) => void;
    children: React.ReactNode;
  }> {
    state = { hasError: false };

    static getDerivedStateFromError() {
      return { hasError: true };
    }

    componentDidCatch(error: unknown) {
      this.props.onError(error);
    }

    render() {
      return this.state.hasError ? 'Saiu da tela' : this.props.children;
    }
  }

  it('should reach Next.js instead of becoming a message', async () => {
    // O React registra todo erro que chega a um limite
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onError = vi.fn();
    action.mockImplementation(async () => redirect('/admin/login'));
    view.rerender(<Boundary onError={onError}>{renderForm()}</Boundary>);
    await fillForm();

    await submit();

    expect(await screen.findByText('Saiu da tela')).toBeInTheDocument();
    expect(onError).toHaveBeenCalledTimes(1);
    await expect(
      catchRedirect(Promise.reject(onError.mock.calls[0][0])),
    ).resolves.toMatchObject({ url: '/admin/login' });
    expect(getToasts()).toEqual([]);
  });
});

describe('message built from the values', () => {
  const successMessage = vi.fn<(values: Record<string, string>) => string>();
  const renderWithFunction = (onSuccess?: () => void) => (
    <AccountForm
      fields={REGISTER_FIELDS}
      action={action}
      submitLabel="Enviar"
      pendingLabel="Enviando..."
      successMessage={successMessage}
      onSuccess={onSuccess}
    />
  );

  beforeEach(() => {
    successMessage.mockImplementation(({ name }) => `Conta de ${name} criada.`);
  });

  it('should use what was sent, and not what was typed later', async () => {
    const { promise, resolve } = createDeferred<FormResult>();
    action.mockReturnValue(promise);
    view.rerender(renderWithFunction());
    await fillForm();
    await submit();
    await userEvent.type(getName(), ' Souza');

    await act(async () => resolve({ status: 'success' }));

    expect(getToastTexts()).toEqual([
      'Conta de Maria Silva criada. O que você mudou durante o envio não foi incluído.',
    ]);
  });

  it('should also be shown when leaving the page', async () => {
    const onSuccess = vi.fn();
    action.mockResolvedValue({ status: 'success' });
    view.rerender(renderWithFunction(onSuccess));
    await fillForm();

    await submit();

    await waitFor(() =>
      expect(getToastTexts()).toEqual(['Conta de Maria Silva criada.']),
    );
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });
});

describe('edits made while waiting', () => {
  async function submitAndWait() {
    const { promise, resolve } = createDeferred<FormResult>();
    action.mockReturnValue(promise);
    await fillForm();
    await submit();

    return (result: FormResult) => act(async () => resolve(result));
  }

  it('should ask to send again when the refused value has changed', async () => {
    const respond = await submitAndWait();
    await userEvent.type(getEmail(), '.br');

    await respond({ status: 'invalid', errors: { email: TAKEN } });

    expect(getStatus()).toHaveTextContent(
      'Você mudou os dados durante o envio. Envie de novo.',
    );
    expect(getToasts()).toEqual([]);
    expect(getEmail()).toHaveValue('maria@email.com.br');
    expect(getEmail()).toHaveAttribute('aria-invalid', 'false');
  });

  it('should still mark the refused field when another one changed', async () => {
    const respond = await submitAndWait();
    await userEvent.type(getName(), ' Souza');

    await respond({ status: 'invalid', errors: { email: TAKEN } });

    expect(getEmail()).toHaveAccessibleDescription(TAKEN);
    expect(getEmail()).toHaveFocus();
    expect(getName()).toHaveValue('Maria Silva Souza');
    expect(getStatus()).toBeEmptyDOMElement();
  });

  it('should show our own error for an edit that is invalid', async () => {
    const respond = await submitAndWait();
    await userEvent.clear(getEmail());

    await respond({ status: 'invalid', errors: { email: TAKEN } });

    expect(getEmail()).toHaveAccessibleDescription(EMAIL_ERROR);
  });

  it('should keep the fields and say what was not included on success', async () => {
    const respond = await submitAndWait();
    await userEvent.type(getName(), ' Souza');

    await respond({ status: 'success' });

    expect(getToastTexts()).toEqual([
      'Deu certo. O que você mudou durante o envio não foi incluído.',
    ]);
    expect(getStatus()).toBeEmptyDOMElement();
    expect(getName()).toHaveValue('Maria Silva Souza');
    expect(getEmail()).toHaveValue('maria@email.com');
  });

  it('should not mention edits that were undone', async () => {
    const respond = await submitAndWait();
    await userEvent.type(getName(), 'x{Backspace}');

    await respond({ status: 'success' });

    expect(getToastTexts()).toEqual(['Deu certo.']);
    expect(getName()).toHaveValue('');
  });
});

describe('onSuccess', () => {
  it('should stay busy until the next page is ready', async () => {
    const { promise, resolve } = createDeferred<string>();
    const NextPage = () => <h1>{use(promise)}</h1>;
    function Site() {
      const [hasLeft, setHasLeft] = useState(false);

      return hasLeft ? <NextPage /> : renderForm(() => setHasLeft(true));
    }
    view.rerender(
      <Suspense fallback="Carregando...">
        <Site />
      </Suspense>,
    );
    action.mockResolvedValue({ status: 'success' });
    await fillForm();

    await submit();

    await waitFor(() => expect(getToastTexts()).toEqual(['Deu certo.']));
    // Os dados continuam visíveis, e um segundo envio não é possível
    expect(getEmail()).toHaveValue('maria@email.com');
    await userEvent.click(getButton('Enviando...'));
    expect(action).toHaveBeenCalledTimes(1);

    await act(async () => resolve('Loja'));
    expect(screen.getByRole('heading', { name: 'Loja' })).toBeInTheDocument();
    expect(getToastTexts()).toEqual(['Deu certo.']);
  });

  it('should leave the page even if a field changed while waiting', async () => {
    const onSuccess = vi.fn();
    const { promise, resolve } = createDeferred<FormResult>();
    action.mockReturnValue(promise);
    view.rerender(renderForm(onSuccess));
    await fillForm();
    await submit();
    await userEvent.type(getName(), ' Souza');
    expect(onSuccess).not.toHaveBeenCalled();

    await act(async () => resolve({ status: 'success' }));

    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(getToastTexts()).toEqual(['Deu certo.']);
  });

  it.each<FormResult>([
    { status: 'failed', message: 'E-mail ou senha inválidos' },
    { status: 'invalid', errors: { email: TAKEN } },
  ])('should stay on the page when the result is $status', async (result) => {
    const onSuccess = vi.fn();
    action.mockResolvedValue(result);
    view.rerender(renderForm(onSuccess));
    await fillForm();

    await submit();

    await waitFor(() => expect(getButton('Enviar')).toBeInTheDocument());
    expect(action).toHaveBeenCalledTimes(1);
    expect(onSuccess).not.toHaveBeenCalled();
    expect(getToasts()).toEqual([]);
  });
});

describe('password visibility', () => {
  it('should show and hide both passwords without submitting', async () => {
    await userEvent.type(getPassword(), 'senha1234');
    expect(getPassword()).toHaveAttribute('type', 'password');
    expect(getConfirm()).toHaveAttribute('type', 'password');

    await userEvent.click(getVisibilityButton('Mostrar'));
    expect(getPassword()).toHaveAttribute('type', 'text');
    expect(getConfirm()).toHaveAttribute('type', 'text');
    expect(getPassword()).toHaveValue('senha1234');

    await userEvent.click(getVisibilityButton('Ocultar'));
    expect(getPassword()).toHaveAttribute('type', 'password');
    expect(getConfirm()).toHaveAttribute('type', 'password');
    // Um envio marcaria os campos vazios
    expect(getName()).toHaveAttribute('aria-invalid', 'false');
  });
});
