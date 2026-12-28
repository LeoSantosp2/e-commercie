import Link from 'next/link';

import { Notice } from '@/components/notice';
import { RetryButton } from '@/components/retry-button';
import { loadOrNull } from '@/utils/load-or-null';

import { getShelves } from './get-shelves';
import { Shelf } from './shelf';

export async function Shelves({ query }: { query: string }) {
  const shelves = await loadOrNull(
    getShelves(query),
    'Falha ao carregar as prateleiras',
  );

  if (!shelves) {
    return (
      <Notice message="Não foi possível carregar as roupas agora. Tente novamente em instantes.">
        <RetryButton />
      </Notice>
    );
  }

  const filledShelves = shelves.filter(({ items }) => items.length > 0);

  if (filledShelves.length > 0) {
    return filledShelves.map((shelf, index) => (
      <Shelf key={shelf.category.id} shelf={shelf} index={index} />
    ));
  }

  if (!query) return <Notice message="Ainda não há roupas nas prateleiras." />;

  const scope = shelves.some(({ isPartial }) => isPartial)
    ? ' entre as mais recentes'
    : '';

  return (
    <Notice
      message={`Nenhuma roupa com esse nome${scope}. Tente outra palavra ou veja todas as prateleiras.`}
    >
      <Link
        href="/"
        className="bg-foreground text-background inline-flex h-11 items-center rounded-full px-[22px] font-semibold"
      >
        Ver todas as roupas
      </Link>
    </Notice>
  );
}

export function ShelvesLoading() {
  return (
    <div
      role="status"
      className="bg-wall-blue flex h-[480px] flex-1 items-center justify-center rounded-3xl"
    >
      Carregando as roupas...
    </div>
  );
}
