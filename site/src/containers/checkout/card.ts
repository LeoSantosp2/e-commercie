import { getDigits } from '@/containers/profile/masks';
import type { ProfileField, Values } from '@/containers/profile/profile-fields';

type CardName = 'number' | 'holder' | 'expiry' | 'cvv';
export type CardValues = Values<CardName>;

export const EMPTY_CARD: CardValues = {
  number: '',
  holder: '',
  expiry: '',
  cvv: '',
};

export const MAX_INSTALLMENTS = 6;

/** Confere o dígito verificador (algoritmo de Luhn). */
function isCardNumber(text: string) {
  const digits = getDigits(text);
  const sum = [...digits].reverse().reduce((total, digit, index) => {
    const value = Number(digit) * (index % 2 === 0 ? 1 : 2);

    return total + (value > 9 ? value - 9 : value);
  }, 0);

  return digits.length >= 14 && sum % 10 === 0;
}

/** O cartão vale até o fim do mês impresso nele. */
function isFutureExpiry(text: string) {
  if (!/^\d{2}\/\d{2}$/.test(text)) return false;

  const [month, year] = text.split('/').map(Number);

  return (
    month >= 1 && month <= 12 && new Date(2000 + year, month, 1) > new Date()
  );
}

/**
 * Na ordem da tela. Sem o preenchimento automático, o navegador não sugere um
 * cartão de verdade nem oferece para salvar o que foi digitado.
 */
export const CARD_FIELDS: ProfileField<CardName>[] = [
  {
    name: 'number',
    label: 'Número do cartão',
    autoComplete: 'off',
    inputMode: 'numeric',
    placeholder: '0000 0000 0000 0000',
    mask: (text) =>
      getDigits(text)
        .slice(0, 16)
        .replace(/(\d{4})(?=\d)/g, '$1 '),
    error: 'Confira o número do cartão.',
    isValid: ({ number }) => isCardNumber(number),
  },
  {
    name: 'holder',
    label: 'Nome impresso no cartão',
    autoComplete: 'off',
    error: 'Digite o nome impresso no cartão.',
    isValid: ({ holder }) => holder.trim() !== '',
  },
  {
    name: 'expiry',
    label: 'Validade',
    autoComplete: 'off',
    inputMode: 'numeric',
    placeholder: 'mm/aa',
    mask: (text) =>
      getDigits(text)
        .slice(0, 4)
        .replace(/^(\d{2})(\d)/, '$1/$2'),
    error: 'Digite uma validade futura, como 08/30.',
    isValid: ({ expiry }) => isFutureExpiry(expiry),
  },
  {
    name: 'cvv',
    label: 'CVV',
    autoComplete: 'off',
    inputMode: 'numeric',
    placeholder: '000',
    mask: (text) => getDigits(text).slice(0, 4),
    error: 'São 3 ou 4 números.',
    isValid: ({ cvv }) => cvv.length >= 3,
  },
];
