import Link from 'next/link';

import { Footer } from '@/components/footer';
import { Header } from '@/components/header';

export function NotFoundContainer() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="px-gutter flex flex-1 flex-col items-center gap-6 py-[clamp(40px,5vw,72px)] text-center">
        <h1 className="text-title-xl font-semibold text-balance">
          Página não encontrada
        </h1>
        <p className="text-xl">
          Este endereço não existe ou não está mais disponível.
        </p>
        <Link
          href="/"
          className="bg-foreground text-background inline-flex h-11 items-center rounded-full px-[22px] font-semibold"
        >
          Ver todas as roupas
        </Link>
      </main>
      <Footer />
    </div>
  );
}
