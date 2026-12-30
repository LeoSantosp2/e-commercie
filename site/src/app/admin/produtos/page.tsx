import type { Metadata } from 'next';

import { ProductListContainer } from '@/containers/admin-products/product-list';
import { requireEmployee } from '@/utils/employee-access';

export const metadata: Metadata = { title: 'Produtos' };

/** Só a lista: o formulário de cadastro está no layout. */
export default async function AdminProductsPage({
  searchParams,
}: PageProps<'/admin/produtos'>) {
  await requireEmployee();

  return <ProductListContainer searchParams={await searchParams} />;
}
