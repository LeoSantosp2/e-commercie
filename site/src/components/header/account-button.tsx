import Link from 'next/link';

import { hasSession } from '@/utils/session';

import { LogoutButton } from './logout-button';

const BUTTON_CLASSES =
  'bg-accent text-accent-foreground text-compact inline-flex h-11 items-center rounded-full px-3 font-semibold min-[481px]:px-[18px] min-[481px]:text-base';

/** Login para visitantes e logout para quem está logado. */
export async function AccountButton() {
  if (await hasSession()) return <LogoutButton className={BUTTON_CLASSES} />;

  return (
    <Link href="/login" className={BUTTON_CLASSES}>
      Entrar
    </Link>
  );
}
