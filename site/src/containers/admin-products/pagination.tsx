'use client';

import Link from 'next/link';

import { buildListHref } from './list-params';
import { LIST_TITLE_ID } from './product-list-section';

interface PaginationProps {
  query: string;
  page: number;
  pageCount: number;
}

const ITEM_CLASSES =
  'inline-grid h-11 min-w-11 place-items-center rounded-full px-1 font-medium';

/**
 * A primeira, a última e as vizinhas da atual. `null` marca as que ficaram de
 * fora, quando são duas ou mais.
 */
export function getVisiblePages(page: number, pageCount: number) {
  const pages: (number | null)[] = [];

  for (let number = 1; number <= pageCount; number++) {
    const isEdge = number === 1 || number === pageCount;
    const isNear = Math.abs(number - page) <= 1;
    // Uma reticência não economizaria espaço no lugar de uma única página
    const isOnlyGap =
      (number === 2 && page === 4) ||
      (number === pageCount - 1 && page === pageCount - 3);

    if (isEdge || isNear || isOnlyGap) pages.push(number);
    else if (pages.at(-1) !== null) pages.push(null);
  }

  return pages;
}

export function Pagination({ query, page, pageCount }: PaginationProps) {
  if (pageCount === 1) return null;

  return (
    <nav aria-label="Páginas">
      <ul className="flex flex-wrap gap-1">
        <li>
          <PageLink
            href={
              page > 1 ? buildListHref({ query, page: page - 1 }) : undefined
            }
            label="Página anterior"
          >
            <Arrow path="M15 5l-7 7 7 7" />
          </PageLink>
        </li>
        {getVisiblePages(page, pageCount).map((number, index) =>
          number === null ? (
            <li key={`gap-${index}`} className={ITEM_CLASSES}>
              <span aria-hidden="true">…</span>
            </li>
          ) : (
            <li key={number}>
              <PageLink
                href={buildListHref({ query, page: number })}
                label={`Página ${number}`}
                isCurrent={number === page}
              >
                {number}
              </PageLink>
            </li>
          ),
        )}
        <li>
          <PageLink
            href={
              page < pageCount
                ? buildListHref({ query, page: page + 1 })
                : undefined
            }
            label="Próxima página"
          >
            <Arrow path="M9 5l7 7-7 7" />
          </PageLink>
        </li>
      </ul>
    </nav>
  );
}

interface PageLinkProps {
  /** Sem endereço, o link aparece desativado. */
  href?: string;
  label: string;
  isCurrent?: boolean;
  children: React.ReactNode;
}

function PageLink({ href, label, isCurrent, children }: PageLinkProps) {
  if (!href) {
    return (
      <a
        role="link"
        aria-disabled="true"
        aria-label={label}
        className={`${ITEM_CLASSES} cursor-not-allowed no-underline! opacity-35`}
      >
        {children}
      </a>
    );
  }

  return (
    <Link
      href={href}
      scroll={false}
      aria-label={label}
      aria-current={isCurrent ? 'page' : undefined}
      // O link some enquanto a página carrega, e o foco se perderia
      onNavigate={() =>
        document.getElementById(LIST_TITLE_ID)?.focus({ preventScroll: true })
      }
      className={`${ITEM_CLASSES} aria-[current]:bg-foreground aria-[current]:text-background`}
    >
      {children}
    </Link>
  );
}

function Arrow({ path }: { path: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}
