import type { Metadata } from 'next';

import { HomeContainer } from '@/containers/home';

export const metadata: Metadata = {
  title: 'Página inicial | PayCommercie',
};

export default async function Home({ searchParams }: PageProps<'/'>) {
  const { q } = await searchParams;

  return <HomeContainer query={typeof q === 'string' ? q.trim() : ''} />;
}
