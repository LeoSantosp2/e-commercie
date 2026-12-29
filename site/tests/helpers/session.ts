interface Cookie {
  name: string;
  value: string;
  [option: string]: unknown;
}

const cookies = new Map<string, Cookie>();

/** Imita o `cookies()` de uma Server Action: a última mudança é a que vale. */
export const cookieStore = {
  get: (name: string) => cookies.get(name),
  set: (cookie: Cookie) => void cookies.set(cookie.name, cookie),
  delete: (name: string) => void cookies.delete(name),
};

export function getCookies() {
  return [...cookies.values()];
}

/** Cookies de quem já estava logado antes da requisição. */
export function openSession(
  refreshToken: string,
  accessToken = `access-of-${refreshToken}`,
) {
  cookieStore.set({ name: 'access_token', value: accessToken });
  cookieStore.set({ name: 'refresh_token', value: refreshToken });
}

/** O que o servidor guarda entre requisições. Existe após importar `src/`. */
export function getSessionStore() {
  const { sessionsByToken } = globalThis as typeof globalThis & {
    sessionsByToken?: Map<string, { session: object; expiresAt: number }>;
  };

  return sessionsByToken;
}

/** Apaga os cookies e o estado que o servidor guarda entre requisições. */
export function resetSessions() {
  cookies.clear();
  getSessionStore()?.clear();
}
