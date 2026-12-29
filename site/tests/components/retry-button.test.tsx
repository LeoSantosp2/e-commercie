import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { LoadError } from '@/components/load-error';
import { RetryButton } from '@/components/retry-button';

import { createDeferred } from '../helpers/deferred';

const router = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => router }));

describe('RetryButton', () => {
  it('should fetch the page data again by default', async () => {
    render(<RetryButton />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Tentar novamente' }),
    );

    expect(router.refresh).toHaveBeenCalledTimes(1);
  });

  it('should be disabled while the given action runs', async () => {
    const { promise, resolve } = createDeferred<void>();
    const onRetry = vi.fn(() => promise);
    render(<RetryButton onRetry={onRetry} />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Tentar novamente' }),
    );

    const button = screen.getByRole('button', { name: 'Carregando...' });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(router.refresh).not.toHaveBeenCalled();

    await act(async () => resolve());
    expect(
      screen.getByRole('button', { name: 'Tentar novamente' }),
    ).toBeEnabled();
  });
});

describe('LoadError', () => {
  it('should show the message, a way to retry and the header', async () => {
    render(<LoadError message="Algo falhou." />);

    expect(screen.getByRole('main')).toHaveTextContent('Algo falhou.');
    expect(screen.getByRole('banner')).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Tentar novamente' }),
    );
    expect(router.refresh).toHaveBeenCalledTimes(1);
  });
});
