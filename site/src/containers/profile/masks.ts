export function getDigits(text: string) {
  return text.replace(/\D/g, '');
}

// Aceitam o texto incompleto, já que são aplicadas durante a digitação

export function maskCpf(text: string) {
  return getDigits(text)
    .slice(0, 11)
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3}\.\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/, '$1-$2');
}

/**
 * Tira o 55 do Brasil, que também é o DDD de parte do Rio Grande do Sul. Sem o
 * `+`, ele só é o código do país se sobrarem dígitos para um número com DDD.
 */
function dropCountryCode(text: string) {
  const digits = getDigits(text);
  if (/^[\s(]*\+\s*55/.test(text)) return digits.slice(2);

  // Um dígito a mais em um celular do DDD 55 que já estava completo
  const isAreaCode = /^\s*\(55\)\s*9/.test(text);
  const hasCountryCode = /^55\d{10,11}$/.test(digits) && !isAreaCode;

  return hasCountryCode ? digits.slice(2) : digits;
}

export function maskPhone(text: string) {
  const digits = dropCountryCode(text).slice(0, 11);
  const areaCode = digits.slice(0, 2);
  const number = digits.slice(2);
  if (!number) return areaCode;

  // O celular tem um dígito a mais antes do hífen
  const prefixLength = number.length > 8 ? 5 : 4;
  const suffix = number.slice(prefixLength);

  return `(${areaCode}) ${number.slice(0, prefixLength)}${suffix && `-${suffix}`}`;
}

export function maskDate(text: string) {
  return getDigits(text)
    .slice(0, 8)
    .replace(/^(\d{2})(\d)/, '$1/$2')
    .replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2');
}

export function maskZipCode(text: string) {
  return getDigits(text)
    .slice(0, 8)
    .replace(/^(\d{5})(\d)/, '$1-$2');
}

/** Bem acima de qualquer número real, e dentro do que um inteiro comporta. */
export function maskNumber(text: string) {
  return getDigits(text).slice(0, 9);
}
