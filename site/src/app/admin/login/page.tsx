import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { AdminLoginContainer } from '@/containers/admin-login';
import { loadEmployee } from '@/utils/employee-access';
import { loadOrNull } from '@/utils/load-or-null';

export const metadata: Metadata = { title: 'Área do funcionário' };

export default async function AdminLoginPage() {
  // Um cliente logado vê o formulário. Com a API fora do ar, qualquer um vê
  const employee = await loadOrNull(
    loadEmployee(),
    'Falha ao verificar o acesso do funcionário',
  );
  if (employee) redirect('/admin/produtos');

  return <AdminLoginContainer />;
}
