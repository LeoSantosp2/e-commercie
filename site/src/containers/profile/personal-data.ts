import type { Customer, CustomerChanges } from '@/types/customer';

import { getDigits, maskCpf, maskDate, maskPhone } from './masks';
import type { ProfileField, Values } from './profile-fields';

type PersonalDataName = 'name' | 'cpf' | 'phoneNumber' | 'dateOfBirth';

/** Confere os dois dígitos verificadores. */
function isCpf(text: string) {
  const digits = getDigits(text);
  if (digits.length !== 11 || /^(\d)\1+$/.test(digits)) return false;

  return [9, 10].every((length) => {
    const sum = [...digits.slice(0, length)].reduce(
      (total, digit, index) => total + Number(digit) * (length + 1 - index),
      0,
    );

    return ((sum * 10) % 11) % 10 === Number(digits[length]);
  });
}

/** Uma data que existe, no passado e depois de 1900. */
function isBirthDate(text: string) {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(text)) return false;

  const [day, month, year] = text.split('/').map(Number);
  const date = new Date(year, month - 1, day);

  return (
    year > 1900 &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date < new Date()
  );
}

/** Na ordem da tela. */
export const PERSONAL_DATA_FIELDS: ProfileField<PersonalDataName>[] = [
  {
    name: 'name',
    label: 'Nome',
    autoComplete: 'name',
    error: 'Digite seu nome.',
    isValid: ({ name }) => name.trim() !== '',
  },
  {
    name: 'cpf',
    label: 'CPF',
    autoComplete: 'off',
    inputMode: 'numeric',
    placeholder: '000.000.000-00',
    mask: maskCpf,
    error: 'Confira o CPF. Os números não batem.',
    isValid: ({ cpf }) => isCpf(cpf),
  },
  {
    name: 'phoneNumber',
    label: 'Telefone',
    autoComplete: 'tel-national',
    type: 'tel',
    placeholder: '(00) 00000-0000',
    mask: maskPhone,
    error: 'Digite o telefone com DDD.',
    isValid: ({ phoneNumber }) =>
      [10, 11].includes(getDigits(phoneNumber).length),
  },
  {
    name: 'dateOfBirth',
    label: 'Data de aniversário',
    autoComplete: 'off',
    inputMode: 'numeric',
    placeholder: 'dd/mm/aaaa',
    mask: maskDate,
    error: 'Digite uma data válida, como 25/03/1990.',
    isValid: ({ dateOfBirth }) => isBirthDate(dateOfBirth),
  },
];

/** O cadastro só pede o nome: o resto começa vazio. */
export function toPersonalData({
  name,
  cpf,
  phoneNumber,
  dateOfBirth,
}: Customer): Values<PersonalDataName> {
  // Pelo texto: um `Date` mudaria o dia conforme o fuso horário
  const [year, month, day] = (dateOfBirth ?? '').slice(0, 10).split('-');

  return {
    name,
    cpf: maskCpf(cpf ?? ''),
    phoneNumber: maskPhone(phoneNumber ?? ''),
    dateOfBirth: dateOfBirth ? `${day}/${month}/${year}` : '',
  };
}

/** Recebe valores já validados. */
export function toCustomerChanges({
  name,
  cpf,
  phoneNumber,
  dateOfBirth,
}: Values<PersonalDataName>): CustomerChanges {
  return {
    name,
    cpf: getDigits(cpf),
    phoneNumber: getDigits(phoneNumber),
    dateOfBirth: dateOfBirth.split('/').reverse().join('-'),
  };
}
