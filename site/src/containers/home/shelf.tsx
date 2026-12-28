import Link from 'next/link';

import { ProductCard } from '@/components/product-card';

import type { ShelfData } from './get-shelves';

/** No design, uma prateleira larga é seguida de duas que dividem a linha. */
const STYLES = [
  {
    wall: 'basis-full bg-wall-blue [--rail:var(--color-rail-blue)]',
    imageWidth: 'max-w-[270px]',
  },
  {
    wall: 'basis-[420px] bg-wall-peach [--rail:var(--color-rail-peach)]',
    imageWidth: 'max-w-[190px]',
  },
  {
    wall: 'basis-[420px] bg-wall-green [--rail:var(--color-rail-green)]',
    imageWidth: 'max-w-[190px]',
  },
];

interface ShelfProps {
  shelf: ShelfData;
  /** Posição na página, que define a cor e a largura. */
  index: number;
}

export function Shelf({ shelf, index }: ShelfProps) {
  const { category, items } = shelf;
  const { wall, imageWidth } = STYLES[index % STYLES.length];
  const titleId = `shelf-${category.id}`;

  return (
    <section
      aria-labelledby={titleId}
      className={`min-w-0 grow overflow-hidden rounded-3xl ${wall}`}
    >
      <h2 id={titleId} className="px-7 pt-3.5 text-2xl font-semibold">
        <Link
          href={`/categoria/${category.id}`}
          className="inline-flex min-h-11 items-center gap-2"
        >
          {category.name}
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 5l7 7-7 7" />
          </svg>
        </Link>
      </h2>
      <ul className="grid auto-cols-[minmax(170px,1fr)] grid-flow-col overflow-x-auto pt-[18px] [scrollbar-color:var(--rail)_transparent] [scrollbar-width:thin]">
        {items.map(({ product, image }) => (
          <li key={product.id}>
            <ProductCard
              product={product}
              image={image}
              imageWidth={imageWidth}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
