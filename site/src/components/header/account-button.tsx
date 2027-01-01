import Link from 'next/link';

import { hasSession } from '@/utils/session';

import { AccountMenu } from './account-menu';

/** Login para visitantes e menu da conta para quem está logado. */
export async function AccountButton() {
  if (await hasSession()) return <AccountMenu />;

  return (
    <Link
      href="/login"
      className="bg-accent text-accent-foreground text-compact inline-flex h-11 items-center rounded-full px-3 font-semibold min-[481px]:px-[18px] min-[481px]:text-base"
    >
      Entrar
    </Link>
  );
}
