import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { EditDeleteButtons } from '@/components/edit-delete-buttons';

const onEdit = vi.fn();
const onDelete = vi.fn();

const renderButtons = (locks: {
  isEditLocked?: boolean;
  isDeleteLocked: boolean;
}) =>
  render(
    <EditDeleteButtons
      name="Calças"
      editButtonId="edit-1"
      onEdit={onEdit}
      onDelete={onDelete}
      {...locks}
    />,
  );
const getEdit = () => screen.getByRole('button', { name: 'Editar Calças' });
const getDelete = () => screen.getByRole('button', { name: 'Excluir Calças' });

describe('EditDeleteButtons', () => {
  it('should call only the action of the button used, also by keyboard', async () => {
    renderButtons({ isDeleteLocked: false });

    await userEvent.tab();
    expect(getEdit()).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onDelete).not.toHaveBeenCalled();

    await userEvent.click(getDelete());
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it('should announce each lock, keeping the buttons focusable', () => {
    renderButtons({ isEditLocked: false, isDeleteLocked: true });

    expect(getEdit()).toHaveAttribute('aria-disabled', 'false');
    expect(getDelete()).toHaveAttribute('aria-disabled', 'true');
    // `disabled` tiraria o foco de quem usa o teclado
    expect(getDelete()).toBeEnabled();
  });
});
