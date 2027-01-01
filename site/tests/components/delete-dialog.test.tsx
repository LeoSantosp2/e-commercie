import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useRef, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DeleteDialog } from '@/components/delete-dialog';

import { mockDialog, pressEscape } from '../helpers/dialog';

const onConfirm = vi.fn();
const onClose = vi.fn();

interface ScreenProps {
  isPending?: boolean;
  failure?: string;
}

/** Como as telas usam: o diálogo só existe enquanto está aberto. */
function Screen({ isPending = false, failure }: ScreenProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        Abrir
      </button>
      {isOpen && (
        <DeleteDialog
          ref={ref}
          title="Excluir a peça?"
          description="Não dá para desfazer."
          confirmLabel="Excluir peça"
          isPending={isPending}
          failure={failure}
          onConfirm={onConfirm}
          onClose={() => {
            onClose();
            setIsOpen(false);
          }}
        />
      )}
    </>
  );
}

const getButton = (name: string) => screen.getByRole('button', { name });
const getDialog = () => screen.getByRole<HTMLDialogElement>('dialog');
const open = () => userEvent.click(getButton('Abrir'));

const WAYS_TO_GIVE_UP: [string, () => Promise<unknown>][] = [
  ['the button', () => userEvent.click(getButton('Cancelar'))],
  ['the keyboard', () => userEvent.keyboard('{Enter}')],
  ['Esc', async () => act(async () => pressEscape(getDialog()))],
];

beforeEach(() => {
  mockDialog();
});

describe('DeleteDialog', () => {
  it('should open as a modal that explains what will be lost', async () => {
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
    // O modo estrito, do desenvolvimento, roda o efeito duas vezes
    render(
      <StrictMode>
        <Screen />
      </StrictMode>,
    );

    await open();

    expect(showModal).toHaveBeenCalledTimes(1);
    expect(getDialog()).toHaveAccessibleName('Excluir a peça?');
    expect(getDialog()).toHaveAccessibleDescription('Não dá para desfazer.');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    // A opção segura
    expect(getButton('Cancelar')).toHaveFocus();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('should only confirm with its button, staying open', async () => {
    render(<Screen />);
    await open();

    await userEvent.click(getButton('Excluir peça'));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    // Quem usa fecha quando a exclusão termina
    expect(onClose).not.toHaveBeenCalled();
    expect(getDialog()).toBeInTheDocument();
  });

  it.each(WAYS_TO_GIVE_UP)(
    'should close with %s, without confirming',
    async (_, giveUp) => {
      render(<Screen />);
      await open();

      await giveUp();

      await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(getButton('Abrir')).toHaveFocus();
      expect(onConfirm).not.toHaveBeenCalled();
    },
  );

  it.each(WAYS_TO_GIVE_UP)(
    'should not close with %s during the deletion',
    async (_, giveUp) => {
      render(<Screen isPending />);
      await open();
      ['Excluindo...', 'Cancelar'].forEach((name) => {
        expect(getButton(name)).toHaveAttribute('aria-disabled', 'true');
        // `disabled` tiraria o foco do botão usado
        expect(getButton(name)).toBeEnabled();
      });

      await giveUp();

      expect(getDialog()).toHaveAttribute('open');
      expect(onClose).not.toHaveBeenCalled();
    },
  );

  it('should tell why the deletion failed', async () => {
    render(<Screen failure="A peça não foi excluída." />);

    await open();

    expect(screen.getByRole('status')).toHaveTextContent(
      'A peça não foi excluída.',
    );
    expect(getButton('Excluir peça')).toHaveAttribute('aria-disabled', 'false');
  });
});
