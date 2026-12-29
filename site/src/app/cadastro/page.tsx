import type { Metadata } from 'next';

import { RegisterContainer } from '@/containers/register';

export const metadata: Metadata = { title: 'Cadastro' };

export default function RegisterPage() {
  return <RegisterContainer />;
}
