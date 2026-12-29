import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AdminHeader } from '@/components/admin-header';
import { logoutEmployee } from '@/components/admin-header/actions';
import { logoutCustomer } from '@/components/header/actions';

vi.mock('@/components/admin-header/actions');
vi.mock('@/components/header/actions');

describe('AdminHeader', () => {
  it('should offer the store, the theme and nothing of the customer', () => {
    render(<AdminHeader />);

    expect(screen.getAllByRole('link')).toEqual([
      screen.getByRole('link', { name: 'PayCommercie, página inicial' }),
    ]);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/');
    expect(
      screen.getByRole('button', { name: /mudar para tema/i }),
    ).toBeInTheDocument();
  });

  it('should log out with the action of the employee', async () => {
    vi.mocked(logoutEmployee).mockResolvedValue(undefined as never);
    render(<AdminHeader />);

    await userEvent.click(screen.getByRole('button', { name: 'Sair' }));

    expect(logoutEmployee).toHaveBeenCalledTimes(1);
    expect(logoutCustomer).not.toHaveBeenCalled();
  });

  it('should stay available for a retry when the action fails', async () => {
    vi.mocked(logoutEmployee).mockRejectedValue(new Error('offline'));
    render(<AdminHeader />);

    await userEvent.click(screen.getByRole('button', { name: 'Sair' }));

    expect(screen.getByRole('button', { name: 'Sair' })).toBeEnabled();
  });
});
