'use server';

import { ApiError } from '@/services/api';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '@/services/categories';
import { countProducts } from '@/services/products';
import type { FormResult } from '@/utils/form-fields';
import { isUuid } from '@/utils/is-uuid';
import {
  refreshPages,
  runAsEmployee,
  type SaveResult,
} from '@/utils/run-as-employee';

import { getNameError, NAME_FIELD } from './category-name';

export type DeleteResult =
  | SaveResult
  | { status: 'has-products'; productCount: number };

/**
 * Confere o nome com a lista atual, que pode ter mudado desde que a página foi
 * aberta. A API não documenta uma recusa a nomes repetidos.
 */
async function saveName(
  input: unknown,
  save: (name: string) => Promise<void>,
  ownId?: string,
): Promise<FormResult> {
  const name = typeof input === 'string' ? input.trim() : '';
  const error = getNameError(name, await listCategories(), ownId);

  if (!error) await save(name);
  refreshPages();

  return error
    ? { status: 'invalid', errors: { name: error } }
    : { status: 'success' };
}

export async function addCategory(input: unknown): Promise<SaveResult> {
  return runAsEmployee(
    (accessToken) =>
      saveName(input, (name) => createCategory(name, accessToken)),
    [NAME_FIELD],
    'Falha ao cadastrar a categoria',
  );
}

export async function renameCategory(
  id: unknown,
  input: unknown,
): Promise<SaveResult> {
  return runAsEmployee<SaveResult>(
    async (accessToken) => {
      if (!isUuid(id)) return { status: 'not-found' };

      return saveName(
        input,
        (name) => updateCategory(id, name, accessToken),
        id,
      );
    },
    [NAME_FIELD],
    'Falha ao renomear a categoria',
  );
}

/** A API recusa a exclusão de uma categoria com produtos, sem dizer quantos. */
export async function removeCategory(id: unknown): Promise<DeleteResult> {
  return runAsEmployee<DeleteResult>(
    async (accessToken) => {
      if (!isUuid(id)) return { status: 'not-found' };

      try {
        await deleteCategory(id, accessToken);
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 400) throw error;

        const productCount = await countProducts(id);
        if (productCount === 0) throw error;

        refreshPages();
        return { status: 'has-products', productCount };
      }

      refreshPages();
      return { status: 'success' };
    },
    [NAME_FIELD],
    'Falha ao excluir a categoria',
  );
}
