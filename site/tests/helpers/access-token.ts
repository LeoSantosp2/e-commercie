/** JWT com esse conteúdo. A assinatura é falsa: só a API a verifica. */
export function buildAccessToken(payload: unknown) {
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');

  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.assinatura`;
}
