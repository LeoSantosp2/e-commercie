import type { CategoryWithCount } from './get-categories';

interface CategoryDetailsProps {
  category: CategoryWithCount;
  editButtonId: string;
  /** Outra exclusão está em andamento. */
  isLocked: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

const BUTTON_CLASSES =
  'grid size-11 place-items-center rounded-full aria-disabled:cursor-not-allowed aria-disabled:opacity-70';

const ICON_PROPS = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

export function formatProductCount(count: number) {
  if (count === 0) return 'Nenhum produto';

  return count === 1 ? '1 produto' : `${count} produtos`;
}

export function CategoryDetails({
  category: { name, productCount },
  editButtonId,
  isLocked,
  onEdit,
  onDelete,
}: CategoryDetailsProps) {
  return (
    <>
      <div className="flex flex-1 flex-col gap-1.5">
        <h2 className="text-panel leading-[1.15] font-semibold tracking-[-0.03em] wrap-anywhere">
          {name}
        </h2>
        <p className="text-muted">
          {productCount === null
            ? 'Quantidade de produtos indisponível'
            : formatProductCount(productCount)}
        </p>
      </div>
      <div className="-ml-3 flex">
        <button
          type="button"
          id={editButtonId}
          aria-label={`Editar ${name}`}
          title="Editar"
          onClick={onEdit}
          className={BUTTON_CLASSES}
        >
          <svg {...ICON_PROPS}>
            <path d="M4 20l1-4.5L16.5 4l3.5 3.5L8.5 19z" />
          </svg>
        </button>
        <button
          type="button"
          aria-label={`Excluir ${name}`}
          title="Excluir"
          aria-disabled={isLocked}
          onClick={onDelete}
          className={BUTTON_CLASSES}
        >
          <svg {...ICON_PROPS}>
            <path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5" />
          </svg>
        </button>
      </div>
    </>
  );
}
