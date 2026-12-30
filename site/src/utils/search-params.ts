export type SearchParams = Record<string, string | string[] | undefined>;

const MAX_PAGE = 1_000_000;

/** Vazio se o parâmetro não existir ou se repetir na URL. */
export function readText(searchParams: SearchParams, name: string) {
  const value = searchParams[name];

  return typeof value === 'string' ? value.trim() : '';
}

/** Número da página em `pagina`. Um valor inválido vira a página 1. */
export function readPage(searchParams: SearchParams) {
  const page = readText(searchParams, 'pagina');

  return /^\d+$/.test(page) ? Math.min(Math.max(Number(page), 1), MAX_PAGE) : 1;
}
