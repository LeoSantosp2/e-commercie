import { LogoutButton } from '@/components/header/logout-button';
import { Logo } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';

import { logoutEmployee } from './actions';
import { AdminMenu } from './admin-menu';

export function AdminHeader() {
  return (
    <header className="px-gutter flex flex-wrap items-center gap-x-[clamp(16px,3vw,44px)] gap-y-2 py-5">
      <Logo />
      <AdminMenu />
      <div className="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <LogoutButton
          action={logoutEmployee}
          className="border-foreground inline-flex h-11 items-center rounded-full border-2 px-[18px] font-semibold"
        />
      </div>
    </header>
  );
}
