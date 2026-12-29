/** Caminho original da imagem, com ou sem a otimização do Next.js. */
export function getImagePath(image: Element) {
  const url = new URL(image.getAttribute('src') ?? '', 'http://site.test');

  return url.searchParams.get('url') ?? url.pathname;
}

/** Imagens com `alt` vazio, que o leitor de tela ignora. */
export function getDecorativePaths(container: Element) {
  return [...container.querySelectorAll('img[alt=""]')].map(getImagePath);
}
