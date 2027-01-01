'use client';

import { useId, type useTransition } from 'react';

import type { Address } from '@/types/customer';

import { addAddress, editAddress } from './actions';
import { ADDRESS_FIELDS, toAddressValues, type AddressValues } from './address';
import { ProfileFieldControl } from './profile-field-control';
import { useProfileForm } from './use-profile-form';

interface AddressFormProps {
  /** O endereço a editar. Sem ele, o formulário cadastra um novo. */
  address?: Address;
  transition: ReturnType<typeof useTransition>;
  /** Cadastra o endereço novo. */
  add?: typeof addAddress;
  onSave: (values: AddressValues) => void;
  onNotFound?: () => void;
  /** Sem isto, o formulário já começa aberto e não pode ser fechado. */
  onCancel?: () => void;
}

/** Em uma grade de seis colunas. */
const FIELD_CLASSES: Record<keyof AddressValues, string> = {
  address: 'col-span-6',
  number: 'col-span-2',
  complement: 'col-span-4',
  neighborhood: 'col-span-3',
  zipCode: 'col-span-3',
  city: 'col-span-4',
  state: 'col-span-2',
};

export function AddressForm({
  address,
  transition,
  add = addAddress,
  onSave,
  onNotFound,
  onCancel,
}: AddressFormProps) {
  const id = useId();
  const { values, errors, failure, isPending, handleChange, handleSubmit } =
    useProfileForm({
      fields: ADDRESS_FIELDS,
      initialValues: toAddressValues(address),
      transition,
      save: (newValues) =>
        address ? editAddress(address.id, newValues) : add(newValues),
      onSave,
      onNotFound,
    });

  return (
    <form
      noValidate
      aria-labelledby={`${id}-title`}
      onSubmit={handleSubmit}
      className="flex flex-col gap-[18px]"
    >
      <h3
        id={`${id}-title`}
        className="text-xl leading-[1.3] font-semibold tracking-[-0.02em]"
      >
        {address ? 'Editar endereço' : 'Novo endereço'}
      </h3>
      <div className="grid grid-cols-6 items-start gap-x-3.5 gap-y-4">
        {ADDRESS_FIELDS.map((field, index) => (
          <div key={field.name} className={FIELD_CLASSES[field.name]}>
            <ProfileFieldControl
              id={`${id}-${field.name}`}
              field={field}
              value={values[field.name]}
              error={errors[field.name]}
              isPending={isPending}
              // O botão que abriu o formulário, se havia um, acabou de sumir
              autoFocus={index === 0 && !!onCancel}
              onChange={handleChange}
            />
          </div>
        ))}
      </div>
      <p
        role="status"
        className="text-danger text-sm leading-[1.4] empty:-mb-[18px]"
      >
        {failure}
      </p>
      <div className="flex flex-wrap items-center gap-x-[22px] gap-y-2">
        <button
          type="submit"
          aria-disabled={isPending}
          className="bg-accent text-accent-foreground h-[54px] rounded-full px-7 font-semibold aria-disabled:cursor-not-allowed aria-disabled:opacity-70"
        >
          {isPending ? 'Salvando...' : 'Salvar endereço'}
        </button>
        {onCancel && (
          <button
            type="button"
            disabled={isPending}
            onClick={onCancel}
            className="h-11 font-medium underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-70"
          >
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
