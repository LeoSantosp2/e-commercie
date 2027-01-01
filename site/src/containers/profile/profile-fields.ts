import type { FieldRule } from '@/utils/form-fields';

/** Os valores como aparecem na tela, com máscara. */
export type Values<Name extends string> = Record<Name, string>;

export interface ProfileField<Name extends string> extends FieldRule<
  Values<Name>
> {
  name: Name;
  label: string;
  autoComplete: string;
  isOptional?: boolean;
  type?: 'tel';
  inputMode?: 'numeric';
  placeholder?: string;
  mask?: (text: string) => string;
  /** Com isto, o campo é uma lista. */
  options?: { emptyLabel: string; values: string[] };
}

/** Lê a entrada da Server Action, que qualquer pessoa pode chamar. */
export function readValues<Name extends string>(
  fields: ProfileField<Name>[],
  input: unknown,
) {
  const data = Object(input);

  return Object.fromEntries(
    fields.map(({ name }) => {
      const value = data[name];
      return [name, typeof value === 'string' ? value.trim() : ''];
    }),
  ) as Values<Name>;
}
