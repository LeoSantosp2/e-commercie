import type { Metadata } from 'next';

import { NotFoundContainer } from '@/containers/not-found';

export const metadata: Metadata = { title: 'Página não encontrada' };

export default function NotFound() {
  return <NotFoundContainer />;
}
