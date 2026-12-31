import Link from 'next/link';

import { AdminHeader } from '@/components/admin-header';
import { listCategories } from '@/services/categories';
import { getWallColors } from '@/utils/wall-colors';

import { ProductForm } from './product-form';
import { ProductManager } from './product-manager';

/** O cadastro ou a edição e, abaixo, a lista de produtos em `children`. */
export async function AdminProductsContainer({
  children,
}: {
  children?: React.ReactNode;
}) {
  // Se falhar, `app/admin/error.tsx` permite tentar de novo
  const categories = await listCategories();

  return (
    <div className="flex min-h-dvh flex-col">
      <AdminHeader />
      <main className="px-gutter flex flex-1 flex-col gap-8 pt-3 pb-14">
        <ProductManager
          categories={categories}
          formClassName={`rounded-3xl p-[clamp(20px,2.5vw,36px)] ${getWallColors(2)}`}
          newProduct={
            categories.length > 0 ? (
              <ProductForm categories={categories} />
            ) : (
              <NoCategories />
            )
          }
        >
          {children}
        </ProductManager>
      </main>
    </div>
  );
}

/** Todo produto precisa de uma categoria. */
function NoCategories() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-title-md font-semibold">Novo produto</h1>
      <p className="text-lg">
        Ainda não há categorias. Cadastre uma antes de adicionar produtos.
      </p>
      <Link
        href="/admin/categorias"
        className="bg-accent text-accent-foreground inline-flex h-12 items-center rounded-full px-[26px] font-semibold"
      >
        Cadastrar categoria
      </Link>
    </div>
  );
}
