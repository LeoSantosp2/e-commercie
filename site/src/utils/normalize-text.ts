/**
 * Remove acentos, maiúsculas e espaços das pontas, para comparar textos com a
 * mesma regra da API. Só saem os acentos que se juntam a uma letra: um `^` ou
 * `´` solto continua no texto.
 */
export function normalizeText(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
