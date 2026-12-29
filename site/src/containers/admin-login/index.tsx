import { AccountLayout } from '@/components/account-layout';
import { AccountLinks } from '@/components/account-layout/account-links';

import { AdminLoginForm } from './admin-login-form';

export function AdminLoginContainer() {
  return (
    <AccountLayout
      title="Área do funcionário"
      className="min-h-[max(880px,100dvh)]"
      wallIndex={2}
    >
      <AdminLoginForm />
      <AccountLinks
        question="É cliente?"
        label="Entre por aqui"
        href="/login"
      />
    </AccountLayout>
  );
}
