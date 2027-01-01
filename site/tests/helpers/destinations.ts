import { uuid } from './factories';

/** Produto aberto depois do login, para ser avaliado. */
export const PRODUCT_DESTINATION = `/produto/${uuid(1)}` as const;

/** Parecem um produto, mas levariam a outro site ou a outra página. */
export const FAKE_PRODUCT_DESTINATIONS = [
  `https://site-falso.test${PRODUCT_DESTINATION}`,
  `//site-falso.test${PRODUCT_DESTINATION}`,
  `/${PRODUCT_DESTINATION}`,
  `\\${PRODUCT_DESTINATION}`,
  '/produto//site-falso.test',
  '/produto/\\site-falso.test',
  '/produto/https://site-falso.test',
  '/produto/../admin',
  `${PRODUCT_DESTINATION}/../../admin`,
  `/produto/../produto/${uuid(1)}`,
  `/produto/%2e%2e/${uuid(1)}`,
  `${PRODUCT_DESTINATION}/`,
  `${PRODUCT_DESTINATION}/x`,
  `${PRODUCT_DESTINATION}?x=1`,
  `${PRODUCT_DESTINATION}&sessao=recusada`,
  `${PRODUCT_DESTINATION}#x`,
  `${PRODUCT_DESTINATION}\n`,
  ` ${PRODUCT_DESTINATION}`,
  PRODUCT_DESTINATION.slice(0, -1),
  `${PRODUCT_DESTINATION}0`,
  `/Produto/${uuid(1)}`,
  '/produto/camiseta',
  '/produto/',
  '/produto',
];
