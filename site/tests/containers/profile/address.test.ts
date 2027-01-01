import { describe, expect, it } from 'vitest';

import {
  ADDRESS_FIELDS,
  getAddressTitle,
  toAddressValues,
  toNewAddress,
} from '@/containers/profile/address';
import { readValues } from '@/containers/profile/profile-fields';
import { getFormErrors } from '@/utils/form-fields';

import { buildAddress, EMPTY_ADDRESS } from '../../helpers/factories';

const VALUES = {
  address: 'Rua das Flores',
  number: '123',
  complement: 'Apto 45',
  neighborhood: 'Centro',
  zipCode: '01001-000',
  city: 'São Paulo',
  state: 'SP',
};
const EMPTY = {
  address: '',
  number: '',
  complement: '',
  neighborhood: '',
  zipCode: '',
  city: '',
  state: '',
};

const validate = (changes: Partial<typeof VALUES>) =>
  getFormErrors(ADDRESS_FIELDS, { ...VALUES, ...changes });

describe('ADDRESS_FIELDS', () => {
  it.each([
    { complement: '' },
    { number: '1' },
    { number: '999999999' },
    { state: 'TO' },
  ])('should accept %j', (changes) => {
    expect(validate(changes)).toEqual({});
  });

  it.each([
    [{ address: ' ' }, { address: 'Digite o endereço.' }],
    [{ number: '' }, { number: 'Digite o número.' }],
    [{ number: '0' }, { number: 'Digite o número.' }],
    [{ number: '000' }, { number: 'Digite o número.' }],
    [{ number: '12a' }, { number: 'Digite o número.' }],
    [{ number: '-1' }, { number: 'Digite o número.' }],
    [{ number: '1.5' }, { number: 'Digite o número.' }],
    [{ number: '1234567890' }, { number: 'Digite o número.' }],
    [{ neighborhood: ' ' }, { neighborhood: 'Digite o bairro.' }],
    [{ zipCode: '01001-00' }, { zipCode: 'O CEP tem 8 números.' }],
    [{ city: ' ' }, { city: 'Digite a cidade.' }],
    [{ state: '' }, { state: 'Escolha.' }],
    [{ state: 'XX' }, { state: 'Escolha.' }],
    [{ state: 'sp' }, { state: 'Escolha.' }],
  ])('should refuse %j', (changes, errors) => {
    expect(validate(changes)).toEqual(errors);
  });

  it('should offer the 27 states', () => {
    const state = ADDRESS_FIELDS.find(({ name }) => name === 'state');

    expect(new Set(state?.options?.values).size).toBe(27);
  });
});

describe('toAddressValues', () => {
  it('should show the data of the API with the mask', () => {
    expect(toAddressValues(buildAddress())).toEqual(VALUES);
  });

  it('should be empty for a new address or for missing data', () => {
    expect(toAddressValues()).toEqual(EMPTY);
    expect(toAddressValues(buildAddress(EMPTY_ADDRESS))).toEqual(EMPTY);
  });
});

describe('toNewAddress', () => {
  it('should send the number as a number and the CEP with only digits', () => {
    expect(toNewAddress(VALUES)).toStrictEqual({
      address: 'Rua das Flores',
      number: 123,
      complement: 'Apto 45',
      neighborhood: 'Centro',
      zipCode: '01001000',
      city: 'São Paulo',
      state: 'SP',
    });
  });

  it('should not send an empty complement', () => {
    const body = JSON.stringify(toNewAddress({ ...VALUES, complement: '' }));

    expect(JSON.parse(body)).not.toHaveProperty('complement');
  });
});

describe('getAddressTitle', () => {
  it.each([
    [{}, 'Rua das Flores, 123'],
    [{ number: '' }, 'Rua das Flores'],
    [{ address: '' }, '123'],
    [{ address: '', number: '' }, 'Endereço incompleto'],
  ])('should name the address with %j', (changes, title) => {
    expect(getAddressTitle({ ...VALUES, ...changes })).toBe(title);
  });
});

describe('readValues', () => {
  it('should read only the known fields, without spaces around', () => {
    const input = { ...VALUES, city: '  São Paulo ', id: 'x' };

    expect(readValues(ADDRESS_FIELDS, input)).toEqual(VALUES);
  });

  it.each([
    { input: undefined },
    { input: null },
    { input: 'texto' },
    { input: 1 },
    { input: { address: 1, city: ['x'] } },
  ])('should read $input as empty', ({ input }) => {
    expect(readValues(ADDRESS_FIELDS, input)).toEqual(EMPTY);
  });
});
