import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'react-toastify';
import { beforeEach, describe, expect, it } from 'vitest';

import { getToasts, getToastTexts, renderWithToaster } from '../helpers/toast';

const notify = (text: string) => act(() => void toast.success(text));

describe('Toaster', () => {
  beforeEach(() => {
    renderWithToaster(null);
  });

  it('should be announced once, without interrupting the screen reader', () => {
    const region = screen.getByRole('region', { name: 'Avisos (Alt+T)' });
    expect(region).toHaveAttribute('aria-live', 'polite');

    notify('Deu certo.');

    expect(getToastTexts()).toEqual(['Deu certo.']);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('should close only the toast of the button', async () => {
    notify('Primeiro');
    notify('Segundo');
    const [first] = getToasts();

    await userEvent.click(
      within(first).getByRole('button', { name: 'Fechar aviso' }),
    );

    expect(getToastTexts()).toEqual(['Segundo']);
    // O jsdom não tem animações: a de saída termina aqui
    fireEvent.animationEnd(first);
    await waitFor(() => expect(first).not.toBeInTheDocument());
    expect(screen.getByText('Segundo')).toBeInTheDocument();
  });

  it('should stay open when the text is clicked', async () => {
    notify('Deu certo.');

    await userEvent.click(screen.getByText('Deu certo.'));

    expect(getToastTexts()).toEqual(['Deu certo.']);
  });

  it('should be reachable and closed with the keyboard', async () => {
    notify('Deu certo.');

    // O atalho que o nome do contêiner anuncia
    await userEvent.keyboard('{Alt>}t{/Alt}');
    expect(getToasts()[0]).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Fechar aviso' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');

    expect(getToasts()).toEqual([]);
  });
});
