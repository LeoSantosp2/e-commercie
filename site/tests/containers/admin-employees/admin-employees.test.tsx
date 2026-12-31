import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { metadata } from '@/app/admin/funcionarios/page';
import { AdminEmployeesContainer } from '@/containers/admin-employees';
import { addEmployee } from '@/containers/admin-employees/actions';

import {
  getToasts,
  getToastTexts,
  renderWithToaster,
} from '../../helpers/toast';

vi.mock('next/headers', () => ({ cookies: vi.fn() }));
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: () => '/admin/funcionarios',
}));
vi.mock('@/components/admin-header/actions');
vi.mock('@/containers/admin-employees/actions');

const LABELS = ['Nome', 'Email', 'Senha', 'Confirmar senha'];
const getFields = () => LABELS.map((label) => screen.getByLabelText(label));

/** Só com o teclado, do primeiro campo ao envio. */
async function fillAndSubmit() {
  await userEvent.click(screen.getByLabelText('Nome'));
  await userEvent.keyboard('  Ana Lima {Tab}ana@empresa.com{Tab}senha1234');
  // O botão de mostrar a senha fica entre os dois campos
  await userEvent.keyboard('{Tab}{Tab}senha1234{Enter}');
}

// O acesso à página está em admin-access.test.ts, e o comportamento comum do
// formulário, em account-form.test.tsx
describe('AdminEmployeesContainer', () => {
  beforeEach(() => {
    renderWithToaster(<AdminEmployeesContainer />);
  });

  it('should have a title and the header of the admin only', () => {
    expect(metadata.title).toBe('Cadastro de funcionário');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Novo funcionário' }),
    ).toBeInTheDocument();

    const header = within(screen.getByRole('banner'));
    expect(header.getByRole('link', { current: 'page' })).toHaveTextContent(
      'Funcionários',
    );
    expect(header.getByRole('button', { name: 'Sair' })).toBeEnabled();
  });

  it('should not fill the fields with the data of who is registering', () => {
    expect(
      getFields().map((field) => field.getAttribute('autocomplete')),
    ).toEqual(['off', 'off', 'new-password', 'new-password']);
  });

  it('should register, name the employee and clear the form', async () => {
    vi.mocked(addEmployee).mockResolvedValue({ status: 'success' });

    await fillAndSubmit();

    await waitFor(() =>
      expect(getToastTexts()).toEqual([
        'Cadastro de Ana Lima concluído. O acesso é com esse email e senha.',
      ]),
    );
    expect(addEmployee).toHaveBeenCalledTimes(1);
    const data = vi.mocked(addEmployee).mock.calls[0][0] as FormData;
    expect(Object.fromEntries(data)).toMatchObject({
      email: 'ana@empresa.com',
      password: 'senha1234',
      confirmPassword: 'senha1234',
    });
    getFields().forEach((field) => expect(field).toHaveValue(''));
  });

  it('should show the errors on the fields without sending', async () => {
    await userEvent.click(
      screen.getByRole('button', { name: 'Cadastrar funcionário' }),
    );

    const [name, email, password, confirm] = getFields();
    expect(name).toHaveFocus();
    expect(name).toHaveAccessibleDescription('Digite o nome do funcionário.');
    expect(email).toHaveAccessibleDescription(
      'Digite um email completo, como nome@exemplo.com.',
    );
    expect(password).toHaveAccessibleDescription(
      'Use pelo menos 8 caracteres.',
    );
    expect(confirm).toHaveAccessibleDescription(
      'Digite a mesma senha nos dois campos.',
    );
    expect(addEmployee).not.toHaveBeenCalled();
  });

  it('should show a registered email on the field, keeping the values', async () => {
    vi.mocked(addEmployee).mockResolvedValue({
      status: 'invalid',
      errors: { email: 'E-mail já cadastrado' },
    });

    await fillAndSubmit();

    const email = screen.getByLabelText('Email');
    await waitFor(() =>
      expect(email).toHaveAccessibleDescription('E-mail já cadastrado'),
    );
    expect(email).toHaveFocus();
    expect(email).toHaveValue('ana@empresa.com');
    expect(getToasts()).toEqual([]);
  });

  it('should show a failure in the form, without a toast', async () => {
    const message = 'Muitas tentativas. Tente novamente em 20 minutos';
    vi.mocked(addEmployee).mockResolvedValue({ status: 'failed', message });

    await fillAndSubmit();

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(message),
    );
    expect(getToasts()).toEqual([]);
    expect(screen.getByLabelText('Email')).toHaveValue('ana@empresa.com');
  });
});
