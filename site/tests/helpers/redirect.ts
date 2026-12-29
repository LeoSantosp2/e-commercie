/**
 * Espera um `redirect` do Next.js, que lança um erro com o destino, e devolve o
 * endereço e o tipo. Qualquer outro resultado faz o teste falhar.
 */
export async function catchRedirect(promise: Promise<unknown>) {
  const error = await promise.then(
    () => {
      throw new Error('Expected a redirect, but nothing was thrown');
    },
    (reason: unknown) => reason,
  );
  const digest = String((error as { digest?: unknown }).digest);
  const [code, type, url] = digest.split(';');
  if (code !== 'NEXT_REDIRECT') throw error;

  return { type, url };
}
