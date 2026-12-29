'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { ApiError } from '@/services/api';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '@/services/categories';
import { countProducts } from '@/services/products';
import { requireEmployee } from '@/utils/employee-access';
import type { FormResult } from '@/utils/form-fields';
import { isUuid } from '@/utils/is-uuid';
import { getAccessToken } from '@/utils/session';
import { toFormFailure } from '@/utils/to-form-failure';

import { getNameError, NAME_FIELD } from './category-name';

export type SaveResult =
  | FormResult
  /** Outro funcionário pode ter excluído a categoria. */
  | { status: 'not-found' };

export type DeleteResult =
  | SaveResult
  | { status: 'has-products'; productCount: number };

/**
 * Atualiza esta página e descarta as que o navegador guardou da loja. Não é
 * chamada após uma falha da API: a página também falharia, e o que foi digitado
 * se perderia.
 */
function refreshPages() {
  revalidatePath('/', 'layout');
}

/**
 * Qualquer pessoa pode chamar uma Server Action, então nada roda antes de
 * confirmar o acesso. Quem não é funcionário vai para o login. As falhas da API
 * viram um resultado, para a tela continuar como estava.
 */
async function runAsEmployee<T>(
  operation: (accessToken?: string) => Promise<T>,
  failure: string,
) {
  try {
    await requireEmployee();

    return await operation(await getAccessToken());
  } catch (error) {
    if (error instanceof ApiError) {
      // A sessão terminou ou o papel mudou depois da confirmação
      if ([401, 403].includes(error.status)) redirect('/admin/login');

      if (error.status === 404) {
        refreshPages();
        return { status: 'not-found' } as const;
      }
    }

    return toFormFailure(error, [NAME_FIELD], failure);
  }
}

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
    'Falha ao cadastrar a categoria',
  );
}

export async function renameCategory(
  id: unknown,
  input: unknown,
): Promise<SaveResult> {
  return runAsEmployee<SaveResult>(async (accessToken) => {
    if (!isUuid(id)) return { status: 'not-found' };

    return saveName(input, (name) => updateCategory(id, name, accessToken), id);
  }, 'Falha ao renomear a categoria');
}

/** A API recusa a exclusão de uma categoria com produtos, sem dizer quantos. */
export async function removeCategory(id: unknown): Promise<DeleteResult> {
  return runAsEmployee<DeleteResult>(async (accessToken) => {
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
  }, 'Falha ao excluir a categoria');
}
