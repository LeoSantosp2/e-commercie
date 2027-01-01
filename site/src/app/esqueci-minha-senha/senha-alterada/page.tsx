import type { Metadata } from 'next';

import { PasswordChangedContainer } from '@/containers/password-recovery/password-changed';

export const metadata: Metadata = { title: 'Senha alterada' };

export default function PasswordChangedPage() {
  return <PasswordChangedContainer />;
}
