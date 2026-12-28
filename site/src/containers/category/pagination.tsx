import Link from 'next/link';

import { buildHref, type Filters } from './filters';

interface PaginationProps {
  categoryId: string;
  filters: Filters;
  page: number;
  pageCount: number;
}

const LINK_CLASS =
  'bg-foreground text-background inline-flex h-11 items-center rounded-full px-5 font-semibold';

export function Pagination({
  categoryId,
  filters,
  page,
  pageCount,
}: PaginationProps) {
  if (pageCount === 1) return null;

  return (
    <nav
      aria-label="Páginas"
      className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3"
    >
      {page > 1 && (
        <Link
          href={buildHref(categoryId, filters, { page: page - 1 })}
          rel="prev"
          className={LINK_CLASS}
        >
          Anterior
        </Link>
      )}
      <span className="font-medium">
        Página {page} de {pageCount}
      </span>
      {page < pageCount && (
        <Link
          href={buildHref(categoryId, filters, { page: page + 1 })}
          rel="next"
          className={LINK_CLASS}
        >
          Próxima
        </Link>
      )}
    </nav>
  );
}
