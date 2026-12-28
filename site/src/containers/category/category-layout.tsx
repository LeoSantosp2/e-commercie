'use client';

import { useId, useState } from 'react';

interface CategoryLayoutProps {
  heading: React.ReactNode;
  tools: React.ReactNode;
  filters: React.ReactNode;
  children: React.ReactNode;
}

/** No celular, os filtros ficam recolhidos e abrem pelo botão "Filtrar". */
export function CategoryLayout({
  heading,
  tools,
  filters,
  children,
}: CategoryLayoutProps) {
  const [isOpen, setIsOpen] = useState(false);
  const filtersId = useId();

  return (
    <>
      <div className="px-gutter flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pt-[clamp(24px,3vw,40px)] pb-7">
        {heading}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {tools}
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={filtersId}
            onClick={() => setIsOpen(!isOpen)}
            className="bg-foreground text-background h-11 rounded-full px-5 font-semibold min-[821px]:hidden"
          >
            {isOpen ? 'Fechar filtros' : 'Filtrar'}
          </button>
        </div>
      </div>
      <div className="h-2.5 bg-(--rail)" />
      <div className="px-gutter flex flex-col gap-6 pb-16 min-[821px]:flex-row min-[821px]:items-start">
        <aside
          id={filtersId}
          aria-label="Filtros"
          className={`min-[821px]:block min-[821px]:w-[300px] min-[821px]:flex-none ${isOpen ? '' : 'hidden'}`}
        >
          {filters}
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </>
  );
}
