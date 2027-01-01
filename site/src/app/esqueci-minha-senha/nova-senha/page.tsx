import type { Metadata } from 'next';

import { NewPasswordContainer } from '@/containers/password-recovery/new-password';

export const metadata: Metadata = { title: 'Nova senha' };

export default function NewPasswordPage() {
  return <NewPasswordContainer />;
}
