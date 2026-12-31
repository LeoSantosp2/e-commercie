interface EditDeleteButtonsProps {
  /** O que será editado ou excluído, para o nome dos botões. */
  name: string;
  editButtonId: string;
  isEditLocked?: boolean;
  isDeleteLocked: boolean;
  onEdit: () => void;
  onDelete: () => void;
  className?: string;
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

/** Bloqueados, os botões mantêm o foco: quem usa deve ignorar o clique. */
export function EditDeleteButtons({
  name,
  editButtonId,
  isEditLocked,
  isDeleteLocked,
  onEdit,
  onDelete,
  className = '',
}: EditDeleteButtonsProps) {
  return (
    <div className={`flex ${className}`}>
      <button
        type="button"
        id={editButtonId}
        aria-label={`Editar ${name}`}
        title="Editar"
        aria-disabled={isEditLocked}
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
        aria-disabled={isDeleteLocked}
        onClick={onDelete}
        className={BUTTON_CLASSES}
      >
        <svg {...ICON_PROPS}>
          <path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5" />
        </svg>
      </button>
    </div>
  );
}
