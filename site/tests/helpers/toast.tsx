import { render, screen, within } from '@testing-library/react';
import { toast } from 'react-toastify';

import { Toaster } from '@/components/toaster';

/** Renderiza com os avisos de verdade, como no layout do site. */
export function renderWithToaster(ui: React.ReactNode) {
  // Sem contêiner na tela, um aviso de outro teste ficaria na fila deste
  toast.dismiss();

  return render(ui, {
    wrapper: ({ children }) => (
      <>
        {children}
        <Toaster />
      </>
    ),
  });
}

/** Avisos abertos. Um que está saindo da tela perde o papel e não conta. */
export function getToasts() {
  return within(
    screen.getByRole('region', { name: 'Avisos (Alt+T)' }),
  ).queryAllByRole('group');
}

export const getToastTexts = () =>
  getToasts().map(({ textContent }) => textContent);
