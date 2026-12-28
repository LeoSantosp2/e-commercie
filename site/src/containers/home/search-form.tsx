import Form from 'next/form';

export function SearchForm({ query }: { query: string }) {
  return (
    <Form
      action="/#produtos"
      role="search"
      className="border-muted bg-field has-[input:focus-visible]:outline-accent flex w-full max-w-[640px] items-center rounded-[34px] border p-1.5 has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-3"
    >
      <input
        // Recria o campo quando a busca muda pela navegação
        key={query}
        type="search"
        name="q"
        defaultValue={query}
        aria-label="Pesquisar roupa"
        placeholder="Pesquisar uma roupa"
        autoComplete="off"
        // O contorno de foco aparece no formulário inteiro
        className="placeholder:text-muted h-[54px] min-w-0 flex-1 rounded-full px-[22px] text-lg outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      <button
        type="submit"
        aria-label="Pesquisar"
        className="bg-accent text-accent-foreground grid size-[54px] flex-none place-items-center rounded-full"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="M15.5 15.5L21 21" />
        </svg>
      </button>
    </Form>
  );
}
