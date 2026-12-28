import Link from 'next/link';

import { RetryButton } from '@/components/retry-button';
import { ApiError } from '@/services/api';

import { getShelves } from './get-shelves';
import { Shelf } from './shelf';

interface NoticeProps {
  message: string;
  children?: React.ReactNode;
}

function Notice({ message, children }: NoticeProps) {
  return (
    <div className="flex flex-1 flex-col items-center gap-4 py-8 text-center">
      <p className="text-xl">{message}</p>
      {children}
    </div>
  );
}

async function loadShelves(query: string) {
  try {
    return await getShelves(query);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;

    console.error('Falha ao carregar as prateleiras:', error);

    return null;
  }
}

export async function Shelves({ query }: { query: string }) {
  const shelves = await loadShelves(query);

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
