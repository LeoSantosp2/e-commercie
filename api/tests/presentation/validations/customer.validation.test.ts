import {
  customerSchema,
  updateCustomerSchema,
} from '@/presentation/validations/customer.validation';

import { issuesOf } from '../../helpers/zod';

const valid = {
  name: ' Maria Silva ',
  email: ' Maria@Email.com ',
  password: 'secret123',
  cpf: '529.982.247-25',
  phoneNumber: '(11) 98765-4321',
  dateOfBirth: '1990-05-20',
};

describe('customerSchema', () => {
  it('should normalize a valid customer', () => {
    expect(customerSchema.parse(valid)).toEqual({
      name: 'Maria Silva',
      email: 'maria@email.com',
      password: 'secret123',
      cpf: '52998224725',
      phoneNumber: '11987654321',
      dateOfBirth: new Date('1990-05-20'),
    });
  });

  it('should accept a customer without the optional fields', () => {
    expect(
      customerSchema.parse({
        name: 'Maria',
        email: 'maria@email.com',
        password: 'secret123',
      }),
    ).toEqual({
      name: 'Maria',
      email: 'maria@email.com',
      password: 'secret123',
    });
  });

  it('should report the invalid fields', () => {
    expect(
      issuesOf(customerSchema, {
        name: ' ',
        email: 'maria',
        password: '1234567',
        cpf: '123',
        phoneNumber: '123',
        dateOfBirth: '20/05/1990',
      }),
    ).toEqual({
      name: 'O nome não pode estar vazio',
      email: 'E-mail inválido',
      password: 'A senha deve ter no mínimo 8 caracteres',
      cpf: 'O CPF deve ter 11 dígitos',
      phoneNumber: 'Telefone inválido',
      dateOfBirth: 'Data de nascimento inválida (use AAAA-MM-DD)',
    });
  });

  it('should reject a missing name', () => {
    expect(issuesOf(customerSchema, { ...valid, name: undefined })).toEqual({
      name: 'O nome é obrigatório',
    });
  });

  it.each(['119876543', '119876543210'])(
    'should reject phone number %p',
    (phoneNumber) => {
      expect(issuesOf(customerSchema, { ...valid, phoneNumber })).toEqual({
        phoneNumber: 'Telefone inválido',
      });
    },
  );

  it('should accept a landline with 10 digits', () => {
    expect(
      customerSchema.parse({ ...valid, phoneNumber: '(11) 3456-7890' })
        .phoneNumber,
    ).toBe('1134567890');
  });
});

describe('updateCustomerSchema', () => {
  it('should drop e-mail and password', () => {
    expect(updateCustomerSchema.parse(valid)).toEqual({
      name: 'Maria Silva',
      cpf: '52998224725',
      phoneNumber: '11987654321',
      dateOfBirth: new Date('1990-05-20'),
    });
  });

  it('should still require the name', () => {
    expect(issuesOf(updateCustomerSchema, {})).toEqual({
      name: 'O nome é obrigatório',
    });
  });
});
