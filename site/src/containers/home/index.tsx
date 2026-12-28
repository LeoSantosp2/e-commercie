import { Suspense } from 'react';

import { Footer } from '@/components/footer';
import { Header } from '@/components/header';

import { SearchForm } from './search-form';
import { Shelves, ShelvesLoading } from './shelves';

export function HomeContainer({ query }: { query: string }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="flex-1">
        <section className="px-gutter flex flex-col items-center gap-8 pt-[clamp(40px,5vw,72px)] pb-[clamp(40px,4vw,56px)] text-center">
          <h1 className="text-hero max-w-[14em] font-semibold text-balance">
            Dê uma olhada nas prateleiras
          </h1>
          <SearchForm query={query} />
        </section>
        <section
          id="produtos"
          aria-label="Produtos"
          className="px-gutter flex flex-wrap gap-6 pb-[72px]"
        >
          <Suspense key={query} fallback={<ShelvesLoading />}>
            <Shelves query={query} />
          </Suspense>
        </section>
      </main>
      <Footer />
    </div>
  );
}
