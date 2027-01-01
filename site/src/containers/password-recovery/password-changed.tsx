import Link from 'next/link';

import { AccountLayout } from '@/components/account-layout';

export function PasswordChangedContainer() {
  return (
    <AccountLayout
      title="Senha alterada"
      description="Agora é só entrar com a senha nova."
      className="min-h-[max(860px,100dvh)]"
    >
      <Link
        href="/login"
        className="bg-accent text-accent-foreground flex h-14 items-center justify-center rounded-full text-lg font-semibold"
      >
        Entrar
      </Link>
    </AccountLayout>
  );
}
