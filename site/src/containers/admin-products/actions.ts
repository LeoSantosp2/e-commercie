'use server';

import { ApiError } from '@/services/api';
import {
  createProduct,
  deleteImage,
  deleteProduct,
  getProduct,
  listProductImages,
  updateProduct,
  uploadProductImage,
} from '@/services/products';
import type { ProductImage } from '@/types/image';
import type { Product } from '@/types/product';
import {
  getFormErrors,
  hasErrors,
  type FormFailure,
} from '@/utils/form-fields';
import { isUuid } from '@/utils/is-uuid';
import {
  refreshPages,
  runAsEmployee,
  type SaveResult,
} from '@/utils/run-as-employee';

import {
  PRODUCT_FIELDS,
  readProductValues,
  toNewProduct,
} from './product-fields';
import { getImageError, getSizeError } from './product-images';

type NotFound = { status: 'not-found' };

export type AddResult =
  | { status: 'success'; id: string }
  | FormFailure
  | NotFound;

export type EditResult = SaveResult | { status: 'category-not-found' };

export type OpenResult =
  | { status: 'success'; product: Product; images: ProductImage[] }
  | FormFailure
  | NotFound;

function isApiError(error: unknown, status: number): error is ApiError {
  return error instanceof ApiError && error.status === status;
}

/** `not-found` indica que a categoria escolhida não existe mais. */
export async function addProduct(input: unknown): Promise<AddResult> {
  return runAsEmployee<AddResult>(
    async (accessToken) => {
      const values = readProductValues(input);
      const errors = getFormErrors(PRODUCT_FIELDS, values);

      if (hasErrors(errors)) return { status: 'invalid', errors };

      const id = await createProduct(toNewProduct(values), accessToken);
      refreshPages();

      return { status: 'success', id };
    },
    PRODUCT_FIELDS,
    'Falha ao cadastrar o produto',
  );
}

/** Lê o produto na hora de editar: a lista pode estar desatualizada. */
export async function openProduct(id: unknown): Promise<OpenResult> {
  return runAsEmployee<OpenResult>(
    async () => {
      if (!isUuid(id)) return { status: 'not-found' };

      const [product, images] = await Promise.all([
        getProduct(id),
        listProductImages(id),
      ]);

      return { status: 'success', product, images };
    },
    [],
    'Falha ao abrir o produto',
  );
}

/** `not-found` indica que o próprio produto não existe mais. */
export async function editProduct(
  id: unknown,
  input: unknown,
): Promise<EditResult> {
  return runAsEmployee<EditResult>(
    async (accessToken) => {
      if (!isUuid(id)) return { status: 'not-found' };

      const values = readProductValues(input);
      const errors = getFormErrors(PRODUCT_FIELDS, values);

      if (hasErrors(errors)) return { status: 'invalid', errors };

      try {
        await updateProduct(id, toNewProduct(values), accessToken);
      } catch (error) {
        if (!isApiError(error, 404)) throw error;

        // O 404 serve para o produto e para a categoria. Se for o produto, esta
        // busca também falha com 404
        await getProduct(id);
        refreshPages();
        return { status: 'category-not-found' };
      }

      refreshPages();
      return { status: 'success' };
    },
    PRODUCT_FIELDS,
    'Falha ao salvar o produto',
  );
}

export async function removeProduct(id: unknown): Promise<SaveResult> {
  return runAsEmployee<SaveResult>(
    async (accessToken) => {
      if (!isUuid(id)) return { status: 'not-found' };

      await deleteProduct(id, accessToken);
      refreshPages();

      return { status: 'success' };
    },
    [],
    'Falha ao excluir o produto',
  );
}

/**
 * Recebe o arquivo em `image`. Uma foto por vez: o envio fica pequeno, e após
 * uma falha só as que faltam são enviadas de novo. Não atualiza as páginas, o
 * que cabe a `refreshProducts` depois da última.
 */
export async function uploadImage(
  productId: unknown,
  data: unknown,
): Promise<SaveResult> {
  return runAsEmployee<SaveResult>(
    async (accessToken) => {
      if (!isUuid(productId)) return { status: 'not-found' };

      const file = data instanceof FormData ? data.get('image') : null;
      if (!(file instanceof File)) {
        return { status: 'failed', message: 'Escolha uma foto.' };
      }

      const message = getImageError(file);
      if (message) return { status: 'failed', message };

      try {
        await uploadProductImage(productId, file, accessToken);
      } catch (error) {
        // A mensagem da API para este caso não explica o motivo
        if (
          isApiError(error, 400) &&
          Object(error.details).code === 'LIMIT_FILE_SIZE'
        ) {
          return { status: 'failed', message: getSizeError(file.name) };
        }
        throw error;
      }

      return { status: 'success' };
    },
    [],
    'Falha ao enviar a foto',
  );
}

/** Também não atualiza as páginas: veja `uploadImage`. */
export async function removeImage(id: unknown): Promise<SaveResult> {
  return runAsEmployee<SaveResult>(
    async (accessToken) => {
      if (!isUuid(id)) return { status: 'not-found' };

      try {
        await deleteImage(id, accessToken);
      } catch (error) {
        // Outro funcionário já removeu a foto
        if (!isApiError(error, 404)) throw error;
      }

      return { status: 'success' };
    },
    [],
    'Falha ao remover a foto',
  );
}

/** Mostra as fotos que mudaram, na lista e na loja. */
export async function refreshProducts(): Promise<SaveResult> {
  return runAsEmployee<SaveResult>(
    async () => {
      refreshPages();

      return { status: 'success' };
    },
    [],
    'Falha ao atualizar os produtos',
  );
}
