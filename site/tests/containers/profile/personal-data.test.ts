import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  PERSONAL_DATA_FIELDS,
  toCustomerChanges,
  toPersonalData,
} from '@/containers/profile/personal-data';
import { getFormErrors } from '@/utils/form-fields';

import { buildCustomer } from '../../helpers/factories';

const VALUES = {
  name: 'Maria Silva',
  cpf: '123.456.789-09',
  phoneNumber: '(11) 98765-4321',
  dateOfBirth: '20/05/1990',
};

const validate = (changes: Partial<typeof VALUES>) =>
  getFormErrors(PERSONAL_DATA_FIELDS, { ...VALUES, ...changes });

afterEach(() => {
  vi.useRealTimers();
});

describe('PERSONAL_DATA_FIELDS', () => {
  it.each([
    { name: 'Lu' },
    { cpf: '529.982.247-25' },
    // O resto 10 da divisão vira zero no primeiro dígito verificador
    { cpf: '100.000.001-08' },
    { phoneNumber: '(11) 3333-4444' },
    { dateOfBirth: '29/02/2000' },
    { dateOfBirth: '01/01/1901' },
  ])('should accept %j', (changes) => {
    expect(validate(changes)).toEqual({});
  });

  it.each(['', '   '])('should require the name, not "%s"', (name) => {
    expect(validate({ name })).toEqual({ name: 'Digite seu nome.' });
  });

  it.each([
    ['is empty', ''],
    ['is incomplete', '123.456.789-0'],
    ['has a wrong first check digit', '123.456.789-19'],
    ['has a wrong second check digit', '123.456.789-08'],
    ['has swapped digits', '213.456.789-09'],
    ['repeats one digit', '111.111.111-11'],
    ['has only zeros', '000.000.000-00'],
  ])('should refuse a CPF that %s', (_, cpf) => {
    expect(validate({ cpf })).toEqual({
      cpf: 'Confira o CPF. Os números não batem.',
    });
  });

  it.each(['', '98765-4321', '(11) 3333-444'])(
    'should refuse the phone "%s"',
    (phoneNumber) => {
      expect(validate({ phoneNumber })).toEqual({
        phoneNumber: 'Digite o telefone com DDD.',
      });
    },
  );

  it.each([
    '',
    '20/05/90',
    '1990-05-20',
    '31/04/1990',
    '29/02/2001',
    '00/05/1990',
    '20/00/1990',
    '20/13/1990',
    '31/12/1900',
    '20/05/0090',
  ])('should refuse the date "%s"', (dateOfBirth) => {
    expect(validate({ dateOfBirth })).toEqual({
      dateOfBirth: 'Digite uma data válida, como 25/03/1990.',
    });
  });

  it('should refuse a future date', () => {
    vi.useFakeTimers({ now: new Date(2026, 4, 20, 12), toFake: ['Date'] });

    expect(validate({ dateOfBirth: '19/05/2026' })).toEqual({});
    expect(validate({ dateOfBirth: '21/05/2026' })).toHaveProperty(
      'dateOfBirth',
    );
  });
});

describe('toPersonalData', () => {
  it('should show the data of the API with the masks', () => {
    expect(toPersonalData(buildCustomer())).toEqual(VALUES);
  });

  it('should leave empty what the customer has not filled', () => {
    const customer = buildCustomer({
      cpf: null,
      phoneNumber: null,
      dateOfBirth: null,
    });

    expect(toPersonalData(customer)).toEqual({
      name: 'Maria Silva',
      cpf: '',
      phoneNumber: '',
      dateOfBirth: '',
    });
  });

  // No horário local, o primeiro seria dia 19 a oeste de Greenwich (como no
  // Brasil) e o segundo, dia 21 a leste
  it.each(['1990-05-20T00:00:00.000Z', '1990-05-20T23:59:59.999Z'])(
    'should show and send the day of %s, without the time zone',
    (dateOfBirth) => {
      const values = toPersonalData(buildCustomer({ dateOfBirth }));

      expect(values.dateOfBirth).toBe('20/05/1990');
      expect(toCustomerChanges(values).dateOfBirth).toBe('1990-05-20');
    },
  );
});

describe('toCustomerChanges', () => {
  it('should send only digits and the date in the format of the API', () => {
    expect(toCustomerChanges(VALUES)).toStrictEqual({
      name: 'Maria Silva',
      cpf: '12345678909',
      phoneNumber: '11987654321',
      dateOfBirth: '1990-05-20',
    });
  });
});
