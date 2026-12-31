import { ListMessage } from './list-message';

export const LIST_TITLE_ID = 'products-title';
export const LIST_ERROR =
  'Não foi possível carregar os produtos agora. Tente novamente em instantes.';

/** Para quando o controle usado some da tela. */
export function focusListTitle(options?: FocusOptions) {
  document.getElementById(LIST_TITLE_ID)?.focus(options);
}

interface ProductListSectionProps {
  search?: React.ReactNode;
  children: React.ReactNode;
}

export function ProductListSection({
  search,
  children,
}: ProductListSectionProps) {
  return (
    <section
      aria-labelledby={LIST_TITLE_ID}
      className="flex flex-col gap-[18px]"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2
          id={LIST_TITLE_ID}
          // Recebe o foco ao mudar de página, quando o link usado some
          tabIndex={-1}
          className="text-4xl font-semibold"
        >
          Produtos
        </h2>
        {search}
      </div>
      <ListMessage />
      {children}
    </section>
  );
}
