import type { Metadata } from 'next';

/**
 * Não verifica o acesso, porque não é renderizado a cada navegação: cada página
 * chama `requireEmployee`.
 */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
