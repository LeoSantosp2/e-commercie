export type RegisterFieldName =
  | 'name'
  | 'email'
  | 'password'
  | 'confirmPassword';

export type RegisterValues = Record<RegisterFieldName, string>;

/** Mensagem de cada campo inválido. */
export type RegisterErrors = Partial<Record<RegisterFieldName, string>>;

interface RegisterField {
  name: RegisterFieldName;
  label: string;
  type: 'text' | 'email' | 'password';
  autoComplete: string;
  error: string;
  isValid: (values: RegisterValues) => boolean;
}

/** Na ordem da tela. */
export const REGISTER_FIELDS: RegisterField[] = [
  {
    name: 'name',
    label: 'Nome',
    type: 'text',
    autoComplete: 'name',
    error: 'Digite seu nome.',
    isValid: ({ name }) => name.length > 1,
  },
  {
    name: 'email',
    label: 'Email',
    type: 'email',
    autoComplete: 'email',
    error: 'Digite um email completo, como nome@exemplo.com.',
    isValid: ({ email }) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
  },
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

export function readRegisterValues(data: FormData): RegisterValues {
  const read = (name: RegisterFieldName) => String(data.get(name) ?? '');

  return {
    name: read('name').trim(),
    email: read('email').trim(),
    // Espaços fazem parte da senha
    password: read('password'),
    confirmPassword: read('confirmPassword'),
  };
}

export function getRegisterErrors(values: RegisterValues): RegisterErrors {
  return Object.fromEntries(
    REGISTER_FIELDS.filter(({ isValid }) => !isValid(values)).map(
      ({ name, error }) => [name, error],
    ),
  );
}

export function hasErrors(errors: RegisterErrors) {
  return Object.keys(errors).length > 0;
}
