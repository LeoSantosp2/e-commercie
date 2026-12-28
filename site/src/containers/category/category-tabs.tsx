import Link from 'next/link';

import type { Category } from '@/types/category';

interface CategoryTabsProps {
  categories: Category[];
  currentId: string;
}

export function CategoryTabs({ categories, currentId }: CategoryTabsProps) {
  return (
    <nav aria-label="Categorias" className="max-w-full">
      {/* O espaço extra evita que a rolagem corte o contorno de foco */}
      <ul className="-m-1.5 flex gap-x-7 overflow-x-auto p-1.5 [scrollbar-width:none]">
        {categories.map(({ id, name }) => (
          <li key={id} className="flex-none">
            <Link
              href={`/categoria/${id}`}
              aria-current={id === currentId ? 'page' : undefined}
              className="aria-[current]:border-foreground inline-flex h-11 items-center border-b-3 border-transparent whitespace-nowrap aria-[current]:font-semibold"
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
