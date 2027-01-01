import type { Address, NewAddress } from '@/types/customer';

import { getDigits, maskNumber, maskZipCode } from './masks';
import type { ProfileField, Values } from './profile-fields';

type AddressName = keyof NewAddress;
export type AddressValues = Values<AddressName>;

const STATES =
  'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(
    ' ',
  );

/** Na ordem da tela. */
export const ADDRESS_FIELDS: ProfileField<AddressName>[] = [
  {
    name: 'address',
    label: 'Endereço',
    autoComplete: 'address-line1',
    error: 'Digite o endereço.',
    isValid: ({ address }) => address.trim() !== '',
  },
  {
    name: 'number',
    label: 'Número',
    autoComplete: 'off',
    inputMode: 'numeric',
    mask: maskNumber,
    error: 'Digite o número.',
    isValid: ({ number }) => /^\d{1,9}$/.test(number) && Number(number) > 0,
  },
  {
    name: 'complement',
    label: 'Complemento',
    autoComplete: 'address-line2',
    isOptional: true,
    error: 'Confira o complemento.',
    isValid: () => true,
  },
  {
    name: 'neighborhood',
    label: 'Bairro',
    autoComplete: 'address-level3',
    error: 'Digite o bairro.',
    isValid: ({ neighborhood }) => neighborhood.trim() !== '',
  },
  {
    name: 'zipCode',
    label: 'CEP',
    autoComplete: 'postal-code',
    inputMode: 'numeric',
    placeholder: '00000-000',
    mask: maskZipCode,
    error: 'O CEP tem 8 números.',
    isValid: ({ zipCode }) => getDigits(zipCode).length === 8,
  },
  {
    name: 'city',
    label: 'Cidade',
    autoComplete: 'address-level2',
    error: 'Digite a cidade.',
    isValid: ({ city }) => city.trim() !== '',
  },
  {
    name: 'state',
    label: 'Estado',
    autoComplete: 'address-level1',
    options: { emptyLabel: 'UF', values: STATES },
    error: 'Escolha.',
    isValid: ({ state }) => STATES.includes(state),
  },
];

/** Os dados que faltam ficam vazios. */
export function toAddressValues(address?: Address): AddressValues {
  return {
    address: address?.address ?? '',
    number: String(address?.number ?? ''),
    complement: address?.complement ?? '',
    neighborhood: address?.neighborhood ?? '',
    zipCode: maskZipCode(address?.zipCode ?? ''),
    city: address?.city ?? '',
    state: address?.state ?? '',
  };
}

/** Recebe valores já validados. */
export function toNewAddress({
  number,
  complement,
  zipCode,
  ...texts
}: AddressValues): NewAddress {
  return {
    ...texts,
    number: Number(number),
    // A API recusa um texto vazio
    complement: complement || undefined,
    zipCode: getDigits(zipCode),
  };
}

/** Como o endereço é chamado na tela e nas mensagens. */
export function getAddressTitle({ address, number }: AddressValues) {
  return [address, number].filter(Boolean).join(', ') || 'Endereço incompleto';
}
