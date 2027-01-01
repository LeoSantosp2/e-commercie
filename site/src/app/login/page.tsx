import type { Metadata } from 'next';

import { LoginContainer } from '@/containers/login';
import {
  DESTINATION_PARAM,
  toLoginDestination,
} from '@/utils/login-destination';

export const metadata: Metadata = { title: 'Entrar' };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const destination = toLoginDestination(
    (await searchParams)[DESTINATION_PARAM],
  );

  return <LoginContainer destination={destination} />;
}
