'use client';

import { EditDeleteButtons } from '@/components/edit-delete-buttons';

import {
  getEditButtonId,
  useProductActions,
  type ProductReference,
} from './product-actions-context';

export function ProductRowActions({ id, name }: ProductReference) {
  const { isLocked, onEdit, onDelete } = useProductActions();

  return (
    <EditDeleteButtons
      name={name}
      editButtonId={getEditButtonId(id)}
      isEditLocked={isLocked}
      isDeleteLocked={isLocked}
      onEdit={() => onEdit({ id, name })}
      onDelete={() => onDelete({ id, name })}
      className="justify-end"
    />
  );
}
