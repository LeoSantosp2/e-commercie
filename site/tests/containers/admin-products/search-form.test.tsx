import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { SearchForm } from '@/containers/admin-products/search-form';

import { createRouter } from '../../helpers/router';

const getField = () =>
  screen.getByRole('searchbox', { name: 'Pesquisar produto' });

/** `receive` entrega a busca da URL, como a página faz após uma navegação. */
function open(query = '') {
  const { wrapper, getNavigations } = createRouter();
  const { rerender } = render(<SearchForm query={query} />, { wrapper });

  return {
    getNavigations,
    receive: (next: string) => rerender(<SearchForm query={next} />),
  };
}

async function search(text: string) {
  await userEvent.clear(getField());
  await userEvent.type(getField(), `${text}{Enter}`);
}

describe('SearchForm', () => {
  it('should search from the first page and keep the focus', async () => {
    const { getNavigations } = open('verde');
    expect(getField()).toHaveValue('verde');

    await search('azul & cia');

    expect(getNavigations()).toEqual([
      ['/admin/produtos?q=azul+%26+cia', false],
    ]);
    expect(getField()).toHaveFocus();
  });

  it('should follow a search that changed elsewhere', async () => {
    const { receive } = open('azul');
    await userEvent.type(getField(), ' cla');

    // Após um cadastro, a lista volta a mostrar tudo
    receive('');
    expect(getField()).toHaveValue('');

    receive('verde');
    expect(getField()).toHaveValue('verde');
  });

  it('should keep what is typed when the list is only refreshed', async () => {
    const { receive } = open('azul');
    await userEvent.type(getField(), ' claro');

    receive('azul');

    expect(getField()).toHaveValue('azul claro');
  });

  it('should keep what was typed while its own search was loading', async () => {
    const { receive } = open();
    await search(' azul ');
    await userEvent.type(getField(), 'claro');

    // A URL chega sem os espaços das pontas
    receive('azul');

    expect(getField()).toHaveValue(' azul claro');
  });

  it('should follow the history back to a search sent from here', async () => {
    const { receive } = open();
    await search('azul');
    receive('azul');

    receive('');
    expect(getField()).toHaveValue('');

    receive('azul');
    expect(getField()).toHaveValue('azul');
  });
});
