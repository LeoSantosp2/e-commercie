import type { Address } from '@/types/customer';

import { getAddressTitle, toAddressValues } from './address';

interface AddressDetailsProps {
  address: Address;
  editButtonId: string;
  isLocked: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

const BUTTON_CLASSES =
  'h-11 font-medium underline underline-offset-4 aria-disabled:cursor-not-allowed aria-disabled:opacity-70';

/** Bloqueados, os botões mantêm o foco: quem usa deve ignorar o clique. */
export function AddressDetails({
  address,
  editButtonId,
  isLocked,
  onEdit,
  onDelete,
}: AddressDetailsProps) {
  const values = toAddressValues(address);
  const title = getAddressTitle(values);
  const lines = [
    values.complement,
    values.neighborhood,
    [values.city, values.state].filter(Boolean).join(', '),
    values.zipCode && `CEP ${values.zipCode}`,
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="min-w-0 wrap-anywhere">
        <h3 className="text-xl leading-[1.3] font-semibold tracking-[-0.02em]">
          {title}
        </h3>
        {lines.map((line, index) => (
          <p key={index}>{line}</p>
        ))}
      </div>
      <div className="flex gap-[22px]">
        <button
          type="button"
          id={editButtonId}
          aria-label={`Editar endereço ${title}`}
          aria-disabled={isLocked}
          onClick={onEdit}
          className={BUTTON_CLASSES}
        >
          Editar
        </button>
        <button
          type="button"
          aria-label={`Excluir endereço ${title}`}
          aria-disabled={isLocked}
          onClick={onDelete}
          className={BUTTON_CLASSES}
        >
          Excluir
        </button>
      </div>
    </div>
  );
}
