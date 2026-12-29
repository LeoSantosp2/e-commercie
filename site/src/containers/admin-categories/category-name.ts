import type { Category } from '@/types/category';
import type { FormField } from '@/utils/form-fields';
import { normalizeText } from '@/utils/normalize-text';

export const NAME_FIELD: FormField<'name'> = {
  name: 'name',
  label: 'Nome',
  type: 'text',
  autoComplete: 'off',
  error: 'Digite o nome da categoria.',
  isValid: ({ name }) => normalizeText(name) !== '',
};

/** `ownId` é a categoria que está sendo renomeada, que pode manter o nome. */
export function getNameError(
  name: string,
  categories: Category[],
  ownId?: string,
) {
  if (!NAME_FIELD.isValid({ name })) return NAME_FIELD.error;

  const isTaken = categories.some(
    (category) =>
      category.id !== ownId &&
      normalizeText(category.name) === normalizeText(name),
  );

  return isTaken ? 'Já existe uma categoria com esse nome.' : undefined;
}
