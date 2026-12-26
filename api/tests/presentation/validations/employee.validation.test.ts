import {
  employeeSchema,
  updateEmployeeSchema,
} from '@/presentation/validations/employee.validation';

import { issuesOf } from '../../helpers/zod';

describe('employeeSchema', () => {
  it('should normalize a valid employee', () => {
    expect(
      employeeSchema.parse({
        name: ' João Souza ',
        email: ' Joao@Empresa.com ',
        password: 'secret123',
      }),
    ).toEqual({
      name: 'João Souza',
      email: 'joao@empresa.com',
      password: 'secret123',
    });
  });

  it('should report the invalid fields', () => {
    expect(
      issuesOf(employeeSchema, { name: ' ', email: 'joao', password: '123' }),
    ).toEqual({
      name: 'O nome não pode estar vazio',
      email: 'E-mail inválido',
      password: 'A senha deve ter no mínimo 8 caracteres',
    });
  });

  it('should reject a missing name', () => {
    expect(
      issuesOf(employeeSchema, {
        email: 'joao@empresa.com',
        password: 'secret123',
      }),
    ).toEqual({ name: 'O nome é obrigatório' });
  });
});

describe('updateEmployeeSchema', () => {
  it('should keep only the name', () => {
    expect(
      updateEmployeeSchema.parse({
        name: 'João',
        email: 'joao@empresa.com',
        password: 'secret123',
      }),
    ).toEqual({ name: 'João' });
  });
});
