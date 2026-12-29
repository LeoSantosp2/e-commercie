import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Footer } from '@/components/footer';

describe('Footer', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('should show the current year and the link to the employee area', () => {
    vi.useFakeTimers({ now: new Date('2031-06-15T12:00:00Z') });

    render(<Footer />);

    expect(screen.getByText('© 2031 PayCommercie')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Área do funcionário' }),
    ).toHaveAttribute('href', '/admin');
  });
});
