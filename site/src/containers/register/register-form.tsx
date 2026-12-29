'use client';

import { useState, useTransition } from 'react';

import { registerCustomer, type RegisterResult } from './actions';
import {
  getRegisterErrors,
  hasErrors,
  readRegisterValues,
  REGISTER_FIELDS,
  type RegisterErrors,
} from './register-fields';

type Feedback = Exclude<RegisterResult, { status: 'invalid' }>;

/** A chamada ao servidor do site falhou, então não há resposta da API. */
const REQUEST_ERROR: Feedback = {
  status: 'failed',
  message: 'Não foi possível conectar ao servidor. Tente novamente mais tarde.',
};

function focusFirstInvalid(form: HTMLFormElement, errors: RegisterErrors) {
  const field = REGISTER_FIELDS.find(({ name }) => errors[name]);

  if (field) form.querySelector<HTMLElement>(`#${field.name}`)?.focus();
}

/** Os campos não são controlados: o que foi digitado continua após um erro. */
export function RegisterForm() {
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [feedback, setFeedback] = useState<Feedback>();
  const [wasSubmitted, setWasSubmitted] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleChange(event: React.ChangeEvent<HTMLFormElement>) {
    const changedField: string = event.target.name;

    setFeedback(undefined);
    if (!wasSubmitted) return;

    const newErrors = getRegisterErrors(
      readRegisterValues(new FormData(event.currentTarget)),
    );
    // Um email recusado pela API continua recusado até mudar
    if (changedField !== 'email') newErrors.email ??= errors.email;
    setErrors(newErrors);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const invalidFields = getRegisterErrors(readRegisterValues(data));

    setWasSubmitted(true);
    setFeedback(undefined);
    setErrors(invalidFields);
    if (hasErrors(invalidFields)) return focusFirstInvalid(form, invalidFields);

    startTransition(async () => {
      const result = await registerCustomer(data).catch(() => REQUEST_ERROR);

      if (result.status === 'invalid') {
        setErrors(result.errors);
        focusFirstInvalid(form, result.errors);
        return;
      }

      setFeedback(result);
      if (result.status === 'created') {
        form.reset();
        setWasSubmitted(false);
        setIsPasswordVisible(false);
      }
    });
  }

  return (
    <form
      // Se for enviado antes da hidratação, a senha não vai para a URL
      method="post"
      noValidate
      onChange={handleChange}
      onSubmit={handleSubmit}
      className="flex flex-col gap-[18px]"
    >
      {REGISTER_FIELDS.map(({ name, label, type, autoComplete }) => {
        const error = errors[name];
        const errorId = `${name}-error`;

        return (
          <div key={name} className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor={name} className="font-medium">
              {label}
            </label>
            <div className="relative">
              <input
                id={name}
                name={name}
                type={type === 'password' && isPasswordVisible ? 'text' : type}
                autoComplete={autoComplete}
                required
                aria-invalid={!!error}
                aria-describedby={error ? errorId : undefined}
                className={`border-muted text-input focus-visible:border-accent focus-visible:shadow-accent aria-invalid:not-focus-visible:border-danger h-11 w-full border-b-2 focus-visible:shadow-[0_2px_0] focus-visible:outline-hidden ${name === 'password' ? 'pr-24' : ''}`}
              />
              {name === 'password' && (
                <button
                  type="button"
                  onClick={() => setIsPasswordVisible(!isPasswordVisible)}
                  className="text-muted absolute top-0 right-2 h-11 px-3 text-sm font-semibold"
                >
                  {isPasswordVisible ? 'Ocultar' : 'Mostrar'}
                  <span className="sr-only"> senha</span>
                </button>
              )}
            </div>
            {error && (
              <p id={errorId} className="text-danger text-sm leading-[1.4]">
                {error}
              </p>
            )}
          </div>
        );
      })}
      <button
        type="submit"
        // `disabled` tiraria o foco do botão durante o envio
        aria-disabled={isPending}
        className="bg-accent text-accent-foreground mt-2.5 h-14 rounded-full text-lg font-semibold aria-disabled:cursor-not-allowed aria-disabled:opacity-70"
      >
        {isPending ? 'Criando conta...' : 'Criar conta'}
      </button>
      <p
        role="status"
        className={`font-medium ${feedback?.status === 'failed' ? 'text-danger' : ''}`}
      >
        {feedback?.status === 'created' &&
          'Conta criada. Agora é só entrar com seu email e senha.'}
        {feedback?.status === 'failed' && feedback.message}
      </p>
    </form>
  );
}
