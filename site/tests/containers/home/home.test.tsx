import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { HomeContainer } from '@/containers/home';
import { getShelves } from '@/containers/home/get-shelves';
import { SearchForm } from '@/containers/home/search-form';
import { Shelves, ShelvesLoading } from '@/containers/home/shelves';
import { ApiError } from '@/services/api';

import { buildCategory, buildProducts, uuid } from '../../helpers/factories';

const router = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/containers/home/get-shelves');
// Assíncrono, não renderiza aqui dentro da página: é testado à parte
vi.mock('@/containers/home/shelves', async (importOriginal) => {
  const original =
    await importOriginal<typeof import('@/containers/home/shelves')>();

  return { ...original, Shelves: vi.fn(original.Shelves) };
});

function buildShelf(name: string, id: string, count: number) {
  return {
    category: buildCategory({ id, name }),
    items: buildProducts(count).map((product) => ({ product })),
  };
}

// Componente assíncrono: a função é chamada e o resultado dela, renderizado
describe('Shelves', () => {
  const renderShelves = async (query = '') =>
    render(<>{await Shelves({ query })}</>);

  it('should show each category with its products', async () => {
    vi.mocked(getShelves).mockResolvedValue([
      buildShelf('Camisetas', uuid(901), 2),
      buildShelf('Calças', uuid(902), 1),
    ]);

    await renderShelves('azul');

    expect(getShelves).toHaveBeenCalledWith('azul');
    const shirts = within(screen.getByRole('region', { name: 'Camisetas' }));
    expect(shirts.getByRole('link', { name: 'Camisetas' })).toHaveAttribute(
      'href',
      `/categoria/${uuid(901)}`,
    );
    expect(shirts.getAllByRole('listitem')).toHaveLength(2);
    expect(shirts.getByRole('link', { name: 'Peça 2' })).toHaveAttribute(
      'href',
      `/produto/${uuid(2)}`,
    );
    expect(
      within(screen.getByRole('region', { name: 'Calças' })).getAllByRole(
        'listitem',
      ),
    ).toHaveLength(1);
  });

  it('should hide categories without products', async () => {
    vi.mocked(getShelves).mockResolvedValue([
      buildShelf('Camisetas', uuid(901), 0),
      buildShelf('Calças', uuid(902), 1),
    ]);

    await renderShelves();

    expect(screen.queryByText('Camisetas')).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Calças' })).toBeInTheDocument();
  });

  it('should explain an empty store', async () => {
    vi.mocked(getShelves).mockResolvedValue([]);

    await renderShelves();

    expect(
      screen.getByText('Ainda não há roupas nas prateleiras.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('should offer every product when the search finds nothing', async () => {
    vi.mocked(getShelves).mockResolvedValue([
      buildShelf('Camisetas', uuid(901), 0),
    ]);

    await renderShelves('xyz');

    expect(
      screen.getByText(/^Nenhuma roupa com esse nome/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Ver todas as roupas' }),
    ).toHaveAttribute('href', '/');
  });

  it('should allow a retry when the API fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(getShelves).mockRejectedValue(new ApiError(503, 'Falha'));

    await renderShelves();

    expect(
      screen.getByText(
        'Não foi possível carregar as roupas agora. Tente novamente em instantes.',
      ),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Tentar novamente' }),
    );
    expect(router.refresh).toHaveBeenCalledTimes(1);
  });
});

describe('ShelvesLoading', () => {
  it('should announce that the products are loading', () => {
    render(<ShelvesLoading />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Carregando as roupas...',
    );
  });
});

describe('SearchForm', () => {
  it('should send the typed text as q', async () => {
    render(<SearchForm query="azul" />);
    const field = screen.getByRole('searchbox', { name: 'Pesquisar roupa' });
    expect(field).toHaveValue('azul');

    await userEvent.clear(field);
    await userEvent.type(field, 'verde');

    const form = screen.getByRole<HTMLFormElement>('search');
    expect(form).toHaveAttribute('action', '/#produtos');
    expect(Object.fromEntries(new FormData(form))).toEqual({ q: 'verde' });
    expect(screen.getByRole('button', { name: 'Pesquisar' })).toHaveAttribute(
      'type',
      'submit',
    );
  });

  it('should show the new search after a navigation', () => {
    const { rerender } = render(<SearchForm query="azul" />);

    rerender(<SearchForm query="" />);

    expect(screen.getByRole('searchbox')).toHaveValue('');
  });
});

describe('HomeContainer', () => {
  it('should pass the search to the field and to the shelves', () => {
    vi.mocked(Shelves as () => unknown).mockReturnValue('Prateleiras');

    render(<HomeContainer query="azul" />);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Dê uma olhada nas prateleiras',
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('searchbox')).toHaveValue('azul');
    expect(screen.getByRole('region', { name: 'Produtos' })).toHaveTextContent(
      'Prateleiras',
    );
    expect(vi.mocked(Shelves).mock.calls[0][0]).toEqual({ query: 'azul' });
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });
});
