import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import EmailSentPage, {
  metadata as emailSentMetadata,
} from '@/app/esqueci-minha-senha/email-enviado/page';
import NewPasswordPage, {
  metadata as newPasswordMetadata,
} from '@/app/esqueci-minha-senha/nova-senha/page';
import ForgotPasswordPage, {
  metadata as forgotPasswordMetadata,
} from '@/app/esqueci-minha-senha/page';
import PasswordChangedPage, {
  metadata as passwordChangedMetadata,
} from '@/app/esqueci-minha-senha/senha-alterada/page';

import { createRouter } from '../../helpers/router';
import { getToastTexts, renderWithToaster } from '../../helpers/toast';

const getButton = (name: string) => screen.getByRole('button', { name });
// Sem CSS, o jsdom ignora o espaço antes do texto só para leitores de tela
const getVisibilityButton = (verb: string) =>
  screen.getByRole('button', { name: new RegExp(`^${verb}\\s*senha$`) });

function expectLink(name: string, href: string) {
  expect(screen.getByRole('link', { name })).toHaveAttribute('href', href);
}

function expectHeading(name: string) {
  expect(screen.getByRole('heading', { level: 1, name })).toBeInTheDocument();
}

function expectOnlyLoginLink() {
  expect(screen.getByText('Lembrou a senha?')).toBeInTheDocument();
  expectLink('Entrar', '/login');
  expect(
    screen.queryByRole('link', { name: 'Esqueci minha senha' }),
  ).not.toBeInTheDocument();
}

let getNavigations: ReturnType<typeof createRouter>['getNavigations'];

// As telas só navegam: a API não tem como recuperar a senha
describe('forgot password page', () => {
  const NEXT = [['/esqueci-minha-senha/email-enviado', undefined]];
  const getEmail = () => screen.getByLabelText('Email');

  beforeEach(() => {
    const router = createRouter();
    getNavigations = router.getNavigations;
    render(<ForgotPasswordPage />, { wrapper: router.wrapper });
  });

  it('should explain the step and lead back only to the login', () => {
    expect(forgotPasswordMetadata.title).toBe('Esqueci minha senha');
    expectHeading('Esqueceu a senha?');
    expect(
      screen.getByText(
        'Digite o email da sua conta. Você recebe um link para criar uma senha nova.',
      ),
    ).toBeInTheDocument();
    expectOnlyLoginLink();
  });

  it('should offer the email keyboard and the saved email', () => {
    expect(getEmail()).toHaveAttribute('type', 'email');
    expect(getEmail()).toHaveAttribute('autocomplete', 'email');
  });

  it('should advance with the empty field', async () => {
    await userEvent.click(getButton('Enviar link'));

    expect(getNavigations()).toEqual(NEXT);
  });

  it('should advance with Enter in the empty field', async () => {
    await userEvent.type(getEmail(), '{Enter}');

    expect(getNavigations()).toEqual(NEXT);
  });

  it.each(['maria', 'maria@email.com'])(
    'should advance with "%s" and keep it out of the URL',
    async (email) => {
      await userEvent.type(getEmail(), email);

      await userEvent.click(getButton('Enviar link'));

      expect(getNavigations()).toEqual(NEXT);
    },
  );
});

describe('email sent page', () => {
  beforeEach(() => {
    const { wrapper: Router, ...router } = createRouter();
    getNavigations = router.getNavigations;
    renderWithToaster(
      <Router>
        <EmailSentPage />
      </Router>,
    );
  });

  it('should explain the step and lead to the previous and next ones', () => {
    expect(emailSentMetadata.title).toBe('Confira seu email');
    expectHeading('Confira seu email');
    expect(
      screen.getByText(
        'Se houver uma conta com o email informado, o link chega em instantes. Olhe também a caixa de spam.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Só no protótipo')).toBeInTheDocument();
    expectLink('Usar outro email', '/esqueci-minha-senha');
    expectLink('Abrir o link do email', '/esqueci-minha-senha/nova-senha');
  });

  it('should confirm the new link without leaving the page', async () => {
    expect(getToastTexts()).toEqual([]);

    await userEvent.click(getButton('Reenviar link'));

    expect(getToastTexts()).toEqual(['Link enviado de novo.']);
    expect(getNavigations()).toEqual([]);
  });
});

describe('new password page', () => {
  const NEXT = [['/esqueci-minha-senha/senha-alterada', undefined]];
  const getPassword = () => screen.getByLabelText('Nova senha');
  const getConfirm = () => screen.getByLabelText('Confirmar nova senha');

  beforeEach(() => {
    const router = createRouter();
    getNavigations = router.getNavigations;
    render(<NewPasswordPage />, { wrapper: router.wrapper });
  });

  it('should explain the step and lead back only to the login', () => {
    expect(newPasswordMetadata.title).toBe('Nova senha');
    expectHeading('Crie uma senha nova');
    expect(
      screen.getByText('Ela substitui a senha antiga.'),
    ).toBeInTheDocument();
    expectOnlyLoginLink();
  });

  it('should help password managers to suggest a new password', () => {
    expect(getPassword()).toHaveAttribute('autocomplete', 'new-password');
    expect(getConfirm()).toHaveAttribute('autocomplete', 'new-password');
  });

  it('should advance with the empty fields', async () => {
    await userEvent.click(getButton('Salvar senha'));

    expect(getNavigations()).toEqual(NEXT);
  });

  it.each([
    { field: 'first', getField: getPassword },
    { field: 'second', getField: getConfirm },
  ])(
    'should advance with Enter in the $field empty field',
    async ({ getField }) => {
      await userEvent.type(getField(), '{Enter}');

      expect(getNavigations()).toEqual(NEXT);
    },
  );

  it('should keep the passwords out of the URL, even when visible', async () => {
    await userEvent.type(getPassword(), 'senha1234');
    await userEvent.type(getConfirm(), 'outra');
    await userEvent.click(getVisibilityButton('Mostrar'));

    await userEvent.click(getButton('Salvar senha'));

    expect(getNavigations()).toEqual(NEXT);
  });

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
    expect(getNavigations()).toEqual([]);
  });

  it('should have the visibility button only in the first field', async () => {
    await userEvent.click(getPassword());

    await userEvent.tab();
    expect(getVisibilityButton('Mostrar')).toHaveFocus();
    await userEvent.tab();
    expect(getConfirm()).toHaveFocus();
    await userEvent.tab();
    expect(getButton('Salvar senha')).toHaveFocus();
  });
});

describe('password changed page', () => {
  it('should confirm the change and lead to the login', () => {
    render(<PasswordChangedPage />);

    expect(passwordChangedMetadata.title).toBe('Senha alterada');
    expectHeading('Senha alterada');
    expect(
      screen.getByText('Agora é só entrar com a senha nova.'),
    ).toBeInTheDocument();
    expectLink('Entrar', '/login');
  });
});
