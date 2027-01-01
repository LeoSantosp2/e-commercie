import type { Metadata } from 'next';

import { EmailSentContainer } from '@/containers/password-recovery/email-sent';

export const metadata: Metadata = { title: 'Confira seu email' };

export default function EmailSentPage() {
  return <EmailSentContainer />;
}
