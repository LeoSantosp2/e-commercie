import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AccountLayout } from '@/components/account-layout';

const renderLayout = (header?: React.ReactNode) =>
  render(
    <AccountLayout header={header} title="Título" className="">
      Conteúdo
    </AccountLayout>,
  );

describe('AccountLayout', () => {
  it('should have the minimal header of the store by default', () => {
    renderLayout();

    const header = within(screen.getByRole('banner'));
    expect(header.getAllByRole('link')).toHaveLength(1);
    expect(
      header.getByRole('link', { name: 'PayCommercie, página inicial' }),
    ).toHaveAttribute('href', '/');
    expect(
      header.getByRole('button', { name: /mudar para tema/i }),
    ).toBeInTheDocument();
  });

  it('should replace the header, and keep the title and the content', () => {
    renderLayout(<header>Outro cabeçalho</header>);

    // Uma busca única: falharia com os dois cabeçalhos na tela
    expect(screen.getByRole('banner')).toHaveTextContent('Outro cabeçalho');
    const main = screen.getByRole('main');
    expect(
      within(main).getByRole('heading', { level: 1, name: 'Título' }),
    ).toBeInTheDocument();
    expect(main).toHaveTextContent('Conteúdo');
    // Sem descrição, não sobra um parágrafo vazio
    expect(within(main).queryByRole('paragraph')).not.toBeInTheDocument();
  });

  it('should show the description between the title and the content', () => {
    render(
      <AccountLayout title="Título" description="Descrição" className="">
        Conteúdo
      </AccountLayout>,
    );

    const main = screen.getByRole('main');
    expect(within(main).getByRole('paragraph')).toHaveTextContent(
      /^Descrição$/,
    );
    expect(main).toHaveTextContent(/Título\s*Descrição\s*Conteúdo/);
  });
});
