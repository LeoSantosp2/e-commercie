/** Remove acentos, maiúsculas e espaços das pontas, para comparar textos. */
export function normalizeText(text: string) {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}
