import type { Metadata } from 'next';

import { RegisterContainer } from '@/containers/register';
import {
  DESTINATION_PARAM,
  toLoginDestination,
} from '@/utils/login-destination';

export const metadata: Metadata = { title: 'Cadastro' };

export default async function RegisterPage({
  searchParams,
}: PageProps<'/cadastro'>) {
  const destination = toLoginDestination(
    (await searchParams)[DESTINATION_PARAM],
  );

  return <RegisterContainer destination={destination} />;
}
