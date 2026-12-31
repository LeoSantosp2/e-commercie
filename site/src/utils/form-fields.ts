export interface FieldRule<Values> {
  name: string;
  /** Exibida quando o valor é inválido. */
  error: string;
  isValid: (values: Values) => boolean;
}

export interface FormField<Name extends string> extends FieldRule<
  Record<Name, string>
> {
  name: Name;
  label: string;
  type: 'text' | 'email' | 'password';
  autoComplete: string;
}

/** Mensagem de cada campo inválido. */
export type FormErrors = Partial<Record<string, string>>;

export type FormFailure =
  | { status: 'invalid'; errors: FormErrors }
  | { status: 'failed'; message: string };

export type FormResult = { status: 'success' } | FormFailure;

/** A chamada ao servidor do site falhou, então não há resposta da API. */
export const REQUEST_ERROR: FormFailure = {
  status: 'failed',
  message: 'Não foi possível conectar ao servidor. Tente novamente mais tarde.',
};

export const EMAIL_FIELD: FormField<'email'> = {
  name: 'email',
  label: 'Email',
  type: 'email',
  autoComplete: 'email',
  error: 'Digite um email completo, como nome@exemplo.com.',
  isValid: ({ email }) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
};

/** De quem ganha uma conta, seja cliente ou funcionário. */
export const NEW_PASSWORD_FIELDS: FormField<'password' | 'confirmPassword'>[] =
  [
    {
      name: 'password',
      label: 'Senha',
      type: 'password',
      autoComplete: 'new-password',
      error: 'Use pelo menos 8 caracteres.',
      isValid: ({ password }) => password.length >= 8,
    },
    {
      name: 'confirmPassword',
      label: 'Confirmar senha',
      type: 'password',
      autoComplete: 'new-password',
      error: 'Digite a mesma senha nos dois campos.',
      isValid: ({ password, confirmPassword }) =>
        confirmPassword.length > 0 && confirmPassword === password,
    },
  ];

/**
 * Lê os campos como texto. Aceita qualquer valor porque também recebe a entrada
 * das Server Actions, que qualquer pessoa pode chamar.
 */
export function readFormValues<Name extends string>(
  fields: FormField<Name>[],
  data: unknown,
) {
  const form = data instanceof FormData ? data : new FormData();

  return Object.fromEntries(
    fields.map(({ name, type }) => {
      const value = String(form.get(name) ?? '');
      // Espaços fazem parte da senha
      return [name, type === 'password' ? value : value.trim()];
    }),
  ) as Record<Name, string>;
}

export function getFormErrors<Values>(
  fields: FieldRule<Values>[],
  values: Values,
): FormErrors {
  return Object.fromEntries(
    fields
      .filter(({ isValid }) => !isValid(values))
      .map(({ name, error }) => [name, error]),
  );
}

export function hasErrors(errors: FormErrors) {
  return Object.keys(errors).length > 0;
}
