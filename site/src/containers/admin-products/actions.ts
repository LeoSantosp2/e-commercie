'use server';

import { createProduct } from '@/services/products';
import { getFormErrors, hasErrors } from '@/utils/form-fields';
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

/** `not-found` indica que a categoria escolhida não existe mais. */
export async function addProduct(input: unknown): Promise<SaveResult> {
  return runAsEmployee<SaveResult>(
    async (accessToken) => {
      const values = readProductValues(input);
      const errors = getFormErrors(PRODUCT_FIELDS, values);

      if (hasErrors(errors)) return { status: 'invalid', errors };

      await createProduct(toNewProduct(values), accessToken);
      refreshPages();

      return { status: 'success' };
    },
    PRODUCT_FIELDS,
    'Falha ao cadastrar o produto',
  );
}
