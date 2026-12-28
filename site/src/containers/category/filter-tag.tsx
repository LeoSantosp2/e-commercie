import Link from 'next/link';

import { HangingTag } from '@/components/hanging-tag';
import { SIZES } from '@/utils/sizes';

import { buildHref, hasFilters, PRICE_RANGES, type Filters } from './filters';

interface FilterTagProps {
  categoryId: string;
  filters: Filters;
}

/**
 * Filtros em uma etiqueta pendurada na arara. Cada opção é um link, e clicar na
 * opção ativa a remove.
 */
export function FilterTag({ categoryId, filters }: FilterTagProps) {
  return (
    <HangingTag size="sm">
      <section aria-labelledby="filter-size">
        <h2 id="filter-size" className="mb-2.5 font-semibold">
          Tamanho
        </h2>
        <ul className="flex flex-wrap gap-1.5">
          {SIZES.map((size) => {
            const isActive = filters.size === size;

            return (
              <li key={size}>
                <Link
                  href={buildHref(categoryId, filters, {
                    size: isActive ? '' : size,
                  })}
                  scroll={false}
                  prefetch={false}
                  aria-current={isActive || undefined}
                  className="border-muted bg-field aria-[current]:border-foreground aria-[current]:bg-foreground aria-[current]:text-background inline-flex h-11 min-w-12 items-center justify-center rounded-full border px-3 font-medium"
                >
                  {size}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      <section aria-labelledby="filter-price">
        <h2 id="filter-price" className="mb-0.5 font-semibold">
          Preço
        </h2>
        <ul className="flex flex-col gap-0.5">
          {PRICE_RANGES.map(({ value, label }) => {
            const isActive = filters.price === value;

            return (
              <li key={value}>
                <Link
                  href={buildHref(categoryId, filters, {
                    price: isActive ? '' : value,
                  })}
                  scroll={false}
                  prefetch={false}
                  aria-current={isActive || undefined}
                  className="group flex h-11 items-center gap-3 aria-[current]:font-semibold"
                >
                  <span className="border-muted group-aria-[current]:border-accent size-5 rounded-full border-2 group-aria-[current]:border-6" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      {hasFilters(filters) && (
        <Link
          href={buildHref(categoryId, filters, {
            query: '',
            size: '',
            price: '',
          })}
          scroll={false}
          prefetch={false}
          className="inline-flex h-11 items-center justify-center font-semibold underline underline-offset-4"
        >
          Limpar filtros
        </Link>
      )}
    </HangingTag>
  );
}
