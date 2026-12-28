import Form from 'next/form';

import { buildHref, type Filters } from './filters';

interface SearchFormProps {
  categoryId: string;
  filters: Filters;
}

export function SearchForm({ categoryId, filters }: SearchFormProps) {
  // O formulário substitui a query string: os outros filtros vão em campos ocultos
  const action = `/categoria/${categoryId}`;
  const hidden = new URLSearchParams(
    buildHref(categoryId, filters, { query: '' }).split('?')[1],
  );

  return (
    <Form
      action={action}
      role="search"
      className="relative order-last w-full min-[821px]:order-none min-[821px]:w-auto min-[821px]:flex-[0_1_460px]"
    >
      {[...hidden].map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <input
        // Recria o campo quando a busca muda pela navegação
        key={filters.query}
        type="search"
        name="q"
        defaultValue={filters.query}
        aria-label="Pesquisar nesta categoria"
        placeholder="Pesquisar nesta categoria"
        autoComplete="off"
        className="border-muted bg-field placeholder:text-muted h-12 w-full rounded-full border pr-5 pl-12 [&::-webkit-search-cancel-button]:hidden"
      />
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        aria-hidden="true"
        className="pointer-events-none absolute top-3.5 left-[18px]"
      >
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="M15.5 15.5L21 21" />
      </svg>
    </Form>
  );
}
