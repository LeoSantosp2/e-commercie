import type { Metadata } from 'next';

import { AdminCategoriesContainer } from '@/containers/admin-categories';
import { requireEmployee } from '@/utils/employee-access';

export const metadata: Metadata = { title: 'Categorias' };

export default async function AdminCategoriesPage() {
  await requireEmployee();

  return <AdminCategoriesContainer />;
}
