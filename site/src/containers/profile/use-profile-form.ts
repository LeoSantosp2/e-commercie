import { useState, type useTransition } from 'react';

import { getFormErrors, hasErrors, type FormErrors } from '@/utils/form-fields';
import { sendAction } from '@/utils/send-action';

import type { ProfileResult } from './actions';
import { getDigits } from './masks';
import { readValues, type ProfileField, type Values } from './profile-fields';

interface ProfileFormOptions<Name extends string> {
  fields: ProfileField<Name>[];
  initialValues: Values<Name>;
  /** De quem usa o formulário, que pode bloquear outros botões no envio. */
  transition: ReturnType<typeof useTransition>;
  /** Server Action que valida de novo e chama a API. */
  save: (values: Values<Name>) => Promise<ProfileResult>;
  /** Recebe os valores como foram salvos, sem espaços em volta. */
  onSave: (values: Values<Name>) => void;
  /** Sem isto, a mensagem da API aparece no formulário. */
  onNotFound?: () => void;
}

/** Aplica a máscara sem levar o cursor para o fim do campo. */
export function applyMask(
  input: HTMLInputElement,
  mask: (text: string) => string,
  inputType = '',
) {
  const masked = mask(input.value);
  if (masked === input.value) return;

  const caret = input.selectionStart ?? input.value.length;
  let digitsLeft = getDigits(input.value.slice(0, caret)).length;
  let position = 0;

  while (digitsLeft > 0 && position < masked.length) {
    if (/\d/.test(masked[position])) digitsLeft -= 1;
    position += 1;
  }

  // O separador apagado com Delete volta: sem isto, o cursor não passaria por ele
  if (/^delete.*Forward$/.test(inputType)) {
    while (position < masked.length && /\D/.test(masked[position])) {
      position += 1;
    }
  }

  // Antes do React, que só mexe no campo, e no cursor, se o valor for outro
  input.value = masked;
  input.setSelectionRange(position, position);
}

/** Estado dos formulários do perfil. O que foi digitado continua após um erro. */
export function useProfileForm<Name extends string>({
  fields,
  initialValues,
  transition: [isPending, startTransition],
  save,
  onSave,
  onNotFound,
}: ProfileFormOptions<Name>) {
  const [values, setValues] = useState(initialValues);
  const [wasSubmitted, setWasSubmitted] = useState(false);
  /** Recusas do servidor, que valem até o campo mudar. */
  const [refusals, setRefusals] = useState<FormErrors>({});
  const [failure, setFailure] = useState<string>();

  const invalid = getFormErrors(fields, values);
  const errors: FormErrors = wasSubmitted
    ? Object.fromEntries(
        fields.map(({ name }) => [name, refusals[name] ?? invalid[name]]),
      )
    : {};

  function focusFirstInvalid(form: HTMLFormElement, found: FormErrors) {
    const field = fields.find(({ name }) => found[name]);
    const control = field && form.elements.namedItem(field.name);

    if (control instanceof HTMLElement) control.focus();
  }

  function handleChange(
    { name, mask }: ProfileField<Name>,
    {
      target: control,
      nativeEvent,
    }: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) {
    // Um <select> não tem `readOnly`
    if (isPending) return;

    if (mask && control instanceof HTMLInputElement) {
      applyMask(control, mask, (nativeEvent as InputEvent).inputType);
    }
    setValues({ ...values, [name]: control.value });
    setRefusals({ ...refusals, [name]: undefined });
    setFailure(undefined);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    const form = event.currentTarget;

    setWasSubmitted(true);
    setRefusals({});
    setFailure(undefined);
    if (hasErrors(invalid)) return focusFirstInvalid(form, invalid);

    startTransition(async () => {
      const result = await sendAction(save(values));

      // Em uma transição, a tela muda junto com os dados atualizados
      startTransition(() => {
        switch (result.status) {
          case 'success':
            setWasSubmitted(false);
            return onSave(readValues(fields, values));
          case 'invalid':
            setRefusals(result.errors);
            return focusFirstInvalid(form, result.errors);
          case 'not-found':
            if (onNotFound) return onNotFound();
            return setFailure(result.message);
          default:
            return setFailure(result.message);
        }
      });
    });
  }

  return { values, errors, failure, isPending, handleChange, handleSubmit };
}
