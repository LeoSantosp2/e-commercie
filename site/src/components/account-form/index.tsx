'use client';

import { useState, useTransition } from 'react';
import { toast } from 'react-toastify';

import {
  getFormErrors,
  hasErrors,
  readFormValues,
  type FormErrors,
  type FormField,
  type FormResult,
} from '@/utils/form-fields';
import { sendAction } from '@/utils/send-action';

import { AccountField } from './account-field';

interface AccountFormProps<Name extends string> {
  /** Na ordem da tela. O campo `password` ganha o botão de mostrar a senha. */
  fields: FormField<Name>[];
  /** Server Action que valida de novo e chama a API. */
  action: (data: FormData) => Promise<FormResult>;
  submitLabel: string;
  pendingLabel: string;
  /** Uma função recebe o que foi enviado. */
  successMessage: string | ((values: Record<Name, string>) => string);
  /** Sai da tela. Sem isto, o formulário é limpo para um novo envio. */
  onSuccess?: () => void;
}

/** Os campos não são controlados: o que foi digitado continua após um erro. */
export function AccountForm<Name extends string>({
  fields,
  action,
  submitLabel,
  pendingLabel,
  successMessage,
  onSuccess,
}: AccountFormProps<Name>) {
  const [errors, setErrors] = useState<FormErrors>({});
  const [failure, setFailure] = useState<string>();
  const [wasSubmitted, setWasSubmitted] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isPending, startTransition] = useTransition();

  function focusFirstInvalid(form: HTMLFormElement, invalid: FormErrors) {
    const field = fields.find(({ name }) => invalid[name]);

    if (field) form.querySelector<HTMLElement>(`#${field.name}`)?.focus();
  }

  function handleChange(event: React.ChangeEvent<HTMLFormElement>) {
    const changedField: string = event.target.name;

    setFailure(undefined);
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
    setFailure(undefined);
    setErrors(invalid);
    if (hasErrors(invalid)) return focusFirstInvalid(form, invalid);

    startTransition(async () => {
      const result = await sendAction(action(data));

      if (result.status === 'failed') return setFailure(result.message);

      const message =
        typeof successMessage === 'function'
          ? successMessage(values)
          : successMessage;

      if (result.status === 'success' && onSuccess) {
        toast.success(message);
        // Em uma transição, o botão fica ocupado até a outra página abrir
        return startTransition(onSuccess);
      }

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
        else setFailure('Você mudou os dados durante o envio. Envie de novo.');
        return;
      }

      if (edited.length > 0) {
        toast.success(
          `${message} O que você mudou durante o envio não foi incluído.`,
        );
      } else {
        toast.success(message);
        form.reset();
      }
      setErrors({});
      setWasSubmitted(false);
      setIsPasswordVisible(false);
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
      {fields.map(({ name, label, type, autoComplete }) => (
        <AccountField
          key={name}
          id={name}
          name={name}
          label={label}
          type={type}
          autoComplete={autoComplete}
          required
          error={errors[name]}
          isPasswordVisible={isPasswordVisible}
          onTogglePassword={
            name === 'password'
              ? () => setIsPasswordVisible(!isPasswordVisible)
              : undefined
          }
        />
      ))}
      <button
        type="submit"
        // `disabled` tiraria o foco do botão durante o envio
        aria-disabled={isPending}
        className="bg-accent text-accent-foreground mt-2.5 h-14 rounded-full text-lg font-semibold aria-disabled:cursor-not-allowed aria-disabled:opacity-70"
      >
        {isPending ? pendingLabel : submitLabel}
      </button>
      <p role="status" className="text-danger font-medium">
        {failure}
      </p>
    </form>
  );
}
