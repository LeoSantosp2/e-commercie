import Image from 'next/image';
import Link from 'next/link';

import { ThemeToggle } from '@/components/theme-toggle';

interface HeaderProps {
  /** Campo de busca da página, exibido entre o logo e os botões. */
  children?: React.ReactNode;
}

export function Header({ children }: HeaderProps) {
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
        <Link
          href="/carrinho"
          aria-label="Carrinho"
          className="grid size-11 place-items-center"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M2.5 4H5l2.6 11.5h10.2L20.5 8H6" />
            <circle cx="9" cy="19.5" r="1.3" />
            <circle cx="16.5" cy="19.5" r="1.3" />
          </svg>
        </Link>
        <Link
          href="/cadastro"
          className="bg-accent text-accent-foreground text-compact inline-flex h-11 items-center rounded-full px-3 font-semibold min-[481px]:px-[18px] min-[481px]:text-base"
        >
          Cadastre-se
        </Link>
      </div>
    </header>
  );
}
