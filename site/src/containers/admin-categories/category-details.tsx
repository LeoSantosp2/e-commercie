import { EditDeleteButtons } from '@/components/edit-delete-buttons';

import type { CategoryWithCount } from './get-categories';

interface CategoryDetailsProps {
  category: CategoryWithCount;
  editButtonId: string;
  /** Outra exclusão está em andamento. */
  isLocked: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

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
      <EditDeleteButtons
        name={name}
        editButtonId={editButtonId}
        isDeleteLocked={isLocked}
        onEdit={onEdit}
        onDelete={onDelete}
        className="-ml-3"
      />
    </>
  );
}
