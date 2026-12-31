'use client';

import { createContext, useContext } from 'react';

export interface ProductReference {
  id: string;
  name: string;
}

export interface ListMessageContent {
  text: string;
  isError?: boolean;
}

interface ProductActions {
  /** Um produto está sendo aberto, salvo ou excluído. */
  isLocked: boolean;
  /** Exibida acima da lista. */
  message?: ListMessageContent;
  onEdit: (product: ProductReference) => void;
  onDelete: (product: ProductReference) => void;
  /** Trocar de formulário durante o envio esconderia o resultado dele. */
  setIsSaving: (isSaving: boolean) => void;
}

/** Liga a lista, na página, ao formulário, no layout. */
export const ProductActionsContext = createContext<ProductActions>({
  isLocked: false,
  onEdit: () => {},
  onDelete: () => {},
  setIsSaving: () => {},
});

export function useProductActions() {
  return useContext(ProductActionsContext);
}

export function getEditButtonId(id: string) {
  return `edit-product-${id}`;
}
