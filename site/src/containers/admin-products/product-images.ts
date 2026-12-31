/** Limites da API. */
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGES = 10;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export const COUNT_ERROR = `Envie até ${MAX_IMAGES} fotos por vez. As que passaram do limite ficaram de fora.`;

/** Uma foto escolhida no formulário. */
export interface NewImage {
  /** Endereço local do arquivo, que também o identifica. */
  url: string;
  file: File;
  /** Já está na API, mas o envio de outra falhou depois. */
  isSent: boolean;
}

export function getSizeError(name: string) {
  return `${name} tem mais de 5 MB. Escolha uma foto menor.`;
}

export function getImageError({ name, type, size }: File) {
  if (!IMAGE_TYPES.includes(type)) {
    return `${name} não é uma foto JPEG, PNG ou WebP.`;
  }
  if (size === 0) return `${name} está vazio. Escolha outra foto.`;

  return size > MAX_IMAGE_SIZE ? getSizeError(name) : undefined;
}
