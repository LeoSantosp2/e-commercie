import { CartLink } from '@/components/cart-link';
import { Logo } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';

import { AccountButton } from './account-button';

interface HeaderProps {
  /** Campo de busca da página, exibido entre o logo e os botões. */
  children?: React.ReactNode;
  /** Só o logo e o tema, para telas de acesso à conta. */
  isMinimal?: boolean;
}

export function Header({ children, isMinimal = false }: HeaderProps) {
  return (
    <header className="px-gutter flex flex-wrap items-center justify-between gap-x-1 gap-y-3 py-5">
      <Logo />
      {children}
      <div className="flex items-center min-[481px]:gap-1">
        <ThemeToggle />
        {!isMinimal && (
          <>
            <CartLink />
            <AccountButton />
          </>
        )}
      </div>
    </header>
  );
}
