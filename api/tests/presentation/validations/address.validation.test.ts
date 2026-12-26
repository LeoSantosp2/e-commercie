import { addressSchema } from '@/presentation/validations/address.validation';

import { issuesOf } from '../../helpers/zod';

const valid = {
  address: '  Rua das Flores  ',
  number: 100,
  complement: ' Apto 12 ',
  neighborhood: ' Centro ',
  zipCode: '01001-000',
  city: ' São Paulo ',
  state: ' sp ',
};

describe('addressSchema', () => {
  it('should normalize a valid address', () => {
    expect(addressSchema.parse(valid)).toEqual({
      address: 'Rua das Flores',
      number: 100,
      complement: 'Apto 12',
      neighborhood: 'Centro',
      zipCode: '01001000',
      city: 'São Paulo',
      state: 'SP',
    });
  });

  it('should accept an address without complement', () => {
    const withoutComplement: Partial<typeof valid> = { ...valid };
    delete withoutComplement.complement;

    expect(addressSchema.parse(withoutComplement)).not.toHaveProperty(
      'complement',
    );
  });

  it('should report every missing required field', () => {
    expect(issuesOf(addressSchema, {})).toEqual({
      address: 'O endereço é obrigatório',
      number: 'O número é obrigatório',
      neighborhood: 'O bairro é obrigatório',
      zipCode: 'O CEP é obrigatório',
      city: 'A cidade é obrigatória',
      state: 'O estado é obrigatório',
    });
  });

  it('should reject blank texts', () => {
    expect(
      issuesOf(addressSchema, {
        ...valid,
        address: ' ',
        complement: ' ',
        neighborhood: ' ',
        city: ' ',
      }),
    ).toEqual({
      address: 'O endereço não pode estar vazio',
      complement: 'O complemento não pode estar vazio',
      neighborhood: 'O bairro não pode estar vazio',
      city: 'A cidade não pode estar vazia',
    });
  });

  it.each([
    [1.5, 'O número deve ser inteiro'],
    [0, 'O número deve ser maior que zero'],
  ])('should reject number %p', (number, message) => {
    expect(issuesOf(addressSchema, { ...valid, number })).toEqual({
      number: message,
    });
  });

  it.each(['0100100', '010010000', 'abcdefgh'])(
    'should reject zip code %p',
    (zipCode) => {
      expect(issuesOf(addressSchema, { ...valid, zipCode })).toEqual({
        zipCode: 'O CEP deve ter 8 dígitos',
      });
    },
  );

  it.each(['S', 'SPP', 'S1'])('should reject state %p', (state) => {
    expect(issuesOf(addressSchema, { ...valid, state })).toEqual({
      state: 'O estado deve ser a sigla com 2 letras (ex: SP)',
    });
  });
});
