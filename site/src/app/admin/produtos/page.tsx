import type { Metadata } from 'next';

import { AdminProductsContainer } from '@/containers/admin-products';
import { requireEmployee } from '@/utils/employee-access';

export const metadata: Metadata = { title: 'Produtos' };

export default async function AdminProductsPage() {
  await requireEmployee();

  return <AdminProductsContainer />;
}
