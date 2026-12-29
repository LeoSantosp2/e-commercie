import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { ThemeToggle } from '@/components/theme-toggle';
import { ThemeScript } from '@/components/theme-toggle/theme-script';

import { blockStorage } from '../helpers/cart';

const root = document.documentElement;

const getToggle = () =>
  screen.getByRole('button', { name: /mudar para tema/i });

describe('ThemeToggle', () => {
  it('should switch between dark and light and save the choice', async () => {
    render(<ThemeToggle />);

    await userEvent.click(getToggle());
    expect(root.dataset.theme).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');

    await userEvent.click(getToggle());
    expect(root.dataset.theme).toBe('light');
    expect(localStorage.getItem('theme')).toBe('light');
  });

  it('should work with the keyboard', async () => {
    render(<ThemeToggle />);

    await userEvent.tab();
    expect(getToggle()).toHaveFocus();
    await userEvent.keyboard('{Enter}');

    expect(root.dataset.theme).toBe('dark');
  });

  it('should apply the saved dark theme when it appears', () => {
    localStorage.setItem('theme', 'dark');

    render(<ThemeToggle />);

    expect(root.dataset.theme).toBe('dark');
  });

  it.each(['light', 'invalido'])(
    'should keep the default theme when "%s" is saved',
    (theme) => {
      localStorage.setItem('theme', theme);

      render(<ThemeToggle />);

      expect(root.dataset.theme).toBeUndefined();
    },
  );

  it('should still switch when the storage is blocked', async () => {
    blockStorage('getItem');
    blockStorage('setItem');
    render(<ThemeToggle />);

    await userEvent.click(getToggle());

    expect(root.dataset.theme).toBe('dark');
  });
});

describe('ThemeScript', () => {
  /** Executa o script como o navegador faria ao ler o HTML do servidor. */
  function runScript() {
    const template = document.createElement('template');
    template.innerHTML = renderToStaticMarkup(<ThemeScript />);
    const code = template.content.querySelector('script')?.textContent;

    if (!code) throw new Error('Expected ThemeScript to render a script');

    new Function(code)();
  }

  it('should apply the saved dark theme before the page renders', () => {
    localStorage.setItem('theme', 'dark');

    runScript();

    expect(root.dataset.theme).toBe('dark');
  });

  it('should keep the default theme when nothing is saved', () => {
    runScript();

    expect(root.dataset.theme).toBeUndefined();
  });

  it('should not break the page when the storage is blocked', () => {
    blockStorage('getItem');

    expect(runScript).not.toThrow();
    expect(root.dataset.theme).toBeUndefined();
  });
});
