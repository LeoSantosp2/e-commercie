import type { Metadata } from 'next';

import { ForgotPasswordContainer } from '@/containers/password-recovery/forgot-password';

export const metadata: Metadata = { title: 'Esqueci minha senha' };

export default function ForgotPasswordPage() {
  return <ForgotPasswordContainer />;
}
