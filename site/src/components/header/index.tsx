import Image from 'next/image';
import Link from 'next/link';

import { CartLink } from '@/components/cart-link';
import { ThemeToggle } from '@/components/theme-toggle';

interface HeaderProps {
  /** Campo de busca da página, exibido entre o logo e os botões. */
  children?: React.ReactNode;
  /** Só o logo e o tema, para telas de acesso à conta. */
  isMinimal?: boolean;
}

export function Header({ children, isMinimal = false }: HeaderProps) {
  return (
    <header className="px-gutter flex flex-wrap items-center justify-between gap-x-1 gap-y-3 py-5">
      <Link href="/" className="inline-flex min-h-11 items-center">
        <Image
          src="/logo.png"
          alt="PayCommercie, página inicial"
          width={430}
          height={70}
          preload
          unoptimized
          className="border-foreground w-[clamp(114px,100vw-238px,137px)] border-2 min-[481px]:w-[clamp(174px,13.2vw+42px,207px)]"
        />
      </Link>
      {children}
      <div className="flex items-center min-[481px]:gap-1">
        <ThemeToggle />
        {!isMinimal && (
          <>
            <CartLink />
            <Link
              href="/cadastro"
              className="bg-accent text-accent-foreground text-compact inline-flex h-11 items-center rounded-full px-3 font-semibold min-[481px]:px-[18px] min-[481px]:text-base"
            >
              Cadastre-se
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
