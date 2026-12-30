import { RouterContext } from 'next/dist/shared/lib/router-context.shared-runtime';
import { vi } from 'vitest';

type Router = NonNullable<React.ContextType<typeof RouterContext>>;

/**
 * Faz o `Link` e o `Form` do Next.js navegarem como no site. Sem isto, nos
 * testes, eles se comportam como um link e um formulário comuns.
 */
export function createRouter() {
  const push = vi.fn<Router['push']>(async () => true);
  const router: Partial<Router> = {
    push,
    prefetch: async () => {},
    // O `Link` só passa as opções na mesma posição que o `Form` se isto existir
    beforePopState: () => {},
  };

  return {
    push,
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterContext.Provider value={router as Router}>
        {children}
      </RouterContext.Provider>
    ),
    /** Caminho e query string de cada navegação, com a opção `scroll`. */
    getNavigations: () =>
      push.mock.calls.map(([href, , options]) => {
        const { pathname, search } = new URL(String(href), location.origin);

        return [pathname + search, options?.scroll];
      }),
  };
}
