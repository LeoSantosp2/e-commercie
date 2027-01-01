'use client';

import { useId, useTransition } from 'react';
import { toast } from 'react-toastify';

import type { Customer } from '@/types/customer';

import { savePersonalData } from './actions';
import { PERSONAL_DATA_FIELDS, toPersonalData } from './personal-data';
import { ProfileFieldControl } from './profile-field-control';
import { useProfileForm } from './use-profile-form';

export function PersonalDataForm({ customer }: { customer: Customer }) {
  const id = useId();
  const { values, errors, failure, isPending, handleChange, handleSubmit } =
    useProfileForm({
      fields: PERSONAL_DATA_FIELDS,
      initialValues: toPersonalData(customer),
      transition: useTransition(),
      save: savePersonalData,
      onSave: () => toast.success('Dados salvos.'),
    });

  return (
    <form
      // Se for enviado antes da hidratação, os dados não vão para a URL
      method="post"
      noValidate
      aria-label="Dados pessoais"
      onSubmit={handleSubmit}
      className="flex flex-col gap-[18px]"
    >
      {PERSONAL_DATA_FIELDS.map((field) => (
        <ProfileFieldControl
          key={field.name}
          id={`${id}-${field.name}`}
          field={field}
          value={values[field.name]}
          error={errors[field.name]}
          isPending={isPending}
          onChange={handleChange}
        />
      ))}
      <button
        type="submit"
        // `disabled` tiraria o foco do botão durante o envio
        aria-disabled={isPending}
        className="bg-accent text-accent-foreground mt-2 h-[54px] rounded-full px-7 font-semibold aria-disabled:cursor-not-allowed aria-disabled:opacity-70"
      >
        {isPending ? 'Salvando...' : 'Salvar dados'}
      </button>
      <p role="status" className="text-danger font-medium">
        {failure}
      </p>
    </form>
  );
}
