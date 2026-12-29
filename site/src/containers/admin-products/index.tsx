import { AdminHeader } from '@/components/admin-header';
import { getWallColors } from '@/utils/wall-colors';

/** Provisória, até a tela de produtos existir. */
export function AdminProductsContainer() {
  return (
    <div className="flex min-h-dvh flex-col">
      <AdminHeader />
      <main className="px-gutter flex-1 pt-3 pb-14">
        <section
          className={`flex flex-col gap-4 rounded-3xl p-[clamp(20px,2.5vw,36px)] ${getWallColors(2)}`}
        >
          <h1 className="text-title-md font-semibold">Produtos</h1>
          <p className="text-lg">Esta página está em construção.</p>
        </section>
      </main>
    </div>
  );
}
