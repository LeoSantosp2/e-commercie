'use client';

import { useState, useTransition } from 'react';

import {
  getFormErrors,
  hasErrors,
  readFormValues,
  type FormErrors,
  type FormField,
  type FormResult,
} from '@/utils/form-fields';

type Feedback = Exclude<FormResult, { status: 'invalid' }> & {
  /** Algum campo mudou enquanto a API respondia. */
  wasEdited?: boolean;
};

/** A chamada ao servidor do site falhou, então não há resposta da API. */
const REQUEST_ERROR: Feedback = {
  status: 'failed',
  message: 'Não foi possível conectar ao servidor. Tente novamente mais tarde.',
};

const EDITED_ERROR: Feedback = {
  status: 'failed',
  message: 'Você mudou os dados durante o envio. Envie de novo.',
};

interface AccountFormProps<Name extends string> {
  /** Na ordem da tela. O campo `password` ganha o botão de mostrar a senha. */
  fields: FormField<Name>[];
  /** Server Action que valida de novo e chama a API. */
  action: (data: FormData) => Promise<FormResult>;
  submitLabel: string;
  pendingLabel: string;
  successMessage: React.ReactNode;
}

/** Os campos não são controlados: o que foi digitado continua após um erro. */
export function AccountForm<Name extends string>({
  fields,
  action,
  submitLabel,
  pendingLabel,
  successMessage,
}: AccountFormProps<Name>) {
  const [errors, setErrors] = useState<FormErrors>({});
  const [feedback, setFeedback] = useState<Feedback>();
  const [wasSubmitted, setWasSubmitted] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isPending, startTransition] = useTransition();

  function focusFirstInvalid(form: HTMLFormElement, invalid: FormErrors) {
    const field = fields.find(({ name }) => invalid[name]);

    if (field) form.querySelector<HTMLElement>(`#${field.name}`)?.focus();
  }

  function handleChange(event: React.ChangeEvent<HTMLFormElement>) {
    const changedField: string = event.target.name;

    setFeedback(undefined);
    if (!wasSubmitted) return;

    const newErrors = getFormErrors(
      fields,
      readFormValues(fields, new FormData(event.currentTarget)),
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
    const values = readFormValues(fields, data);
    const invalid = getFormErrors(fields, values);

    setWasSubmitted(true);
    setFeedback(undefined);
    setErrors(invalid);
    if (hasErrors(invalid)) return focusFirstInvalid(form, invalid);

    startTransition(async () => {
      const result = await action(data).catch(() => REQUEST_ERROR);

      const current = readFormValues(fields, new FormData(form));
      const edited = fields.filter(
        ({ name }) => current[name] !== values[name],
      );

      if (result.status === 'invalid') {
        // A recusa vale para o valor enviado, não para o digitado depois
        const refused = { ...result.errors };
        edited.forEach(({ name }) => delete refused[name]);

        setErrors({ ...getFormErrors(fields, current), ...refused });
        if (hasErrors(refused)) focusFirstInvalid(form, refused);
        else setFeedback(EDITED_ERROR);
        return;
      }

      const wasEdited = edited.length > 0;

      setFeedback({ ...result, wasEdited });
      if (result.status === 'success') {
        if (!wasEdited) form.reset();
        setErrors({});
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
      {fields.map(({ name, label, type, autoComplete }) => {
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
        {isPending ? pendingLabel : submitLabel}
      </button>
      <p
        role="status"
        className={`font-medium ${feedback?.status === 'failed' ? 'text-danger' : ''}`}
      >
        {feedback?.status === 'success' && successMessage}
        {feedback?.status === 'success' &&
          feedback.wasEdited &&
          ' O que você mudou durante o envio não foi incluído.'}
        {feedback?.status === 'failed' && feedback.message}
      </p>
    </form>
  );
}
