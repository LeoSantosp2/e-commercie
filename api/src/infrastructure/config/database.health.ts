import prisma from './prisma';

// O driver não tem timeout de conexão por padrão: sem este limite, um host que
// não responde deixaria a rota de health pendurada
export const DATABASE_CHECK_TIMEOUT_MS = 2000;

// Nunca lança erro: qualquer falha ou demora significa "desconectado"
export const isDatabaseConnected = async (): Promise<boolean> => {
  let timer: NodeJS.Timeout | undefined;

  const timeout = new Promise<false>((resolve) => {
    timer = setTimeout(() => resolve(false), DATABASE_CHECK_TIMEOUT_MS);
  });

  try {
    return await Promise.race([
      prisma.$queryRaw`SELECT 1`.then(() => true),
      timeout,
    ]);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
};
