import type { Metadata } from 'next';

import { LoginContainer } from '@/containers/login';

export const metadata: Metadata = { title: 'Entrar' };

export default function LoginPage() {
  return <LoginContainer />;
}
