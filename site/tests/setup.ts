import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// Componente assíncrono do cabeçalho, que o Vitest não renderiza. Sem isto,
// nenhuma página com cabeçalho poderia ser testada
vi.mock('@/components/header/account-button', () => ({
  AccountButton: () => null,
}));

// Nenhum teste pode chamar a API real: quem precisa do fetch deve simulá-lo
globalThis.fetch = (input) => {
  throw new Error(`Unmocked fetch: ${String(input)}`);
};

afterEach(() => {
  cleanup();

  // Os testes de serviços rodam sem DOM
  if (typeof window === 'undefined') return;

  localStorage.clear();
  delete document.documentElement.dataset.theme;
});
