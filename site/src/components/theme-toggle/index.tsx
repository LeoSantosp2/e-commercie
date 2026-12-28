'use client';

import { useLayoutEffect } from 'react';

import { THEME_STORAGE_KEY } from './storage-key';

function toggleTheme() {
  const root = document.documentElement;
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';

  root.dataset.theme = theme;

  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Armazenamento bloqueado: o tema vale só até recarregar a página
  }
}

/**
 * O servidor não conhece o tema salvo. Por isso o ícone e o texto dos dois temas
 * são renderizados, e o CSS mostra só o que se aplica.
 */
export function ThemeToggle() {
  // Em um 404 dinâmico, o Next.js recria o <html> no navegador e não executa o
  // ThemeScript. Nos outros casos, o tema já está aplicado
  useLayoutEffect(() => {
    try {
      if (localStorage.getItem(THEME_STORAGE_KEY) === 'dark') {
        document.documentElement.dataset.theme = 'dark';
      }
    } catch {
      // Armazenamento bloqueado: segue o tema padrão
    }
  }, []);

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="grid size-11 place-items-center"
    >
      <span className="dark:hidden">
        <span className="sr-only">Mudar para tema escuro</span>
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" />
        </svg>
      </span>
      <span className="hidden dark:block">
        <span className="sr-only">Mudar para tema claro</span>
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" />
        </svg>
      </span>
    </button>
  );
}
