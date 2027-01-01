import { describe, expect, it } from 'vitest';

import {
  getDigits,
  maskCpf,
  maskDate,
  maskNumber,
  maskPhone,
  maskZipCode,
} from '@/containers/profile/masks';

describe('getDigits', () => {
  it('should keep only the digits', () => {
    expect(getDigits(' (11) 98765-4321a')).toBe('11987654321');
    expect(getDigits('abc')).toBe('');
  });
});

// Cada máscara recebe também o texto incompleto, como durante a digitação
describe.each([
  {
    name: 'maskCpf',
    mask: maskCpf,
    cases: [
      ['', ''],
      ['123', '123'],
      ['1234', '123.4'],
      ['1234567', '123.456.7'],
      ['123456789', '123.456.789'],
      ['1234567890', '123.456.789-0'],
      ['12345678909', '123.456.789-09'],
      ['123456789099', '123.456.789-09'],
    ],
  },
  {
    name: 'maskPhone',
    mask: maskPhone,
    cases: [
      ['', ''],
      ['11', '11'],
      ['119', '(11) 9'],
      ['113333', '(11) 3333'],
      ['1133334', '(11) 3333-4'],
      ['1133334444', '(11) 3333-4444'],
      ['11987654321', '(11) 98765-4321'],
      ['119876543210', '(11) 98765-4321'],
    ],
  },
  {
    name: 'maskDate',
    mask: maskDate,
    cases: [
      ['', ''],
      ['20', '20'],
      ['200', '20/0'],
      ['20051', '20/05/1'],
      ['20051990', '20/05/1990'],
      ['200519901', '20/05/1990'],
    ],
  },
  {
    name: 'maskZipCode',
    mask: maskZipCode,
    cases: [
      ['', ''],
      ['01001', '01001'],
      ['010010', '01001-0'],
      ['01001000', '01001-000'],
      ['010010009', '01001-000'],
    ],
  },
  {
    name: 'maskNumber',
    mask: maskNumber,
    cases: [
      ['', ''],
      ['12a', '12'],
      ['-1,5', '15'],
      ['1234567890', '123456789'],
    ],
  },
])('$name', ({ mask, cases }) => {
  it.each(cases)('should turn "%s" into "%s"', (text, masked) => {
    expect(mask(text)).toBe(masked);
    // Aplicada de novo a cada tecla, sobre o próprio resultado
    expect(mask(masked)).toBe(masked);
  });
});

// 55 é o código do Brasil e também um DDD do Rio Grande do Sul
describe('maskPhone with 55', () => {
  it.each([
    ['+55 11 98765-4321', '(11) 98765-4321'],
    ['+55 (11) 98765-4321', '(11) 98765-4321'],
    ['5511987654321', '(11) 98765-4321'],
    ['5591987654321', '(91) 98765-4321'],
    ['(+55) 11 3456-7890', '(11) 3456-7890'],
    ['55 11 3456-7890', '(11) 3456-7890'],
    ['+55 55 98765-4321', '(55) 98765-4321'],
    ['55 55 98765-4321', '(55) 98765-4321'],
    // Com o `+`, mesmo que o número esteja incompleto
    ['+55 11 98765', '(11) 9876-5'],
  ])('should drop the country code of "%s"', (text, masked) => {
    expect(maskPhone(text)).toBe(masked);
    expect(maskPhone(masked)).toBe(masked);
  });

  it.each([
    ['55', '55'],
    ['55 98765-4321', '(55) 98765-4321'],
    ['55 3222-1234', '(55) 3222-1234'],
    // Um dígito a mais em um número completo
    ['(55) 98765-43210', '(55) 98765-4321'],
  ])('should keep the area code of "%s"', (text, masked) => {
    expect(maskPhone(text)).toBe(masked);
  });

  it.each([
    ['5511987654321', '(11) 98765-4321'],
    ['551134567890', '(11) 3456-7890'],
    ['55987654321', '(55) 98765-4321'],
    ['5532221234', '(55) 3222-1234'],
  ])('should format "%s" typed digit by digit', (digits, masked) => {
    const typed = [...digits].reduce(
      (text, digit) => maskPhone(text + digit),
      '',
    );

    expect(typed).toBe(masked);
  });
});
