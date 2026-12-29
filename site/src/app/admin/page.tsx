import { redirect } from 'next/navigation';

import { requireEmployee } from '@/utils/employee-access';

export default async function AdminPage() {
  await requireEmployee();

  redirect('/admin/produtos');
}
