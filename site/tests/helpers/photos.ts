import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { getDecorativePaths } from './image';

export const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

export function buildPhoto(
  name: string,
  { type = 'image/png', size = 1 } = {},
) {
  return new File([new Uint8Array(size)], name, { type });
}

/**
 * O jsdom não cria endereços locais. Cada um é numerado, na ordem de criação:
 * o de `azul.png` aparece na tela como `1-azul.png`. Devolve os que ainda ocupam
 * memória.
 */
export function mockObjectUrls() {
  const openUrls = new Set<string>();
  let count = 0;

  Object.assign(URL, {
    createObjectURL(file: File) {
      count += 1;
      const url = `blob:${count}-${file.name}`;
      openUrls.add(url);

      return url;
    },
    revokeObjectURL: (url: string) => void openUrls.delete(url),
  });

  return openUrls;
}

export const getPhotoInput = () =>
  screen.getByLabelText<HTMLInputElement>('Adicionar fotos');

/** Como na opção "Todos os arquivos", que ignora os tipos aceitos. */
export const addPhotos = (...files: File[]) =>
  userEvent.upload(getPhotoInput(), files, { applyAccept: false });

/** Arquivo e situação de cada foto do formulário, na ordem da tela. */
export function getPhotos() {
  return within(screen.getByRole('group', { name: 'Fotos' }))
    .queryAllByRole('listitem')
    .map((item) => {
      const [, note] =
        /^Foto \d+(.*?)(?:Remover|Manter)?$/.exec(item.textContent ?? '') ?? [];

      return [getDecorativePaths(item)[0], note];
    });
}

/** A foto da arara, se houver. */
export const getPreviewPhotos = () =>
  getDecorativePaths(
    screen.getByRole('region', { name: 'Como aparece na loja' }),
  );
