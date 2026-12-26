import { onlyDigits } from '@/presentation/validations/helpers';

describe('onlyDigits', () => {
  it.each([
    ['529.982.247-25', '52998224725'],
    ['(11) 98765-4321', '11987654321'],
    ['01001-000', '01001000'],
    ['abc', ''],
    ['', ''],
  ])('should turn %p into %p', (input, expected) => {
    expect(onlyDigits(input)).toBe(expected);
  });
});
