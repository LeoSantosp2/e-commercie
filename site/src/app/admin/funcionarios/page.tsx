import type { Metadata } from 'next';

import { AdminEmployeesContainer } from '@/containers/admin-employees';
import { requireEmployee } from '@/utils/employee-access';

export const metadata: Metadata = { title: 'Cadastro de funcionário' };

export default async function AdminEmployeesPage() {
  await requireEmployee();

  return <AdminEmployeesContainer />;
}
